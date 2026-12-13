import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  CircleHelp,
  CodeXml,
  Hand,
  Layers3,
  Link2,
  Maximize,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  Search,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react'
import { curve, type Size, type Layout } from './geometry.ts'
import {
  adjacent,
  between,
  type Feature,
  type Link,
  type Project,
  type Point,
  type Question,
} from './model.ts'
import { Glyph, IconButton } from './ui.tsx'

export type Layer = 'function' | 'tech'
export type Tool = 'select' | 'pan' | 'connect'
type Props = {
  p: Project
  selected: string
  select: (id: string) => void
  technical: boolean
  setLayer: (val: Layer) => void
  open: Question[]
  question: (q: Question) => void
  search: () => void
  add: () => void
  editLink: (l: Link) => void
  connect: (from: string, to: string) => void
  move: (id: string, pt: Point) => void
  undo?: () => void
  redo?: () => void
  help: () => void
  focus: { id: string; stamp: number } | null
  onCenter: (pt: Point) => void
}
type Camera = Point & { k: number }
type Gesture = { id: number; feature?: Feature; start: Point; camera: Camera; moved: boolean }
const normal: Layout = { w: 216, h: 88, sx: 1, sy: 1 }
const compact: Layout = { w: 110, h: 84, sx: 0.45, sy: 0.85 }
const projectPoint = (n: Point, l: Layout) => ({ x: n.x * l.sx, y: n.y * l.sy })
const cap = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
function fit(nodes: Feature[], size: Size, l: Layout): Camera {
  if (!nodes.length) return { x: 0, y: 0, k: 1 }
  const xs = nodes.map((n) => n.x * l.sx),
    ys = nodes.map((n) => n.y * l.sy)
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys)
  const padding = size.w < 600 ? 26 : Math.min(104, size.w * 0.092)
  const k = Math.min(
    (size.w - padding) / (right - left + l.w),
    (size.h - (size.h > 580 ? 185 : 135)) / (bottom - top + l.h),
  )
  return { x: (left + right) / 2, y: (top + bottom) / 2, k: cap(k, 0.05, size.w > 1260 ? 1.18 : 1) }
}

function Edge({
  a,
  b,
  link,
  selected,
  layout,
  edit,
  dim,
  points,
}: {
  points: Point[]
  a: Point
  b: Point
  link: Link
  selected: boolean
  layout: Layout
  edit: () => void
  dim: boolean
}) {
  const c = curve(a, b, layout, points)
  const text = link.label.length > 18 ? link.label.slice(0, 17) + '…' : link.label
  const showLabel =
    selected &&
    layout === normal &&
    text &&
    (Math.abs(c.dotX - c.headX) > text.length * 6.3 + 26 || Math.abs(c.dotY - c.headY) > 56)
  return (
    <g
      className={'edge ' + (selected ? 'emphasis ' : '') + (dim ? 'dim' : '')}
      onClick={(e) => {
        e.stopPropagation()
        edit()
      }}
    >
      <title>
        {link.label} · {link.kind === 'direct' ? 'Directe' : 'Losse'} koppeling
      </title>
      <path d={c.d} className="edge-stroke" strokeDasharray={link.kind === 'loose' ? '7 6' : undefined} />
      <path d={c.d} stroke="transparent" strokeWidth="18" fill="none" style={{ pointerEvents: 'stroke' }} />
      <circle cx={c.dotX} cy={c.dotY} r={3.7} />
      <path
        d="M -6 -4 L -1 0 L -6 4"
        transform={`translate(${c.headX},${c.headY}) rotate(${c.angle})`}
        className="edge-stroke"
      />
      {showLabel && (
        <g transform={`translate(${c.label.x},${c.label.y})`}>
          <rect x={-(text.length * 6.4 + 19) / 2} y="-12" height="24" rx="7" width={text.length * 6.4 + 19} />
          <text y=".35em" textAnchor="middle">
            {text}
          </text>
        </g>
      )}
    </g>
  )
}

