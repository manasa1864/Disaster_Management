import {
  ARRIVAL_RATE,
  COLOUR_NAMES,
  COLOUR_WEIGHT,
  EMERGENCY_TYPES,
  GRID_SIZE,
  MAX_TICKS,
  NUM_UNITS,
  RED_UNTIL_LOST,
  START_SPOTS,
  UNIT_SPEED,
} from './settings'
import { makeRandom } from './random'
import { distanceBetween, findPath } from './geometry'
import type {
  Algorithm,
  Dispatch,
  Emergency,
  EmergencyType,
  Range,
  SimView,
  Stats,
  Unit,
} from './types'

function isOpen(em: Emergency): boolean {
  return em.status === 'waiting' || em.status === 'assigned'
}

function isActive(em: Emergency): boolean {
  return isOpen(em) || em.status === 'being helped'
}

export class Simulation {
  algorithm: Algorithm
  random: () => number
  tick = 0
  nextArrival: number
  nextId = 1
  emergencies: Emergency[] = []
  units: Unit[] = []
  dispatches: Dispatch[] = []
  log: string[] = []
  stats: Stats = { resolved: 0, lost: 0, responded: 0, totalResponse: 0, weightedWait: 0 }

  constructor(seed: number, algorithm: Algorithm) {
    this.algorithm = algorithm
    this.random = makeRandom(seed)

    for (let i = 0; i < NUM_UNITS; i++) {
      this.units.push({
        id: i + 1,
        x: START_SPOTS[i][0],
        y: START_SPOTS[i][1],
        state: 'idle',
        target: null,
        path: [],
        workLeft: 0,
      })
    }

    this.nextArrival = this.gapToNextArrival()
  }

  get finished(): boolean {
    return this.tick >= MAX_TICKS
  }

  randomBetween(range: Range): number {
    return range[0] + this.random() * (range[1] - range[0])
  }

  gapToNextArrival(): number {
    return -Math.log(1 - this.random()) / ARRIVAL_RATE
  }

  pickType(): EmergencyType {
    let r = this.random()
    for (const type of EMERGENCY_TYPES) {
      r = r - type.share
      if (r <= 0) return type
    }
    return EMERGENCY_TYPES[0]
  }

  cellIsFree(x: number, y: number): boolean {
    return !this.emergencies.some((em) => isActive(em) && em.x === x && em.y === y)
  }

  addLog(text: string) {
    this.log.unshift(`T${this.tick}  ${text}`)
    if (this.log.length > 60) this.log.pop()
  }

  makeEmergency() {
    const type = this.pickType()

    let x: number
    let y: number
    do {
      x = Math.floor(this.random() * GRID_SIZE)
      y = Math.floor(this.random() * GRID_SIZE)
    } while (!this.cellIsFree(x, y))

    const yellowAfter = this.randomBetween(type.yellowAfter)
    const redAfter = this.randomBetween(type.redAfter)

    const em: Emergency = {
      id: this.nextId,
      type,
      x,
      y,
      arrivedAt: this.tick,
      colour: 0,
      yellowAt: yellowAfter,
      redAt: yellowAfter + redAfter,
      lostAt: yellowAfter + redAfter + RED_UNTIL_LOST,
      rescueTime: Math.ceil(this.randomBetween(type.rescue)),
      status: 'waiting',
    }

    this.nextId++
    this.emergencies.push(em)
    this.addLog(`Emergency #${em.id} (${type.name}) appeared at ${x},${y}`)
  }

  updateColour(em: Emergency) {
    const age = this.tick - em.arrivedAt

    if (em.colour === 0 && age >= em.yellowAt) {
      em.colour = 1
      this.addLog(`#${em.id} turned YELLOW`)
    } else if (em.colour === 1 && age >= em.redAt) {
      em.colour = 2
      this.addLog(`#${em.id} turned RED`)
    }
  }

