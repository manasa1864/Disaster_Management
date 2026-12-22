export type Colour = 0 | 1 | 2

export type Status = 'waiting' | 'assigned' | 'being helped' | 'resolved' | 'lost'

export type UnitState = 'idle' | 'travelling' | 'working'

export type Range = [number, number]

export type Focus = 'oldest' | 'nearest' | 'worst'

export interface EmergencyType {
  name: string
  letter: string
  share: number
  rescue: Range
  yellowAfter: Range
  redAfter: Range
}

export interface Emergency {
  id: number
  type: EmergencyType
  x: number
  y: number
  arrivedAt: number
  colour: Colour
  yellowAt: number
  redAt: number
  lostAt: number
  rescueTime: number
  status: Status
}

export interface Cell {
  x: number
  y: number
}

export interface Unit {
  id: number
  x: number
  y: number
  state: UnitState
  target: Emergency | null
  path: Cell[]
  workLeft: number
}

export interface UnitView {
  id: number
  x: number
  y: number
}

export interface Stats {
  resolved: number
  lost: number
  responded: number
  totalResponse: number
  weightedWait: number
}

export interface Dispatch {
  oldest: boolean
  nearest: boolean
  worst: boolean
}

export interface Pattern {
  total: number
  oldest: number
  nearest: number
  worst: number
}

export interface Choice {
  unit: Unit
  em: Emergency
  reason: string
}

export interface PanelNotes {
  grid: string
  numbers: string
  waiting: string
  pattern: string
  log: string
}

export interface Algorithm {
  id: string
  name: string
  shortName: string
  summary: string
  description: string
  focus: Focus | null
  ui: PanelNotes
  choose: (freeUnits: Unit[], waiting: Emergency[], tick: number) => Choice[]
}

export interface PlannedAlgorithm {
  id: string
  name: string
}

export interface SimView {
  tick: number
  finished: boolean
  total: number
  emergencies: Emergency[]
  units: UnitView[]
  stats: Stats
  pattern: Pattern
  log: string[]
}