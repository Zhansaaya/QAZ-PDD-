/**
 * Схемы дорожных ситуаций (SVG). Описываются данными в уроках (тип Scene),
 * знаки поверх схемы — оригинальные изображения из каталога (SignImage).
 */
import type { ReactNode } from 'react';
import type { Dir, Light, Scene, SceneCar, Turn } from '../../course/types';
import { SignImage } from '../SignImage';

const ASPHALT = '#475569';
const VERGE = '#d9e7d2';
const LINE = '#f8fafc';

/* ---------- общие элементы ---------- */

function Car({ x, y, angle, color = '#1d63eb', label, kind = 'car' }: { x: number; y: number; angle: number; color?: string; label?: string; kind?: SceneCar['kind'] }) {
  const len = kind === 'tram' ? 64 : kind === 'bus' || kind === 'truck' ? 46 : 32;
  const w = kind === 'tram' || kind === 'bus' || kind === 'truck' ? 20 : 17;
  const fill = kind === 'tram' ? '#ea580c' : kind === 'police' ? '#f8fafc' : color;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect x={-len / 2} y={-w / 2} width={len} height={w} rx={kind === 'tram' ? 4 : 6} fill={fill} stroke="#0f172a" strokeWidth={1.2} />
      {/* лобовое стекло — по направлению движения (вправо в локальных координатах) */}
      <rect x={len / 2 - 11} y={-w / 2 + 3} width={5} height={w - 6} rx={1.5} fill="#cbd5e1" opacity={0.9} />
      {kind === 'truck' && <line x1={len / 2 - 16} y1={-w / 2} x2={len / 2 - 16} y2={w / 2} stroke="#0f172a" strokeWidth={1.2} />}
      {kind === 'police' && (
        <>
          <rect x={-3} y={-w / 2 + 2} width={4} height={(w - 4) / 2} fill="#2563eb" />
          <rect x={-3} y={0} width={4} height={(w - 4) / 2} fill="#dc2626" />
        </>
      )}
      {label && (
        <text x={-2} y={0} transform={`rotate(${-angle} -2 0)`} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} fill={kind === 'police' ? '#0f172a' : '#fff'}>
          {label}
        </text>
      )}
    </g>
  );
}

function ArrowDefs({ id }: { id: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#facc15" />
      </marker>
    </defs>
  );
}

const pathStyle = (id: string) => ({ fill: 'none', stroke: '#facc15', strokeWidth: 3.5, strokeDasharray: '7 5', markerEnd: `url(#${id})` });

function Lamp({ cx, cy, r, color, on, blink }: { cx: number; cy: number; r: number; color: string; on: boolean; blink?: boolean }) {
  return (
    <circle cx={cx} cy={cy} r={r} fill={on ? color : '#1e293b'} stroke="#0f172a" strokeWidth={1}>
      {on && blink && <animate attributeName="opacity" values="1;0.15;1" dur="1.2s" repeatCount="indefinite" />}
    </circle>
  );
}

function MiniLight({ x, y, light, vertical = true }: { x: number; y: number; light: Light; vertical?: boolean }) {
  const r = 4.2;
  const pos = (i: number) => (vertical ? { cx: x, cy: y + i * 10 } : { cx: x + i * 10, cy: y });
  return (
    <g>
      <rect x={vertical ? x - 7 : x - 7} y={vertical ? y - 7 : y - 7} width={vertical ? 14 : 34} height={vertical ? 34 : 14} rx={3} fill="#0f172a" />
      <Lamp {...pos(0)} r={r} color="#ef4444" on={light === 'red' || light === 'redyellow'} />
      <Lamp {...pos(1)} r={r} color="#facc15" on={light === 'yellow' || light === 'redyellow' || light === 'flash'} blink={light === 'flash'} />
      <Lamp {...pos(2)} r={r} color="#22c55e" on={light === 'green'} />
    </g>
  );
}

