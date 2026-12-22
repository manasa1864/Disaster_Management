import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { algorithms, plannedAlgorithms } from './algorithms'
import { compareAlgorithms } from './simulation/compare'
import type { ComparisonRow } from './simulation/compare'
import { COLOUR_LETTERS, COLOUR_NAMES, GRID_SIZE, MAX_TICKS } from './simulation/settings'
import { Simulation } from './simulation/simulation'
import type {
  Algorithm,
  Emergency,
  Focus,
  Pattern,
  PlannedAlgorithm,
  SimView,
  UnitView,
} from './simulation/types'

function useSimulation() {
  const [algorithm, setAlgorithm] = useState<Algorithm>(algorithms[0])
  const [seed, setSeed] = useState(1)
  const [ticksPerSecond, setTicksPerSecond] = useState(3)
  const [running, setRunning] = useState(false)
  const [simulation, setSimulation] = useState(() => new Simulation(1, algorithms[0]))
  const [view, setView] = useState<SimView>(() => simulation.getView())

  function restart(nextAlgorithm: Algorithm, nextSeed: number) {
    const fresh = new Simulation(nextSeed, nextAlgorithm)
    setSimulation(fresh)
    setView(fresh.getView())
    setRunning(false)
  }

  function selectAlgorithm(next: Algorithm) {
    setAlgorithm(next)
    restart(next, seed)
  }

  function changeSeed(next: number) {
    setSeed(next)
    restart(algorithm, next)
  }

  function reset() {
    restart(algorithm, seed)
  }

  function step() {
    setRunning(false)
    simulation.step()
    setView(simulation.getView())
  }

  function toggleRunning() {
    if (!view.finished) setRunning(!running)
  }

  useEffect(() => {
    if (!running) return

    const timer = setInterval(() => {
      simulation.step()
      const next = simulation.getView()
      setView(next)
      if (next.finished) setRunning(false)
    }, 1000 / ticksPerSecond)

    return () => clearInterval(timer)
  }, [running, ticksPerSecond, simulation])

  return {
    algorithm,
    seed,
    ticksPerSecond,
    running,
    view,
    selectAlgorithm,
    changeSeed,
    setTicksPerSecond,
    reset,
    step,
    toggleRunning,
  }
}

type SimulationControls = ReturnType<typeof useSimulation>

interface ColourStyle {
  fill: string
  ring: string
  text: string
  tag: string
}

const COLOUR_STYLES: ColourStyle[] = [
  { fill: '#d3f4e3', ring: '#38b27c', text: '#14532d', tag: 'bg-[#d3f4e3] text-[#14532d]' },
  { fill: '#fdf0c2', ring: '#e6b52e', text: '#713f12', tag: 'bg-[#fdf0c2] text-[#713f12]' },
  { fill: '#fbd5d5', ring: '#e5484d', text: '#7f1d1d', tag: 'bg-[#fbd5d5] text-[#7f1d1d]' },
]

interface CardProps {
  title: string
  note?: string
  className?: string
  children: ReactNode
}

function Card({ title, note, className = '', children }: CardProps) {
  return (
    <section
      className={`flex min-h-0 flex-col rounded-2xl border border-line bg-white p-4 shadow-sm ${className}`}
    >
      <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-faint">
        {title}
      </h2>
      {note && <p className="-mt-1 mb-2.5 text-[12px] leading-[1.4] text-muted">{note}</p>}
      {children}
    </section>
  )
}

type Page = 'simulation' | 'compare'

interface HeaderProps {
  page: Page
  onChange: (page: Page) => void
}

const tabs: { id: Page; label: string }[] = [
  { id: 'simulation', label: 'Simulation' },
  { id: 'compare', label: 'Compare' },
]

function Header({ page, onChange }: HeaderProps) {
  return (
    <header className="flex flex-none items-center justify-between border-b border-line bg-white px-7 py-3">
      <div>
        <h1 className="text-[17px] font-semibold tracking-tight">Emergency dispatch grid</h1>
        <p className="mt-0.5 text-[13px] text-muted">
          Pick an algorithm, press Run and watch how it handles emergencies as they appear.
        </p>
      </div>

      <nav className="flex gap-1 rounded-xl bg-track p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`rounded-lg px-4 py-1.5 text-[13px] font-medium ${
              page === tab.id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  )
}

