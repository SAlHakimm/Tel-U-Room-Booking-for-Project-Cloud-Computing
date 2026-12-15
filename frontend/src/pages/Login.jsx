import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('rizky@student.telkomuniversity.ac.id')
  const [password, setPassword] = useState('rizky123')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      onLogin(await api.login(email, password))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-head">
          <span className="mark big">TU</span>
          <h1>TelU Room Booking</h1>
          <p>Masuk untuk memesan ruangan kampus</p>
        </div>
        <Message error={error} />
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label>Kata Sandi</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button className="btn block" disabled={busy}>
          {busy ? 'Memproses...' : 'Masuk'}
        </button>
        <p className="hint center">
          Belum punya akun? <Link to="/register">Daftar di sini</Link>
        </p>
      </form>
    </div>
  )
}