/** Обёртка: SVG + слой со знаками (HTML поверх, проценты от размеров) */
function Frame({ w, h, children, overlay, label }: { w: number; h: number; children: ReactNode; overlay?: { x: number; y: number; id: string; size?: number }[]; label: string }) {
  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-[#d9e7d2]" style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 h-full w-full" role="img" aria-label={label}>
        {children}
      </svg>
      {overlay?.map((o, i) => {
        const size = o.size ?? 28;
        return (
          <div
            key={i}
            className="absolute rounded bg-white/70 p-0.5 shadow-sm"
            style={{ left: `${((o.x - size / 2) / w) * 100}%`, top: `${((o.y - size / 2) / h) * 100}%`, width: `${(size / w) * 100}%`, height: `${(size / h) * 100}%` }}
          >
            <SignImage id={o.id} className="h-full w-full" />
          </div>
        );
      })}
    </div>
  );
}

/* ---------- перекрёсток ---------- */

const C = 150; // центр
const HW = 40; // половина ширины дороги
const ENTRY: Record<Dir, [number, number]> = { S: [165, 262], N: [135, 38], E: [262, 135], W: [38, 165] };
const HEADING: Record<Dir, number> = { S: -90, N: 90, E: 180, W: 0 }; // угол машины, въезжающей с этой стороны
const EXIT_END: Record<Dir, [number, number]> = { N: [165, 6], E: [294, 165], W: [6, 135], S: [135, 294] };
const TURNS: Record<Dir, Record<Exclude<Turn, 'u'>, Dir>> = {
  S: { straight: 'N', left: 'W', right: 'E' },
  N: { straight: 'S', left: 'E', right: 'W' },
  E: { straight: 'W', left: 'S', right: 'N' },
  W: { straight: 'E', left: 'N', right: 'S' },
};
const ROTATE: Record<Dir, number> = { S: 0, W: 90, N: 180, E: 270 }; // поворот базового пути «с юга»

function carPath(from: Dir, turn: Turn): string {
  const [sx, sy] = ENTRY[from];
  if (turn === 'u') {
    // разворот, построенный для въезда с юга и повёрнутый
    const base = 'M165,246 L165,160 Q165,128 150,128 Q135,128 135,160 L135,292';
    return rotatePath(base, ROTATE[from]);
  }
  const to = TURNS[from][turn];
  const [ex, ey] = EXIT_END[to];
  const start = [sx + (from === 'E' ? -16 : from === 'W' ? 16 : 0), sy + (from === 'S' ? -16 : from === 'N' ? 16 : 0)];
  if (turn === 'straight') return `M${start[0]},${start[1]} L${ex},${ey}`;
  // контрольная точка — пересечение оси въезда и оси выезда
  const cx = from === 'S' || from === 'N' ? sx : ex;
  const cy = from === 'S' || from === 'N' ? ey : sy;
  const edge = (d: Dir, x: number, y: number) => (d === 'S' ? [x, C + HW] : d === 'N' ? [x, C - HW] : d === 'E' ? [C + HW, y] : [C - HW, y]);
  const [ax, ay] = edge(from, sx, sy);
  const [bx, by] = edge(to, ex, ey);
  return `M${start[0]},${start[1]} L${ax},${ay} Q${cx},${cy} ${bx},${by} L${ex},${ey}`;
}

function rotatePath(d: string, deg: number): string {
  if (!deg) return d;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, a, b) => {
    const x = Number(a) - C;
    const y = Number(b) - C;
    return `${(x * cos - y * sin + C).toFixed(1)},${(x * sin + y * cos + C).toFixed(1)}`;
  });
}

function Zebra({ dir }: { dir: Dir }) {
  const stripes = [];
  for (let i = 0; i < 7; i++) {
    const o = C - HW + 4 + i * 11;
    if (dir === 'S') stripes.push(<rect key={i} x={o} y={C + HW + 4} width={6} height={18} fill={LINE} />);
    if (dir === 'N') stripes.push(<rect key={i} x={o} y={C - HW - 22} width={6} height={18} fill={LINE} />);
    if (dir === 'E') stripes.push(<rect key={i} x={C + HW + 4} y={o} width={18} height={6} fill={LINE} />);
    if (dir === 'W') stripes.push(<rect key={i} x={C - HW - 22} y={o} width={18} height={6} fill={LINE} />);
  }
  return <g>{stripes}</g>;
}

