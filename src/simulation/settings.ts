import type { EmergencyType, Range } from './types'

export const GRID_SIZE = 10
export const NUM_UNITS = 3
export const MAX_TICKS = 90
export const UNIT_SPEED = 2
export const ARRIVAL_RATE = 0.22
export const RED_UNTIL_LOST = 5
export const LAMBDA = 6

export const EMERGENCY_TYPES: EmergencyType[] = [
  {
    name: 'Minor injury',
    letter: 'M',
    share: 0.25,
    rescue: [2, 3],
    yellowAfter: [6, 10],
    redAfter: [5, 8],
  },
  {
    name: 'Fire',
    letter: 'F',
    share: 0.25,
    rescue: [4, 7],
    yellowAfter: [3, 5],
    redAfter: [2, 4],
  },
  {
    name: 'Flood rescue',
    letter: 'W',
    share: 0.25,
    rescue: [5, 10],
    yellowAfter: [4, 7],
    redAfter: [3, 5],
  },
  {
    name: 'Building collapse',
    letter: 'C',
    share: 0.25,
    rescue: [8, 15],
    yellowAfter: [2, 4],
    redAfter: [2, 3],
  },
]

export const COLOUR_NAMES = ['green', 'yellow', 'red'] as const
export const COLOUR_LETTERS = ['G', 'Y', 'R'] as const
export const COLOUR_WEIGHT = [1, 2, 4] as const
export const TRIAGE_RANK = [1, 2, 3] as const

function averageOf(range: Range): number {
  return (range[0] + range[1]) / 2
}

export function giveUpRate(type: EmergencyType): number {
  const averageTimeUntilLost =
    averageOf(type.yellowAfter) + averageOf(type.redAfter) + RED_UNTIL_LOST

  return 1 / averageTimeUntilLost
}

export const START_SPOTS: [number, number][] = [
  [2, 2],
  [7, 2],
  [4, 7],
]