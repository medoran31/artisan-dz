import { metierInfo } from '../lib/constants'
import { initials } from '../lib/format'

export default function Avatar({ name, metier, src, size = 'md' }) {
  const info = metierInfo(metier)
  const cls = size === 'lg' ? 'avatar avatar--lg' : 'avatar'
  if (src) {
    return <img className={cls} src={src} alt={name} loading="lazy" />
  }
  return (
    <div
      className={cls}
      style={{ background: `linear-gradient(135deg, ${info.color}, ${info.color}cc)` }}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  )
}