function CrossScene({ s, label }: { s: Extract<Scene, { kind: 'cross' }>; label: string }) {
  const arms: Dir[] = (['N', 'S', 'E', 'W'] as Dir[]).filter((d) => d !== s.tjunction);
  const id = 'arr-cross';
  const lightPos: Record<Dir, [number, number]> = { S: [204, 206], N: [96, 64], E: [212, 94], W: [64, 196] };
  const signPos: Record<Dir, [number, number]> = { S: [222, 236], N: [78, 64], E: [236, 78], W: [64, 222] };
  return (
    <Frame w={300} h={300} label={label} overlay={s.signs?.map((g) => ({ x: signPos[g.at][0], y: signPos[g.at][1], id: g.id }))}>
      <ArrowDefs id={id} />
      <rect width={300} height={300} fill={VERGE} />
      {arms.includes('N') && <rect x={C - HW} y={0} width={HW * 2} height={C} fill={ASPHALT} />}
      {arms.includes('S') && <rect x={C - HW} y={C} width={HW * 2} height={C} fill={ASPHALT} />}
      {arms.includes('W') && <rect x={0} y={C - HW} width={C} height={HW * 2} fill={ASPHALT} />}
      {arms.includes('E') && <rect x={C} y={C - HW} width={C} height={HW * 2} fill={ASPHALT} />}
      <rect x={C - HW} y={C - HW} width={HW * 2} height={HW * 2} fill={ASPHALT} />
      {/* главная дорога — выделение */}
      {s.main?.map((d) => {
        const p = { N: [C - HW, 0, HW * 2, C - HW], S: [C - HW, C + HW, HW * 2, C - HW], W: [0, C - HW, C - HW, HW * 2], E: [C + HW, C - HW, C - HW, HW * 2] }[d];
        return <rect key={d} x={p[0]} y={p[1]} width={p[2]} height={p[3]} fill="#facc15" opacity={0.16} />;
      })}
      {s.main && s.main.length > 0 && <rect x={C - HW} y={C - HW} width={HW * 2} height={HW * 2} fill="#facc15" opacity={0.16} />}
      {/* осевые линии */}
      {arms.includes('N') && <line x1={C} y1={0} x2={C} y2={C - HW - 2} stroke={LINE} strokeWidth={2} strokeDasharray="10 8" />}
      {arms.includes('S') && <line x1={C} y1={C + HW + 2} x2={C} y2={300} stroke={LINE} strokeWidth={2} strokeDasharray="10 8" />}
      {arms.includes('W') && <line x1={0} y1={C} x2={C - HW - 2} y2={C} stroke={LINE} strokeWidth={2} strokeDasharray="10 8" />}
      {arms.includes('E') && <line x1={C + HW + 2} y1={C} x2={300} y2={C} stroke={LINE} strokeWidth={2} strokeDasharray="10 8" />}
      {s.peds?.map((d) => <Zebra key={d} dir={d} />)}
      {s.cars.map((c, i) => (
        <path key={i} d={carPath(c.from, c.turn ?? 'straight')} style={{ ...pathStyle(id), stroke: c.color ?? '#facc15' }} opacity={0.9} markerEnd={`url(#${id})`} />
      ))}
      {s.cars.map((c, i) => (
        <Car key={i} x={ENTRY[c.from][0]} y={ENTRY[c.from][1]} angle={HEADING[c.from]} color={c.color} label={c.label} kind={c.kind} />
      ))}
      {s.lights &&
        (Object.entries(s.lights) as [Dir, Light][]).map(([d, l]) => <MiniLight key={d} x={lightPos[d][0]} y={lightPos[d][1]} light={l} vertical={d === 'S' || d === 'N'} />)}
      {s.peds?.map((d) => {
        const p = { S: [C - HW - 10, C + HW + 13], N: [C + HW + 10, C - HW - 13], E: [C + HW + 13, C + HW + 10], W: [C - HW - 13, C - HW - 10] }[d];
        return <circle key={`p${d}`} cx={p[0]} cy={p[1]} r={6} fill="#f97316" stroke="#7c2d12" strokeWidth={1.5} />;
      })}
    </Frame>
  );
}