  addArrivals() {
    while (this.nextArrival <= this.tick) {
      this.makeEmergency()
      this.nextArrival = this.nextArrival + this.gapToNextArrival()
    }
  }

  updateEmergencies() {
    for (const em of this.emergencies) {
      if (!isOpen(em)) continue

      this.updateColour(em)
      this.stats.weightedWait += COLOUR_WEIGHT[em.colour]

      if (this.tick - em.arrivedAt >= em.lostAt) {
        em.status = 'lost'
        this.stats.lost++
        this.addLog(`#${em.id} was LOST (red for too long)`)

        for (const unit of this.units) {
          if (unit.target === em) {
            unit.state = 'idle'
            unit.target = null
          }
        }
      }
    }
  }

  sendUnit(unit: Unit, em: Emergency, reason: string, waitingNow: Emergency[]) {
    unit.state = 'travelling'
    unit.target = em
    unit.path = [...findPath(unit, em)]
    em.status = 'assigned'

    let oldest = true
    let nearest = true
    let worst = true
    for (const other of waitingNow) {
      if (other.arrivedAt < em.arrivedAt) oldest = false
      if (distanceBetween(unit, other) < distanceBetween(unit, em)) nearest = false
      if (other.colour > em.colour) worst = false
    }
    this.dispatches.push({ oldest, nearest, worst })

    this.addLog(`Unit ${unit.id} sent to #${em.id} (${COLOUR_NAMES[em.colour]}): ${reason}`)
  }

  dispatchUnits() {
    const free = this.units.filter((unit) => unit.state === 'idle')
    const waiting = this.emergencies.filter((em) => em.status === 'waiting')
    if (free.length === 0 || waiting.length === 0) return

    const choices = this.algorithm.choose(free, waiting, this.tick)
    for (const choice of choices) {
      this.sendUnit(choice.unit, choice.em, choice.reason, waiting)
    }
  }

  moveUnit(unit: Unit) {
    let steps = UNIT_SPEED
    while (steps > 0 && unit.path.length > 0) {
      const nextCell = unit.path.shift()!
      unit.x = nextCell.x
      unit.y = nextCell.y
      steps--
    }
  }

  moveUnits() {
    for (const unit of this.units) {
      const em = unit.target

      if (unit.state === 'travelling' && em) {
        this.moveUnit(unit)

        if (unit.x === em.x && unit.y === em.y) {
          unit.state = 'working'
          unit.workLeft = em.rescueTime
          em.status = 'being helped'
          this.stats.responded++
          this.stats.totalResponse += this.tick - em.arrivedAt
          this.addLog(`Unit ${unit.id} reached #${em.id} (it was ${COLOUR_NAMES[em.colour]})`)
        }
      } else if (unit.state === 'working' && em) {
        unit.workLeft--

        if (unit.workLeft <= 0) {
          em.status = 'resolved'
          this.stats.resolved++
          this.addLog(`#${em.id} resolved by unit ${unit.id}`)
          unit.state = 'idle'
          unit.target = null
        }
      }
    }
  }

  step() {
    if (this.finished) return

    this.tick++
    this.addArrivals()
    this.updateEmergencies()
    this.dispatchUnits()
    this.moveUnits()

    if (this.finished) this.addLog('Run finished')
  }

  getView(): SimView {
    let oldest = 0
    let nearest = 0
    let worst = 0
    for (const dispatch of this.dispatches) {
      if (dispatch.oldest) oldest++
      if (dispatch.nearest) nearest++
      if (dispatch.worst) worst++
    }

    return {
      tick: this.tick,
      finished: this.finished,
      total: this.emergencies.length,
      emergencies: this.emergencies.filter(isActive).map((em) => ({ ...em })),
      units: this.units.map((unit) => ({ id: unit.id, x: unit.x, y: unit.y })),
      stats: { ...this.stats },
      pattern: { total: this.dispatches.length, oldest, nearest, worst },
      log: [...this.log],
    }
  }
}