import { CardData } from '../types'

// ── Color palette ────────────────────────────────────────────────────────────
const PALETTE: Record<string, { bg: string; dark: string }> = {
  red:    { bg: '#CC0000', dark: '#8B0000' },
  blue:   { bg: '#005BB5', dark: '#003A75' },
  green:  { bg: '#007A38', dark: '#004D22' },
  yellow: { bg: '#FFAA00', dark: '#AA7000' },
  wild:   { bg: '#1A1A2E', dark: '#0D0D1A' },
}

// Card dimensions per size
const SIZES = {
  small:  { w: 46,  h: 69  },
  medium: { w: 62,  h: 93  },
  large:  { w: 82,  h: 123 },
}

function getLabel(card: CardData): string {
  switch (card.type) {
    case 'number':         return String(card.value)
    case 'skip':           return '⊘'
    case 'reverse':        return '↺'
    case 'draw_two':       return '+2'
    case 'wild':           return 'W'
    case 'wild_draw_four': return '+4'
    default:               return '?'
  }
}

// Font size for centre symbol — shorter strings can be bigger
function centreSize(w: number, label: string): number {
  if (label.length === 1) return Math.round(w * 0.46)
  if (label.length === 2) return Math.round(w * 0.38)
  return Math.round(w * 0.30)
}

function cornerSize(w: number, label: string): number {
  if (label.length === 1) return Math.round(w * 0.22)
  return Math.round(w * 0.17)
}

// ── Wild-card centre: 4-colour diamond inside a circle ───────────────────────
function WildCentre({ cx, cy, r, label }: { cx: number; cy: number; r: number; label: string }) {
  const id = `wc-${Math.round(r)}`
  const fs = label === '+4' ? Math.round(r * 0.6) : 0
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        {/* top   = red   */}
        <polygon points={`${cx},${cy} ${cx - r},${cy - r} ${cx + r},${cy - r}`} fill="#CC0000" />
        {/* right = blue  */}
        <polygon points={`${cx},${cy} ${cx + r},${cy - r} ${cx + r},${cy + r}`} fill="#005BB5" />
        {/* bottom = yellow */}
        <polygon points={`${cx},${cy} ${cx + r},${cy + r} ${cx - r},${cy + r}`} fill="#FFAA00" />
        {/* left  = green */}
        <polygon points={`${cx},${cy} ${cx - r},${cy + r} ${cx - r},${cy - r}`} fill="#007A38" />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="white" strokeWidth={Math.max(1.5, r * 0.07)} />
      {fs > 0 && (
        <text
          x={cx} y={cy + fs * 0.36}
          textAnchor="middle"
          fontSize={fs}
          fontWeight="bold"
          fontFamily="Arial, Helvetica, sans-serif"
          fill="white"
          stroke="#000"
          strokeWidth={1.5}
          paintOrder="stroke"
        >
          +4
        </text>
      )}
    </g>
  )
}

// ── Card back ────────────────────────────────────────────────────────────────
export function CardBack({ size = 'medium' }: { size?: keyof typeof SIZES }) {
  const { w, h } = SIZES[size]
  const rx = Math.round(w * 0.1)
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ flexShrink: 0 }}>
      <rect x={1} y={1} width={w - 2} height={h - 2} rx={rx} ry={rx} fill="#10101E" />
      <rect x={3} y={3} width={w - 6} height={h - 6} rx={rx - 1} ry={rx - 1}
        fill="none" stroke="#E94560" strokeWidth={2} />
      <ellipse
        cx={w / 2} cy={h / 2}
        rx={w * 0.28} ry={h * 0.34}
        fill="#E94560"
        opacity={0.12}
        transform={`rotate(30 ${w / 2} ${h / 2})`}
      />
      <text
        x={w / 2} y={h / 2 + w * 0.09}
        textAnchor="middle"
        fontSize={Math.round(w * 0.24)}
        fontWeight="900"
        fontFamily="Arial, Helvetica, sans-serif"
        fill="#E94560"
        letterSpacing={2}
      >
        UNO
      </text>
    </svg>
  )
}

// ── UnoCard ──────────────────────────────────────────────────────────────────
interface Props {
  card: CardData
  playable?: boolean
  isMyTurn?: boolean
  onClick?: () => void
  size?: keyof typeof SIZES
}

export default function UnoCard({
  card,
  playable = false,
  isMyTurn = false,
  onClick,
  size = 'medium',
}: Props) {
  const { w, h } = SIZES[size]
  const colors = PALETTE[card.color] ?? PALETTE.wild
  const label   = getLabel(card)
  const isWild  = card.color === 'wild'
  const rx      = Math.round(w * 0.1)
  const cs      = centreSize(w, label)
  const cors    = cornerSize(w, label)
  const cx      = w / 2
  const cy      = h / 2
  const wildR   = Math.round(w * 0.28)

  const canClick  = playable && isMyTurn && !!onClick
  const dimmed    = isMyTurn && !playable
  const glowStyle = canClick
    ? 'drop-shadow(0 0 5px rgba(255,255,255,0.55)) drop-shadow(0 2px 8px rgba(0,0,0,0.6))'
    : 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{
        cursor:  canClick ? 'pointer' : 'default',
        opacity: dimmed ? 0.38 : 1,
        filter:  glowStyle,
        transition: 'opacity 0.15s, filter 0.15s, transform 0.1s',
        flexShrink: 0,
        transform: canClick ? 'translateY(0)' : undefined,
      }}
      onClick={canClick ? onClick : undefined}
    >
      {/* Shadow layer */}
      <rect x={1} y={2} width={w - 2} height={h - 2} rx={rx} ry={rx} fill={colors.dark} />

      {/* Main background */}
      <rect x={1} y={1} width={w - 2} height={h - 3} rx={rx} ry={rx} fill={colors.bg} />

      {/* White border inset */}
      <rect
        x={3} y={3} width={w - 6} height={h - 7}
        rx={rx - 1} ry={rx - 1}
        fill="none"
        stroke="white"
        strokeWidth={1.5}
      />

      {/* Inner oval (decorative — skip for wild) */}
      {!isWild && (
        <ellipse
          cx={cx} cy={cy - 1}
          rx={w * 0.37} ry={h * 0.40}
          fill="rgba(255,255,255,0.13)"
          transform={`rotate(30 ${cx} ${cy})`}
        />
      )}

      {/* Centre symbol */}
      {isWild ? (
        <WildCentre cx={cx} cy={cy - 1} r={wildR} label={label} />
      ) : (
        <text
          x={cx} y={cy - 1 + cs * 0.37}
          textAnchor="middle"
          fontSize={cs}
          fontWeight="bold"
          fontFamily="Arial, Helvetica, sans-serif"
          fill="white"
          stroke={colors.dark}
          strokeWidth={Math.max(1, cs * 0.04)}
          paintOrder="stroke"
        >
          {label}
        </text>
      )}

      {/* Top-left corner */}
      <text
        x={5} y={5 + cors}
        fontSize={cors}
        fontWeight="bold"
        fontFamily="Arial, Helvetica, sans-serif"
        fill="white"
      >
        {label}
      </text>

      {/* Bottom-right corner (rotated 180° around card centre) */}
      <g transform={`rotate(180 ${cx} ${cy})`}>
        <text
          x={5} y={5 + cors}
          fontSize={cors}
          fontWeight="bold"
          fontFamily="Arial, Helvetica, sans-serif"
          fill="white"
        >
          {label}
        </text>
      </g>
    </svg>
  )
}