/* ---------- участок дороги ---------- */

function RoadSceneView({ s, label }: { s: Extract<Scene, { kind: 'road' }>; label: string }) {
  const W = 300;
  const H = 130;
  const top = 35;
  const bot = 95;
  const mid = 65;
  const X = (p: number) => (p / 100) * W;
  const id = 'arr-road';
  const laneY = (lane: 0 | 1) => (lane === 1 ? 80 : 50);
  const center = () => {
    switch (s.center) {
      case 'solid':
        return <line x1={0} y1={mid} x2={W} y2={mid} stroke={LINE} strokeWidth={2.2} />;
      case 'double':
        return (
          <>
            <line x1={0} y1={mid - 2.5} x2={W} y2={mid - 2.5} stroke={LINE} strokeWidth={2} />
            <line x1={0} y1={mid + 2.5} x2={W} y2={mid + 2.5} stroke={LINE} strokeWidth={2} />
          </>
        );
      case 'approach':
        return <line x1={0} y1={mid} x2={W} y2={mid} stroke={LINE} strokeWidth={2.2} strokeDasharray="22 6" />;
      case 'dashed':
        return <line x1={0} y1={mid} x2={W} y2={mid} stroke={LINE} strokeWidth={2.2} strokeDasharray="10 10" />;
      default:
        return null;
    }
  };
  const arrow = (c: (typeof s.cars)[number]) => {
    const x = X(c.x);
    const y = laneY(c.lane);
    const dirx = c.lane === 1 ? 1 : -1;
    switch (c.arrow) {
      case 'overtake':
        return <path d={`M${x + dirx * 20},${y} C${x + dirx * 45},${y} ${x + dirx * 45},${laneY(c.lane === 1 ? 0 : 1)} ${x + dirx * 75},${laneY(c.lane === 1 ? 0 : 1)} L${x + dirx * 120},${laneY(c.lane === 1 ? 0 : 1)}`} style={pathStyle(id)} />;
      case 'straight':
        return <path d={`M${x + dirx * 20},${y} L${x + dirx * 70},${y}`} style={pathStyle(id)} />;
      case 'uturn':
        return <path d={`M${x + dirx * 18},${y} C${x + dirx * 55},${y} ${x + dirx * 55},${laneY(c.lane === 1 ? 0 : 1)} ${x + dirx * 18},${laneY(c.lane === 1 ? 0 : 1)} L${x - dirx * 30},${laneY(c.lane === 1 ? 0 : 1)}`} style={pathStyle(id)} />;
      case 'left':
        return <path d={`M${x + dirx * 18},${y} Q${x + dirx * 50},${y} ${x + dirx * 50},${c.lane === 1 ? top - 30 : bot + 30}`} style={pathStyle(id)} />;
      case 'stop':
        return <rect x={x + dirx * 18 - 2} y={y - 10} width={4} height={20} fill="#ef4444" rx={1} />;
      default:
        return null;
    }
  };
  return (
    <Frame
      w={W}
      h={H}
      label={label}
      overlay={s.signs?.map((g) => ({ x: X(g.x), y: g.top ? 16 : 114, id: g.id, size: 26 }))}
    >
      <ArrowDefs id={id} />
      <rect width={W} height={H} fill={VERGE} />
      <rect x={0} y={top - 6} width={W} height={6} fill="#cbd5e1" />
      <rect x={0} y={bot} width={W} height={6} fill="#cbd5e1" />
      <rect x={0} y={top} width={W} height={bot - top} fill={ASPHALT} />
      {center()}
      {s.crosswalk !== undefined &&
        Array.from({ length: 6 }, (_, i) => <rect key={i} x={X(s.crosswalk!) - 9} y={top + 3 + i * 10} width={18} height={6} fill={LINE} />)}
      {s.busStop !== undefined && (
        <g>
          <rect x={X(s.busStop) - 18} y={bot + 1} width={36} height={4} fill="#facc15" />
          <rect x={X(s.busStop) - 7} y={bot + 8} width={14} height={14} rx={2} fill="#2563eb" />
          <text x={X(s.busStop)} y={bot + 15.5} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={700} fill="#fff">
            A
          </text>
        </g>
      )}
      {s.marks?.map((m, i) => (
        <g key={i}>
          <rect x={X(m.x) - Math.max(26, m.text.length * 3.1 + 6)} y={4} width={Math.max(52, m.text.length * 6.2 + 12)} height={15} rx={4} fill="#0f172a" opacity={0.75} />
          <text x={X(m.x)} y={11.5} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight={600} fill="#fff">
            {m.text}
          </text>
        </g>
      ))}
      {s.triangle !== undefined && (
        <path d={`M${X(s.triangle)},${laneY(1) - 9} L${X(s.triangle) + 9},${laneY(1) + 7} L${X(s.triangle) - 9},${laneY(1) + 7} Z`} fill="#fff" stroke="#dc2626" strokeWidth={3} />
      )}
      {s.cars.map((c, i) => (
        <g key={`a${i}`}>{arrow(c)}</g>
      ))}
      {s.cars.map((c, i) => (
        <Car key={i} x={X(c.x)} y={laneY(c.lane)} angle={c.lane === 1 ? 0 : 180} color={c.color} label={c.label} kind={c.kind} />
      ))}
    </Frame>
  );
}

