import { IconAlert, IconCheck } from './Icons.jsx'

export default function Message({ error, info }) {
  if (!error && !info) return null
  return (
    <div
      className={error ? 'msg err' : 'msg ok'}
      role={error ? 'alert' : 'status'}
      aria-live="polite"
    >
      {error ? <IconAlert /> : <IconCheck />}
      <span>{error || info}</span>
    </div>
  )
}
