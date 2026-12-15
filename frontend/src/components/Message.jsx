export default function Message({ error, info }) {
  if (!error && !info) return null
  return <div className={error ? 'msg err' : 'msg ok'}>{error || info}</div>
}
