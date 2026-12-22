import { algorithms } from '../algorithms'
import { Simulation } from './simulation'

export interface ComparisonRow {
  id: string
  name: string
  shortName: string
  response: number
  responseCi: number
  wait: number
  waitCi: number
  lost: number
  lostCi: number
  resolved: number
}

interface Summary {
  mean: number
  ci: number
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function summarise(values: number[]): Summary {
  const n = values.length
  const mean = values.reduce((sum, value) => sum + value, 0) / n

  if (n < 2) return { mean: round1(mean), ci: 0 }

  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1)
  const ci = (1.96 * Math.sqrt(variance)) / Math.sqrt(n)

  return { mean: round1(mean), ci: round1(ci) }
}

export function compareAlgorithms(seedCount: number): ComparisonRow[] {
  return algorithms.map((algorithm) => {
    const response: number[] = []
    const wait: number[] = []
    const lost: number[] = []
    const resolved: number[] = []

    for (let seed = 1; seed <= seedCount; seed++) {
      const simulation = new Simulation(seed, algorithm)
      while (!simulation.finished) simulation.step()

      const stats = simulation.stats
      response.push(stats.responded > 0 ? stats.totalResponse / stats.responded : 0)
      wait.push(stats.weightedWait)
      lost.push(stats.lost)
      resolved.push(stats.resolved)
    }

    const responseSummary = summarise(response)
    const waitSummary = summarise(wait)
    const lostSummary = summarise(lost)

    return {
      id: algorithm.id,
      name: algorithm.name,
      shortName: algorithm.shortName,
      response: responseSummary.mean,
      responseCi: responseSummary.ci,
      wait: waitSummary.mean,
      waitCi: waitSummary.ci,
      lost: lostSummary.mean,
      lostCi: lostSummary.ci,
      resolved: summarise(resolved).mean,
    }
  })
}