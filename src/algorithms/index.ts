import { fcfs } from './fcfs'
import type { Algorithm, PlannedAlgorithm } from '../simulation/types'

export const plannedAlgorithms: PlannedAlgorithm[] = [
  { id: 'fcfs', name: 'FCFS (first come, first served)' },
  { id: 'nearest', name: 'Nearest-first' },
  { id: 'triage', name: 'START triage' },
  { id: 'edf', name: 'EDF (earliest deadline first)' },
  { id: 'cmutheta', name: 'cµ/θ rule' },
  { id: 'whittle', name: 'Whittle index' },
  { id: 'hungarian', name: 'Hungarian algorithm' },
  { id: 'qlearning', name: 'Q-learning' },
  { id: 'rollout', name: 'Rollout (lookahead)' },
  { id: 'combined', name: 'Combined algorithm' },
]

export const algorithms: Algorithm[] = [fcfs]