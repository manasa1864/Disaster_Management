import { COLOUR_WEIGHT, GRID_SIZE, LAMBDA, UNIT_SPEED } from './settings'
import type { Cell, Emergency, Unit } from './types'

export function distanceBetween(unit: Unit, em: Emergency): number {
  return Math.abs(unit.x - em.x) + Math.abs(unit.y - em.y)
}

function neighboursOf(cell: Cell): Cell[] {
  const candidates = [
    { x: cell.x + 1, y: cell.y },
    { x: cell.x - 1, y: cell.y },
    { x: cell.x, y: cell.y + 1 },
    { x: cell.x, y: cell.y - 1 },
  ]

  return candidates.filter(
    (candidate) =>
      candidate.x >= 0 && candidate.x < GRID_SIZE && candidate.y >= 0 && candidate.y < GRID_SIZE,
  )
}

const pathCache = new Map<string, Cell[]>()

export function findPath(start: Cell, goal: Cell): Cell[] {
  const cacheKey = `${start.x},${start.y}-${goal.x},${goal.y}`
  const cached = pathCache.get(cacheKey)
  if (cached) return cached

  const cellKey = (cell: Cell) => cell.y * GRID_SIZE + cell.x
  const distanceLeft = (cell: Cell) => Math.abs(cell.x - goal.x) + Math.abs(cell.y - goal.y)

  const costSoFar = new Map<number, number>([[cellKey(start), 0]])
  const cameFrom = new Map<number, Cell>()
  const openCells: Cell[] = [{ x: start.x, y: start.y }]

  while (openCells.length > 0) {
    let current = openCells[0]
    for (const cell of openCells) {
      const cellScore = costSoFar.get(cellKey(cell))! + distanceLeft(cell)
      const currentScore = costSoFar.get(cellKey(current))! + distanceLeft(current)
      if (cellScore < currentScore) current = cell
    }
    openCells.splice(openCells.indexOf(current), 1)

    if (current.x === goal.x && current.y === goal.y) break

    for (const neighbour of neighboursOf(current)) {
      const newCost = costSoFar.get(cellKey(current))! + 1
      const oldCost = costSoFar.get(cellKey(neighbour))

      if (oldCost === undefined || newCost < oldCost) {
        costSoFar.set(cellKey(neighbour), newCost)
        cameFrom.set(cellKey(neighbour), current)
        openCells.push(neighbour)
      }
    }
  }

  const path: Cell[] = []
  let step: Cell = { x: goal.x, y: goal.y }
  while (step.x !== start.x || step.y !== start.y) {
    path.unshift(step)
    step = cameFrom.get(cellKey(step))!
  }

  pathCache.set(cacheKey, path)
  return path
}

export function travelTicks(unit: Unit, em: Emergency): number {
  return Math.ceil(findPath(unit, em).length / UNIT_SPEED)
}

export function timeToNextChange(em: Emergency, tick: number): number {
  const age = tick - em.arrivedAt
  if (em.colour === 0) return em.yellowAt - age
  if (em.colour === 1) return em.redAt - age
  return em.lostAt - age
}

export function urgency(em: Emergency, tick: number): number {
  return COLOUR_WEIGHT[em.colour] / (Math.max(timeToNextChange(em, tick), 0) + 1)
}

export function matchCost(unit: Unit, em: Emergency, tick: number): number {
  return travelTicks(unit, em) - LAMBDA * urgency(em, tick)
}