interface AlgorithmListProps {
  planned: PlannedAlgorithm[]
  algorithms: Algorithm[]
  selectedId: string
  onSelect: (algorithm: Algorithm) => void
}

function AlgorithmList({ planned, algorithms, selectedId, onSelect }: AlgorithmListProps) {
  return (
    <div className="flex flex-col gap-[3px]">
      {planned.map((item) => {
        const algorithm = algorithms.find((candidate) => candidate.id === item.id)

        if (!algorithm) {
          return (
            <div
              key={item.id}
              className="cursor-not-allowed rounded-[10px] border border-transparent px-3 py-[7px] text-[14px] font-medium text-[#b4bac4]"
            >
              {item.name}
              <span className="mt-0.5 block text-[12px] font-normal text-[#c8ccd4]">
                coming soon
              </span>
            </div>
          )
        }

        const selected = algorithm.id === selectedId

        return (
          <button
            key={item.id}
            onClick={() => onSelect(algorithm)}
            className={`rounded-[10px] border px-3 py-[7px] text-left text-[14px] font-medium ${
              selected ? 'border-[#d5defc] bg-accent-soft' : 'border-transparent hover:bg-surface'
            }`}
          >
            {item.name}
            <span
              className={`mt-0.5 block text-[12px] font-normal ${selected ? 'text-[#5a6fd6]' : 'text-faint'}`}
            >
              {algorithm.summary}
            </span>
          </button>
        )
      })}
    </div>
  )
}

interface ControlsProps {
  running: boolean
  finished: boolean
  seed: number
  ticksPerSecond: number
  onToggleRun: () => void
  onStep: () => void
  onReset: () => void
  onSeedChange: (seed: number) => void
  onSpeedChange: (ticksPerSecond: number) => void
}

const buttonClass =
  'rounded-[10px] border border-[#dfe2e8] bg-white px-4 py-2 text-[13px] font-medium hover:bg-surface'

function Controls({
  running,
  finished,
  seed,
  ticksPerSecond,
  onToggleRun,
  onStep,
  onReset,
  onSeedChange,
  onSpeedChange,
}: ControlsProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2.5">
      <button
        onClick={onToggleRun}
        disabled={finished}
        className="min-w-[76px] rounded-[10px] border border-accent bg-accent px-4 py-2 text-[13px] font-medium text-white hover:bg-accent-dark disabled:opacity-50"
      >
        {running ? 'Pause' : 'Run'}
      </button>
      <button onClick={onStep} className={buttonClass}>
        Step
      </button>
      <button onClick={onReset} className={buttonClass}>
        Reset
      </button>

      <label className="flex items-center gap-2 text-[13px] text-muted">
        Seed
        <input
          type="number"
          value={seed}
          onChange={(event) => onSeedChange(parseInt(event.target.value) || 1)}
          className="w-[58px] rounded-[10px] border border-[#dfe2e8] px-2 py-[7px] text-[13px] text-ink"
        />
      </label>

      <label className="flex items-center gap-2 text-[13px] text-muted">
        Speed
        <input
          type="range"
          min={1}
          max={10}
          value={ticksPerSecond}
          onChange={(event) => onSpeedChange(parseInt(event.target.value))}
          className="w-20 accent-accent"
        />
      </label>
      <span className="w-[60px] text-[12px] text-faint">{ticksPerSecond} ticks/s</span>
    </div>
  )
}

interface GridProps {
  emergencies: Emergency[]
  units: UnitView[]
  moveSeconds: number
}

const BOARD_SIZE = 'calc(10 * clamp(30px, calc((100vh - 410px) / 10), 54px) + 18px)'
const CELL_PERCENT = 100 / GRID_SIZE

const cells = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => index)

function boxStyle(x: number, y: number) {
  return {
    left: `${x * CELL_PERCENT}%`,
    top: `${y * CELL_PERCENT}%`,
    width: `${CELL_PERCENT}%`,
    height: `${CELL_PERCENT}%`,
  }
}