export default function Canvas(props: Props) {
  const {
    p,
    selected,
    select,
    technical,
    setLayer,
    open,
    question,
    search,
    add,
    editLink,
    move,
    connect,
    undo,
    redo,
    help,
    focus,
    onCenter,
  } = props
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ w: 1000, h: 800 })
  const [manual, setCamera] = useState<Camera | null>(null)
  const [drag, setDrag] = useState<Feature>()
  const gesture = useRef<Gesture | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const [space, setSpace] = useState(false)
  const [start, setStart] = useState('')
  const [filter, setFilter] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [pointer, setPointer] = useState<Point>()
  const [holding, setHolding] = useState(false)
  const layout = size.w < 570 ? compact : normal
  const neighborhood = filter === 'nearby' && !!selected
  const connected = new Set([selected, ...adjacent(p, selected).flatMap((l) => [l.from, l.to])])
  const visible = neighborhood ? p.features.filter((n) => connected.has(n.id)) : p.features
  const camera = manual ?? fit(visible, size, layout)
  const nodes = drag ? visible.map((n) => (n.id === drag.id ? drag : n)) : visible
  const byId = new Map(nodes.map((n) => [n.id, projectPoint(n, layout)]))
  const transform = { x: size.w / 2 - camera.x * camera.k, y: size.h / 2 - camera.y * camera.k }
  const isSmall = layout === compact
  const points = [...byId.values()]
  const groups = [...new Set(p.features.map((n) => n.group))]
  const match = (n: Feature) =>
    !filter ||
    filter === 'nearby' ||
    (filter === '?' ? open.some((q) => q.owner === n.id) : 'g' + n.group === filter)
  const matches = new Set(nodes.filter(match).map((n) => n.id))
  const touch = useRef(new Map<number, Point>())
  const pinch = useRef<{ d: number; mid: Point; camera: Camera } | null>(null)
  const point = (e: { clientX: number; clientY: number }) => {
    const rect = box.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  const zoom = (k: number, pos = { x: size.w / 2, y: size.h / 2 }) => {
    k = cap(k, 0.05, 2.5)
    setCamera({
      k,
      x: camera.x + (pos.x - size.w / 2) * (1 / camera.k - 1 / k),
      y: camera.y + (pos.y - size.h / 2) * (1 / camera.k - 1 / k),
    })
  }
  const reset = () => {
    setTool('select')
    setStart('')
    setPointer(undefined)
    setFilterOpen(false)
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      setSize({ w, h })
    })
    const element = box.current!
    observer.observe(element)
    // Pointerup opens the drawer. Suppress the synthetic click that some touch
    // browsers would otherwise dispatch to the new content under the finger.
    const stopTap = (e: TouchEvent) => {
      const target = e.target as Element
      if (e.cancelable && (target === element || target.closest('.node'))) e.preventDefault()
    }
    element.addEventListener('touchend', stopTap, { passive: false })
    return () => {
      observer.disconnect()
      element.removeEventListener('touchend', stopTap)
    }
  }, [])
  useEffect(() => {
    setCamera(null)
  }, [isSmall])
  useEffect(() => {
    onCenter({ x: camera.x / layout.sx, y: camera.y / layout.sy })
  }, [camera.x, camera.y, layout])
  useEffect(() => {
    if (!focus) return
    setFilter('')
    const n = p.features.find((f) => f.id === focus.id)
    if (!n) {
      setCamera(null)
      return
    }
    const pos = projectPoint(n, layout)
    const defaultView = fit(p.features, size, layout)
    if (!manual && defaultView.k >= 0.7) return
    setCamera({ ...pos, k: Math.max(camera.k, 1) })
  }, [focus])
  useEffect(() => {
    if (filter === 'nearby') {
      setCamera(null)
      if (!selected || !p.features.some((n) => n.id === selected)) setFilter('')
    }
  }, [selected, filter, p.features.length])
  useEffect(() => {
    if (start && !byId.has(start)) reset()
    if (filter && filter !== '?' && filter !== 'nearby' && !groups.some((g) => 'g' + g === filter))
      setFilter('')
  }, [p])
  useEffect(() => {
    const el = box.current!
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('.popup')) return
      e.preventDefault()
      zoom(camera.k * Math.exp(-cap(e.deltaY, -150, 150) * 0.002), point(e))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') {
        reset()
        return
      }
      if ((e.target as HTMLElement)?.closest('input,textarea,select,button')) return
      if (e.code === 'Space') {
        e.preventDefault()
        setSpace(true)
      }
      if (e.key === '0') setCamera(null)
      if (e.key === '+' || e.key === '=') zoom(camera.k * 1.2)
      if (e.key === '-') zoom(camera.k / 1.2)
    }
    const keyup = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpace(false)
    }
    const clear = () => setSpace(false)
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', clear)
    }
  })
  const choose = (id: string) => {
    if (tool !== 'connect') return select(id)
    if (!start) {
      setStart(id)
      return
    }
    if (start === id) {
      setStart('')
      return
    }
    const current = between(p, start, id)
    if (current) editLink(current)
    else connect(start, id)
    reset()
  }
  const panning = space || tool === 'pan'
  const pinchInfo = () => {
    const [a, b] = [...touch.current.values()]
    return {
      d: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    }
  }
  function down(e: React.PointerEvent) {
    const target = e.target as Element
    if (e.button > 1 || target.closest('.overlay, .edge, .question-dot')) return
    const here = point(e)
    setFilterOpen(false)
    box.current!.setPointerCapture(e.pointerId)
    touch.current.set(e.pointerId, here)
    if (touch.current.size === 2) {
      pinch.current = { ...pinchInfo(), camera }
      gesture.current = null
      setDrag(undefined)
      return
    }
    const feature =
      panning || e.button === 1
        ? undefined
        : nodes.find((n) => n.id === target.closest('[data-node]')?.getAttribute('data-node'))
    gesture.current = { id: e.pointerId, feature, start: here, camera, moved: false }
  }
  function moving(e: React.PointerEvent) {
    const pos = point(e)
    if (start) setPointer({ x: (pos.x - transform.x) / camera.k, y: (pos.y - transform.y) / camera.k })
    if (touch.current.has(e.pointerId)) touch.current.set(e.pointerId, pos)
    if (pinch.current && touch.current.size >= 2) {
      const { d, mid } = pinchInfo()
      const a = pinch.current
      const k = cap((a.camera.k * d) / a.d, 0.05, 2.5)
      setCamera({
        k,
        x: a.camera.x + (a.mid.x - size.w / 2) / a.camera.k - (mid.x - size.w / 2) / k,
        y: a.camera.y + (a.mid.y - size.h / 2) / a.camera.k - (mid.y - size.h / 2) / k,
      })
      return
    }
    const g = gesture.current
    if (!g || e.pointerId !== g.id) return
    const dx = pos.x - g.start.x,
      dy = pos.y - g.start.y
    if (!g.moved && Math.hypot(dx, dy) < 4) return
    g.moved = true
    setHolding(true)
    if (g.feature) {
      if (tool === 'connect') return
      setDrag({
        ...g.feature,
        x: g.feature.x + dx / g.camera.k / layout.sx,
        y: g.feature.y + dy / g.camera.k / layout.sy,
      })
    } else setCamera({ ...g.camera, x: g.camera.x - dx / g.camera.k, y: g.camera.y - dy / g.camera.k })
  }
  function up(e: React.PointerEvent) {
    touch.current.delete(e.pointerId)
    pinch.current = null
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    setHolding(false)
    if (e.type === 'pointerup') {
      if (g.feature && !g.moved) choose(g.feature.id)
      else if (drag) {
        setCamera(g.camera)
        move(drag.id, { x: Math.round(drag.x), y: Math.round(drag.y) })
      } else if (!g.moved && tool === 'connect') reset()
      else if (!g.moved && !panning) select('')
    }
    setDrag(undefined)
  }
  const active = start || selected
  return (
    <div
      ref={box}
      className={
        'canvas' +
        (isSmall ? ' small-map' : '') +
        (holding ? ' holding' : panning ? ' pan' : tool === 'connect' ? ' linking' : '')
      }
      onPointerDown={down}
      onPointerMove={moving}
      onPointerUp={up}
      onPointerCancel={up}
      style={{
        backgroundSize: `${Math.max(camera.k * 22, 12)}px ${Math.max(camera.k * 22, 12)}px`,
        backgroundPosition: `${transform.x}px ${transform.y}px`,
      }}
    >
      <div
        className="world"
        style={{ transform: `translate(${transform.x}px,${transform.y}px) scale(${camera.k})` }}
      >
        <svg className="lines" width="1" height="1" aria-hidden="true">
          {p.links
            .filter((l) => byId.has(l.from) && byId.has(l.to))
            .sort((a, b) => Number([a.from, a.to].includes(active)) - Number([b.from, b.to].includes(active)))
            .map((l) => (
              <Edge
                points={points}
                key={l.id}
                link={l}
                layout={layout}
                a={byId.get(l.from)!}
                b={byId.get(l.to)!}
                edit={() => editLink(l)}
                selected={l.from === active || l.to === active}
                dim={!matches.has(l.from) && !matches.has(l.to)}
              />
            ))}
          {start && pointer && byId.has(start) && (
            <path
              d={curve(byId.get(start)!, pointer, layout).d}
              fill="none"
              stroke="#3262ec"
              strokeWidth="2"
              strokeDasharray="6 4"
              pointerEvents="none"
            />
          )}
        </svg>
        {nodes.map((f) => {
          const pt = byId.get(f.id)!,
            current = active === f.id
          const qs = open.filter((q) => q.owner === f.id)
          return (
            <div
              key={f.id}
              className={
                'node-wrap' +
                (current ? ' selected' : '') +
                (!matches.has(f.id) ? ' dim' : '') +
                (drag?.id === f.id ? ' dragging' : '')
              }
              style={{
                left: pt.x - layout.w / 2,
                top: pt.y - layout.h / 2,
                width: layout.w,
                height: layout.h,
              }}
            >
              <button
                data-node={f.id}
                className="node"
                aria-pressed={current}
                onClick={(e) => {
                  if (e.detail === 0) choose(f.id)
                }}
                title={technical ? f.component || f.name : f.name}
              >
                <Glyph name={f.icon} size={isSmall ? 33 : 44} selected={current} />
                <span className="node-text">
                  <strong className={technical ? 'code-name' : ''}>
                    {technical ? f.component || f.name : f.name}
                  </strong>
                  <span>{technical ? (f.component ? f.name : 'Nog uit te werken') : f.group}</span>
                </span>
              </button>
              {qs.length > 0 && (
                <button
                  className="question-dot"
                  title={qs[0].text}
                  aria-label={`Ontwerpvragen bij ${f.name} (${qs.length})`}
                  onClick={() => question(qs[0])}
                >
                  ?
                </button>
              )}
            </div>
          )
        })}
      </div>
      {!nodes.length && (
        <div className="overlay empty">
          <Layers3 />
          <h2>Begin met één functie</h2>
          <p>Wat kan een gebruiker doen in {p.name}?</p>
          <button className="btn primary" onClick={add}>
            <Plus />
            Functie toevoegen
          </button>
        </div>
      )}
      <div className="overlay layers floating">
        <button className={!technical ? 'active' : ''} onClick={() => setLayer('function')}>
          <Layers3 />
          Functioneel
        </button>
        <button className={technical ? 'active' : ''} onClick={() => setLayer('tech')}>
          <CodeXml />
          Technisch
        </button>
      </div>
      <div className="overlay map-find">
        <button className="floating search-btn" onClick={search} aria-label="Zoek functie">
          <Search />
          <span>Zoeken</span>
          <kbd>{/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>
        <button
          className={'floating filter-btn' + (filter ? ' filtered' : '')}
          aria-label="Filteren"
          title="Filteren"
          onClick={() => setFilterOpen(!filterOpen)}
        >
          <SlidersHorizontal />
          {filter && <span>{matches.size}</span>}
        </button>
        {filterOpen && (
          <div className="popup filter-popup">
            <h4>Markeer op de kaart</h4>
            {[
              ['', 'Alle functies'],
              ...(selected ? [['nearby', 'Selectie en koppelingen']] : []),
              ['?', 'Met open vragen'],
              ...groups.map((g) => ['g' + g, g]),
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => {
                  setCamera(null)
                  setFilter(value)
                  setFilterOpen(false)
                }}
              >
                {label}
                {filter === value && <Check />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="overlay floating scale-tools">
        <IconButton label="Uitzoomen" onClick={() => zoom(camera.k / 1.2)}>
          <Minus />
        </IconButton>
        <button className="zoom-value" title="Terug naar 100%" onClick={() => zoom(1)}>
          {Math.round(camera.k * 100)}%
        </button>
        <IconButton label="Inzoomen" onClick={() => zoom(camera.k * 1.2)}>
          <Plus />
        </IconButton>
        <i />
        <IconButton label="Alles in beeld" onClick={() => setCamera(null)}>
          <Maximize />
        </IconButton>
      </div>
      <div className="overlay floating toolbelt">
        <IconButton
          label="Selecteren"
          className={tool === 'select' && !space ? 'active' : ''}
          onClick={reset}
        >
          <MousePointer2 fill={tool === 'select' ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton
          label="Kaart verschuiven"
          className={panning ? 'active' : ''}
          onClick={() => {
            reset()
            setTool('pan')
          }}
        >
          <Hand />
        </IconButton>
        <IconButton
          label="Functies koppelen"
          disabled={p.features.length < 2}
          className={tool === 'connect' ? 'active' : ''}
          onClick={() => {
            reset()
            if (tool !== 'connect') {
              setFilter('')
              setTool('connect')
            }
          }}
        >
          <Link2 />
        </IconButton>
        <i />
        <IconButton disabled={!undo} label="Ongedaan maken" onClick={undo}>
          <Undo2 />
        </IconButton>
        <IconButton disabled={!redo} label="Opnieuw" onClick={redo}>
          <Redo2 />
        </IconButton>
      </div>
      {tool === 'connect' && (
        <div className="overlay link-instruction floating">
          <ArrowUpRight />
          {start ? 'Kies de tweede functie' : 'Kies de eerste functie'}
          <IconButton label="Stop koppelen" onClick={reset}>
            <X />
          </IconButton>
        </div>
      )}
      <button className="overlay legend" onClick={help} title="Uitleg over de kaart">
        <span>
          <i />
          Direct
        </span>
        <span>
          <i className="dash" />
          Los
        </span>
        <CircleHelp />
      </button>
    </div>
  )
}
