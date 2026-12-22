import type { Algorithm, Choice, Emergency, Unit } from '../simulation/types'

function findOldestEmergency(waiting: Emergency[]): Emergency {
  let oldest = waiting[0]

  for (const emergency of waiting) {
    if (emergency.arrivedAt < oldest.arrivedAt) {
      oldest = emergency
    }
  }

  return oldest
}

function removeEmergency(list: Emergency[], emergencyToRemove: Emergency): Emergency[] {
  return list.filter((emergency) => emergency !== emergencyToRemove)
}

function chooseFcfs(freeUnits: Unit[], waiting: Emergency[]): Choice[] {
  const choices: Choice[] = []
  let stillWaiting = waiting

  for (const unit of freeUnits) {
    if (stillWaiting.length === 0) {
      break
    }

    const oldest = findOldestEmergency(stillWaiting)

    choices.push({
      unit: unit,
      em: oldest,
      reason: 'it has been waiting the longest',
    })

    stillWaiting = removeEmergency(stillWaiting, oldest)
  }

  return choices
}

export const fcfs: Algorithm = {
  id: 'fcfs',
  name: 'FCFS (first come, first served)',
  shortName: 'FCFS',
  summary: 'Oldest emergency first',
  description:
    'Helps emergencies in the order they appeared. It ignores colour and distance, so it is the baseline the others are compared against.',
  focus: 'oldest',
  ui: {
    grid: 'Units go to the cases that appeared first, wherever they are on the grid.',
    numbers: 'Colour and distance are ignored, so a red case can wait behind a green one.',
    waiting: 'The oldest case at the top of this list is served first.',
    pattern: 'The oldest-waiting bar should stay near 100%.',
    log: 'Each sent line says the case was picked because it waited the longest.',
  },
  choose: chooseFcfs,
}