function Grid({ emergencies, units, moveSeconds }: GridProps) {
  return (
    <div className="mx-auto w-fit rounded-2xl bg-track p-1.5">
      <div className="relative" style={{ width: BOARD_SIZE, height: BOARD_SIZE }}>
        <div className="grid h-full w-full grid-cols-10 grid-rows-10">
          {cells.map((cell) => (
            <div key={cell} className="p-px">
              <div className="h-full w-full rounded-[7px] bg-white" />
            </div>
          ))}
        </div>

        <AnimatePresence>
          {emergencies.map((em) => {
            const style = COLOUR_STYLES[em.colour]
            const helped = em.status === 'being helped'

            return (
              <motion.div
                key={em.id}
                className="absolute flex items-center justify-center"
                style={boxStyle(em.x, em.y)}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <motion.div
                  className="flex aspect-square w-[68%] items-center justify-center rounded-full border-2 text-[12px] font-semibold"
                  animate={{
                    backgroundColor: style.fill,
                    borderColor: style.ring,
                    color: style.text,
                    boxShadow: helped
                      ? '0 0 0 3px rgba(59, 91, 219, 0.35)'
                      : '0 0 0 0px rgba(59, 91, 219, 0)',
                  }}
                  transition={{ duration: 0.4 }}
                >
                  {em.type.letter}
                  {COLOUR_LETTERS[em.colour]}
                </motion.div>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {units.map((unit) => (
          <motion.div
            key={unit.id}
            className="pointer-events-none absolute"
            initial={false}
            animate={boxStyle(unit.x, unit.y)}
            transition={{ duration: moveSeconds, ease: 'linear' }}
          >
            <span className="absolute bottom-0.5 right-0.5 rounded-[5px] bg-ink px-1 text-[10px] font-semibold text-white">
              U{unit.id}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

interface NumbersProps {
  view: SimView
}

function Numbers({ view }: NumbersProps) {
  const { stats } = view

  const average =
    stats.responded > 0 ? `${(stats.totalResponse / stats.responded).toFixed(1)} ticks` : '-'

  const tiles = [
    ['Time', `${view.tick} / ${MAX_TICKS}`],
    ['Emergencies', view.total],
    ['Resolved', stats.resolved],
    ['Lost', stats.lost],
    ['Avg response', average],
    ['Weighted wait', stats.weightedWait],
  ]

  return (
    <div className="grid grid-cols-3 gap-1.5">
      {tiles.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-tile px-2.5 py-2">
          <span className="block text-[11px] text-faint">{label}</span>
          <b className="mt-px block text-[15px] font-semibold tracking-tight">{value}</b>
        </div>
      ))}
    </div>
  )
}

interface WaitingListProps {
  emergencies: Emergency[]
}

function WaitingList({ emergencies }: WaitingListProps) {
  const open = emergencies.filter((em) => em.status === 'waiting' || em.status === 'assigned')

  if (open.length === 0) {
    return <p className="text-[13px] text-faint">Nobody is waiting right now.</p>
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {open.map((em) => (
        <div
          key={em.id}
          className="flex items-center justify-between border-b border-[#f0f1f4] py-2 text-[13px] last:border-b-0"
        >
          <span>
            #{em.id} {em.type.name}
            <small className="ml-1.5 text-[11px] text-faint">
              {em.x},{em.y}
            </small>
          </span>

          <span className="flex items-center gap-2">
            <small className="text-[11px] text-faint">
              {em.status === 'assigned' ? 'unit on the way' : 'waiting'}
            </small>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${COLOUR_STYLES[em.colour].tag}`}
            >
              {COLOUR_NAMES[em.colour].toUpperCase()}
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}

interface PatternPanelProps {
  pattern: Pattern
  focus: Focus | null
}

const rows: { key: Focus; label: string }[] = [
  { key: 'oldest', label: 'Chose the oldest waiting' },
  { key: 'nearest', label: 'Chose the nearest' },
  { key: 'worst', label: 'Chose the worst colour' },
]

function PatternPanel({ pattern, focus }: PatternPanelProps) {
  if (pattern.total < 3) {
    return (
      <p className="mb-2.5 text-[13px] text-faint">The pattern shows up after a few decisions.</p>
    )
  }

  return (
    <div className="mb-2.5 flex-none">
      <div className="mb-2 text-[13px] font-semibold">After {pattern.total} decisions</div>

      {rows.map((row) => {
        const percent = Math.round((100 * pattern[row.key]) / pattern.total)
        const highlighted = focus === row.key

        return (
          <div key={row.key} className="mb-2">
            <div className="mb-1 flex justify-between text-[12px] text-muted">
              <span className={highlighted ? 'font-semibold text-accent' : ''}>{row.label}</span>
              <b className="text-ink">{percent}%</b>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-track">
              <motion.div
                className="h-full rounded-full bg-accent"
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

interface LogPanelProps {
  lines: string[]
}

function LogPanel({ lines }: LogPanelProps) {
  return (
    <div className="min-h-[110px] flex-1 overflow-y-auto rounded-xl bg-tile px-3 py-2.5 font-mono text-[11.5px] leading-[1.6] text-[#4b5563]">
      {lines.map((line, index) => (
        <div key={`${index}-${line}`}>{line}</div>
      ))}
    </div>
  )
}

type ValueKey = 'response' | 'wait' | 'lost'
type ErrorKey = 'responseCi' | 'waitCi' | 'lostCi'

interface MetricChartProps {
  title: string
  note: string
  data: ComparisonRow[]
  valueKey: ValueKey
  errorKey: ErrorKey
}

function MetricChart({ title, note, data, valueKey, errorKey }: MetricChartProps) {
  const best = Math.min(...data.map((row) => row[valueKey]))

  return (
    <div>
      <h3 className="text-[13px] font-semibold">{title}</h3>
      <p className="mb-2 text-[12px] text-muted">{note}</p>

      <div className="h-[210px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#eceef2" />
            <XAxis dataKey="shortName" tickLine={false} axisLine={false} fontSize={11} />
            <YAxis tickLine={false} axisLine={false} fontSize={11} />
            <Tooltip cursor={{ fill: '#f5f6f8' }} />
            <Bar dataKey={valueKey} radius={[4, 4, 0, 0]}>
              {data.map((row) => (
                <Cell key={row.id} fill={row[valueKey] === best ? '#3b5bdb' : '#c5cdf0'} />
              ))}
              <ErrorBar dataKey={errorKey} width={4} stroke="#6b7280" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

interface SimulationPageProps {
  sim: SimulationControls
}

const legend = [
  { label: 'Green', colour: '#38b27c' },
  { label: 'Yellow', colour: '#e6b52e' },
  { label: 'Red', colour: '#e5484d' },
]

function SimulationPage({ sim }: SimulationPageProps) {
  const { algorithm, view } = sim
  const moveSeconds = sim.running ? 0.9 / sim.ticksPerSecond : 0.3

  return (
    <main className="flex min-h-0 flex-1 justify-center gap-4 px-5 py-4">
      <aside className="flex min-h-0 w-[260px] flex-col">
        <Card title="Algorithms" className="flex-1 overflow-y-auto">
          <AlgorithmList
            planned={plannedAlgorithms}
            algorithms={algorithms}
            selectedId={algorithm.id}
            onSelect={sim.selectAlgorithm}
          />
        </Card>
      </aside>

      <section className="flex min-h-0 w-[590px] flex-col">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
          <h2 className="mb-1 text-[18px] font-semibold tracking-tight">{algorithm.name}</h2>
          <p className="mb-3 text-[13px] leading-normal text-muted">{algorithm.description}</p>

          <Controls
            running={sim.running}
            finished={view.finished}
            seed={sim.seed}
            ticksPerSecond={sim.ticksPerSecond}
            onToggleRun={sim.toggleRunning}
            onStep={sim.step}
            onReset={sim.reset}
            onSeedChange={sim.changeSeed}
            onSpeedChange={sim.setTicksPerSecond}
          />

          <div className="mb-3.5 h-1 overflow-hidden rounded-full bg-track">
            <motion.div
              className="h-full rounded-full bg-accent"
              animate={{ width: `${(100 * view.tick) / MAX_TICKS}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>

          <p className="mb-3 rounded-[10px] bg-accent-soft px-3 py-2 text-[12px] leading-[1.4] text-[#3b4a8a]">
            {algorithm.ui.grid}
          </p>

          <Grid emergencies={view.emergencies} units={view.units} moveSeconds={moveSeconds} />

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-muted">
            {legend.map((item) => (
              <span key={item.label}>
                <span
                  className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.colour }}
                />
                {item.label}
              </span>
            ))}
            <span>Blue glow: a unit is helping</span>
            <span>M minor injury, F fire, W flood, C collapse</span>
          </div>
        </div>
      </section>

      <aside className="flex min-h-0 w-[340px] flex-col gap-4">
        <Card title="Numbers" note={algorithm.ui.numbers}>
          <Numbers view={view} />
        </Card>

        <Card
          title="Waiting for help"
          note={algorithm.ui.waiting}
          className="flex-1 overflow-hidden"
        >
          <WaitingList emergencies={view.emergencies} />
        </Card>

        <Card
          title="What the algorithm is doing"
          note={algorithm.ui.pattern}
          className="flex-[2] overflow-y-auto"
        >
          <PatternPanel pattern={view.pattern} focus={algorithm.focus} />
          <p className="mb-2.5 text-[12px] leading-[1.4] text-muted">{algorithm.ui.log}</p>
          <LogPanel lines={view.log} />
        </Card>
      </aside>
    </main>
  )
}

const columns: { label: string; value: ValueKey; error: 'responseCi' | 'waitCi' | 'lostCi' }[] = [
  { label: 'Avg response (ticks)', value: 'response', error: 'responseCi' },
  { label: 'Weighted wait', value: 'wait', error: 'waitCi' },
  { label: 'Lost cases', value: 'lost', error: 'lostCi' },
]

function ComparePage() {
  const [seedCount, setSeedCount] = useState(20)
  const [rows, setRows] = useState<ComparisonRow[]>([])
  const [busy, setBusy] = useState(false)

  function run() {
    setBusy(true)
    setTimeout(() => {
      setRows(compareAlgorithms(seedCount))
      setBusy(false)
    }, 30)
  }

  useEffect(() => {
    run()
  }, [])

  function best(key: ValueKey): number {
    return Math.min(...rows.map((row) => row[key]))
  }

  return (
    <main className="flex min-h-0 flex-1 justify-center px-5 py-4">
      <section className="flex min-h-0 w-[1100px] flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-[18px] font-semibold tracking-tight">Compare all algorithms</h2>
            <p className="mt-1 text-[13px] text-muted">
              Every algorithm faces the same emergencies (seeds 1 to {seedCount}). Lower is better
              on all three charts. Error bars show the 95% range of the average.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <label className="flex items-center gap-2 text-[13px] text-muted">
              Seeds
              <input
                type="number"
                min={2}
                max={200}
                value={seedCount}
                onChange={(event) => setSeedCount(parseInt(event.target.value) || 2)}
                className="w-[64px] rounded-[10px] border border-[#dfe2e8] px-2 py-[7px] text-[13px] text-ink"
              />
            </label>
            <button
              onClick={run}
              disabled={busy}
              className="rounded-[10px] border border-accent bg-accent px-4 py-2 text-[13px] font-medium text-white hover:bg-accent-dark disabled:opacity-50"
            >
              {busy ? 'Running...' : 'Run comparison'}
            </button>
          </div>
        </div>

        {rows.length > 0 && (
          <>
            <div className="grid grid-cols-3 gap-6">
              <MetricChart
                title="Average response time"
                note="Ticks from appearing to a unit arriving"
                data={rows}
                valueKey="response"
                errorKey="responseCi"
              />
              <MetricChart
                title="Weighted waiting"
                note="Green 1, yellow 2, red 4 per tick"
                data={rows}
                valueKey="wait"
                errorKey="waitCi"
              />
              <MetricChart
                title="Lost cases"
                note="Red for too long before help arrived"
                data={rows}
                valueKey="lost"
                errorKey="lostCi"
              />
            </div>

            <table className="mt-5 w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-faint">
                  <th className="py-2 font-medium">Algorithm</th>
                  {columns.map((column) => (
                    <th key={column.value} className="py-2 font-medium">
                      {column.label}
                    </th>
                  ))}
                  <th className="py-2 font-medium">Resolved</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#f0f1f4] last:border-b-0">
                    <td className="py-2 font-medium">{row.name}</td>
                    {columns.map((column) => (
                      <td
                        key={column.value}
                        className={
                          row[column.value] === best(column.value)
                            ? 'font-semibold text-accent'
                            : ''
                        }
                      >
                        {row[column.value]} ± {row[column.error]}
                      </td>
                    ))}
                    <td>{row.resolved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </main>
  )
}

function App() {
  const [page, setPage] = useState<Page>('simulation')
  const sim = useSimulation()

  return (
    <div className="flex h-full min-w-[1280px] flex-col overflow-hidden bg-surface font-sans text-ink">
      <Header page={page} onChange={setPage} />
      {page === 'simulation' ? <SimulationPage sim={sim} /> : <ComparePage />}
    </div>
  )
}

export default App