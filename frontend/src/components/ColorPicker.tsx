const COLORS = [
  { id: 'red',    label: 'Red',    bg: '#CC0000' },
  { id: 'blue',   label: 'Blue',   bg: '#005BB5' },
  { id: 'green',  label: 'Green',  bg: '#007A38' },
  { id: 'yellow', label: 'Yellow', bg: '#FFAA00' },
]

interface Props {
  onChoose: (color: string) => void
  onCancel: () => void
}

export default function ColorPicker({ onChoose, onCancel }: Props) {
  return (
    <div className="color-picker-overlay" onClick={onCancel}>
      <div className="color-picker" onClick={(e) => e.stopPropagation()}>
        <h3>Choose a colour</h3>
        <div className="color-grid">
          {COLORS.map((c) => (
            <button
              key={c.id}
              className="color-btn"
              style={{ backgroundColor: c.bg }}
              onClick={() => onChoose(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