/* ---------- круговое движение ---------- */

function RoundaboutScene({ s, label }: { s: Extract<Scene, { kind: 'roundabout' }>; label: string }) {
  const id = 'arr-round';
  const R = 64;
  const ang: Record<Dir, number> = { E: 0, S: 90, W: 180, N: 270 };
  const pt = (a: number, r = R) => [C + r * Math.cos((a * Math.PI) / 180), C + r * Math.sin((a * Math.PI) / 180)];
  return (
    <Frame w={300} h={300} label={label}>
      <ArrowDefs id={id} />
      <rect width={300} height={300} fill={VERGE} />
      <rect x={C - HW} y={0} width={HW * 2} height={300} fill={ASPHALT} />
      <rect x={0} y={C - HW} width={300} height={HW * 2} fill={ASPHALT} />
      <circle cx={C} cy={C} r={92} fill={ASPHALT} />
      <circle cx={C} cy={C} r={38} fill="#86b77a" stroke={LINE} strokeWidth={2} />
      <circle cx={C} cy={C} r={R} fill="none" stroke={LINE} strokeWidth={1.5} strokeDasharray="8 8" opacity={0.6} />
      {s.cars.map((c, i) => {
        const a0 = ang[c.from] - 18;
        let a1 = ang[c.exit] + 18;
        while (a1 > a0) a1 -= 360; // против часовой стрелки (правостороннее движение)
        const [x0, y0] = pt(a0);
        const [x1, y1] = pt(a1);
        const large = a0 - a1 > 180 ? 1 : 0;
        const start = ENTRY[c.from];
        const end = EXIT_END[c.exit];
        const d = c.inside
          ? `M${pt(ang[c.from] - 40).join(',')} A${R},${R} 0 ${a0 - 22 - a1 > 180 ? 1 : 0} 0 ${x1},${y1} L${end[0]},${end[1]}`
          : `M${start[0]},${start[1]} L${x0},${y0} A${R},${R} 0 ${large} 0 ${x1},${y1} L${end[0]},${end[1]}`;
        return <path key={i} d={d} style={{ ...pathStyle(id), stroke: c.color ?? '#facc15' }} />;
      })}
      {s.cars.map((c, i) => {
        if (c.inside) {
          const a = ang[c.from] - 40;
          const [x, y] = pt(a);
          return <Car key={i} x={x} y={y} angle={a - 90} color={c.color} label={c.label} />;
        }
        return <Car key={i} x={ENTRY[c.from][0]} y={ENTRY[c.from][1]} angle={HEADING[c.from]} color={c.color} label={c.label} />;
      })}
    </Frame>
  );
}

