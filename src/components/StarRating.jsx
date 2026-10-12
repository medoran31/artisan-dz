export function Stars({ value = 0, count, size = 'md' }) {
  const rounded = Math.round(value)
  return (
    <span className="stars">
      <span className="stars__icons" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} className={i <= rounded ? 'on' : ''}>
            ★
          </i>
        ))}
      </span>
      {typeof count === 'number' && (
        <span>
          {value > 0 ? <b>{value.toFixed(1)}</b> : 'Aucun avis'}
          {count > 0 ? ` · ${count} avis` : ''}
        </span>
      )}
    </span>
  )
}

export function StarsInput({ value, onChange }) {
  return (
    <div className="rate-input" role="radiogroup" aria-label="Note">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={n <= value ? 'on' : ''}
          onClick={() => onChange(n)}
          aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          aria-checked={n === value}
          role="radio"
        >
          ★
        </button>
      ))}
    </div>
  )
}