/* ---------- железнодорожный переезд ---------- */

function RailScene({ s, label }: { s: Extract<Scene, { kind: 'rail' }>; label: string }) {
  return (
    <Frame w={300} h={300} label={label}>
      <rect width={300} height={300} fill={VERGE} />
      <rect x={C - HW} y={0} width={HW * 2} height={300} fill={ASPHALT} />
      <line x1={C} y1={0} x2={C} y2={300} stroke={LINE} strokeWidth={2} strokeDasharray="10 8" />
      {Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x={i * 16} y={92} width={7} height={46} fill="#78716c" />
      ))}
      <line x1={0} y1={102} x2={300} y2={102} stroke="#57534e" strokeWidth={4} />
      <line x1={0} y1={128} x2={300} y2={128} stroke="#57534e" strokeWidth={4} />
      {/* стоп-линия */}
      <line x1={C} y1={196} x2={C + HW} y2={196} stroke={LINE} strokeWidth={4} />
      {/* шлагбаум */}
      <circle cx={C + HW + 8} cy={176} r={5} fill="#0f172a" />
      {s.barrier === 'down' ? (
        <g>
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={C + HW + 8 - (i + 1) * 9} y={173} width={9} height={6} fill={i % 2 ? '#fff' : '#dc2626'} />
          ))}
        </g>
      ) : s.barrier === 'up' ? (
        <g>
          {Array.from({ length: 5 }, (_, i) => (
            <rect key={i} x={C + HW + 5} y={176 - (i + 1) * 9} width={6} height={9} fill={i % 2 ? '#fff' : '#dc2626'} />
          ))}
        </g>
      ) : null}
      {/* светофор переезда */}
      {s.light && (
        <g>
          <rect x={C + HW + 22} y={188} width={44} height={20} rx={10} fill="#0f172a" />
          {s.light === 'white' ? (
            <Lamp cx={C + HW + 44} cy={198} r={6} color="#f8fafc" on blink />
          ) : (
            <>
              <Lamp cx={C + HW + 33} cy={198} r={6} color="#ef4444" on={s.light === 'red'} blink />
              <Lamp cx={C + HW + 55} cy={198} r={6} color="#ef4444" on={false} />
            </>
          )}
        </g>
      )}
      {s.train && (
        <g>
          <rect x={6} y={100} width={110} height={30} rx={5} fill="#16a34a" stroke="#0f172a" strokeWidth={1.2} />
          <rect x={98} y={106} width={10} height={18} fill="#cbd5e1" />
          <rect x={-60} y={100} width={62} height={30} rx={5} fill="#15803d" stroke="#0f172a" strokeWidth={1.2} />
        </g>
      )}
      {s.car !== false && <Car x={165} y={236} angle={-90} label="A" />}
    </Frame>
  );
}

/* ---------- светофор крупно ---------- */

function LightScene({ s, label }: { s: Extract<Scene, { kind: 'light' }>; label: string }) {
  return (
    <Frame w={300} h={220} label={label}>
      <rect width={300} height={220} fill="#e2e8f0" />
      <rect x={146} y={176} width={8} height={44} fill="#334155" />
      <rect x={118} y={14} width={64} height={166} rx={14} fill="#0f172a" />
      <Lamp cx={150} cy={46} r={20} color="#ef4444" on={s.main === 'red' || s.main === 'redyellow'} />
      <Lamp cx={150} cy={97} r={20} color="#facc15" on={s.main === 'yellow' || s.main === 'redyellow' || s.main === 'flash'} blink={s.main === 'flash'} />
      <Lamp cx={150} cy={148} r={20} color="#22c55e" on={s.main === 'green'} />
      {s.arrow && (
        <g>
          <rect x={s.arrow === 'right' ? 186 : 70} y={126} width={44} height={44} rx={10} fill="#0f172a" />
          <circle cx={s.arrow === 'right' ? 208 : 92} cy={148} r={18} fill="#14532d" />
          <path
            d={s.arrow === 'right' ? 'M196,148 L216,148 M209,140 L218,148 L209,156' : 'M104,148 L84,148 M91,140 L82,148 L91,156'}
            stroke="#4ade80"
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </Frame>
  );
}

/* ---------- регулировщик (вид сверху, водитель — внизу) ---------- */

function RegulatorScene({ s, label }: { s: Extract<Scene, { kind: 'regulator' }>; label: string }) {
  // куда смотрит регулировщик: грудь к водителю (юг), спина (север), левый бок к водителю → лицом на запад, правый → на восток
  const face = { chest: 90, back: -90, left: 180, right: 0 }[s.facing];
  const arm = (side: 1 | -1, kind: 'out' | 'forward' | 'up' | 'down') => {
    // локальные координаты: лицо смотрит по +x, правая рука — +y (по часовой)
    if (kind === 'out') return <line x1={0} y1={side * 14} x2={0} y2={side * 44} stroke="#1e3a8a" strokeWidth={9} strokeLinecap="round" />;
    if (kind === 'forward')
      return (
        <g>
          <line x1={0} y1={side * 14} x2={36} y2={side * 16} stroke="#1e3a8a" strokeWidth={9} strokeLinecap="round" />
          <line x1={36} y1={side * 16} x2={58} y2={side * 16} stroke="#fff" strokeWidth={5} strokeLinecap="round" />
          <line x1={46} y1={side * 16} x2={52} y2={side * 16} stroke="#dc2626" strokeWidth={5} />
        </g>
      );
    if (kind === 'up')
      return (
        <g>
          <circle cx={0} cy={side * 18} r={7} fill="#1e3a8a" />
          <path d={`M-8,${side * 18} l8,-12 l8,12`} transform={`rotate(${-face} 0 ${side * 18})`} stroke="#facc15" strokeWidth={3} fill="none" />
        </g>
      );
    return <line x1={0} y1={side * 14} x2={-6} y2={side * 20} stroke="#1e3a8a" strokeWidth={9} strokeLinecap="round" />;
  };
  const right = s.pose === 'side' ? 'out' : s.pose === 'forward' ? 'forward' : 'up';
  const left = s.pose === 'side' ? 'out' : 'down';
  return (
    <Frame w={300} h={300} label={label}>
      <rect width={300} height={300} fill={VERGE} />
      <rect x={C - HW} y={0} width={HW * 2} height={300} fill={ASPHALT} />
      <rect x={0} y={C - HW} width={300} height={HW * 2} fill={ASPHALT} />
      <circle cx={C} cy={C} r={30} fill="#f1f5f9" opacity={0.25} />
      <g transform={`translate(${C} ${C}) rotate(${face})`}>
        {arm(1, right)}
        {arm(-1, left)}
        <ellipse cx={0} cy={0} rx={11} ry={18} fill="#1e40af" stroke="#0f172a" strokeWidth={1.2} />
        <circle cx={2} cy={0} r={9} fill="#f5d0a9" stroke="#0f172a" strokeWidth={1} />
        <path d="M-4,-9 A9,9 0 0,0 -4,9 Z" fill="#1e3a8a" />
        <path d="M6,-4 L12,0 L6,4 Z" fill="#0f172a" />
      </g>
      <Car x={165} y={252} angle={-90} label="A" />
    </Frame>
  );
}

export function RoadScene({ scene, label = '' }: { scene: Scene; label?: string }) {
  switch (scene.kind) {
    case 'cross':
      return <CrossScene s={scene} label={label} />;
    case 'road':
      return <RoadSceneView s={scene} label={label} />;
    case 'roundabout':
      return <RoundaboutScene s={scene} label={label} />;
    case 'rail':
      return <RailScene s={scene} label={label} />;
    case 'light':
      return <LightScene s={scene} label={label} />;
    case 'regulator':
      return <RegulatorScene s={scene} label={label} />;
  }
}
