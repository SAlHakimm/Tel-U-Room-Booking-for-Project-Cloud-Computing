import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, IS_DEMO_MODE } from '../api/client.js'
import Message from '../components/Message.jsx'

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'rizky@student.telkomuniversity.ac.id', password: 'rizky123' },
  { label: 'Lecturer', email: 'anindita@telkomuniversity.ac.id', password: 'anindita123' },
  { label: 'Admin', email: 'bagus@telkomuniversity.ac.id', password: 'bagus123' },
]

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { user, token } = await api.login(email, password)
      onLogin({ user, token })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const fillDemo = (acc) => {
    setEmail(acc.email)
    setPassword(acc.password)
    setError('')
  }

  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-head">
          <div className="auth-head-row">
            <span className="mark big" aria-hidden="true">TU</span>
            <div>
              <h1>TelU Room Booking</h1>
              <p>Masuk untuk memesan ruangan kampus</p>
            </div>
          </div>
        </div>
        <Message error={error} />
        {IS_DEMO_MODE && (
          <div className="banner-info">
            Mode Demo Vercel aktif — pilih akun demo di bawah untuk mencoba aplikasi secara langsung.
          </div>
        )}
        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@telkomuniversity.ac.id"
          required
        />
        <label htmlFor="login-password">Kata Sandi</label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Masukkan kata sandi"
          required
        />
        <button type="submit" className="btn block" disabled={busy}>
          {busy ? 'Memproses...' : 'Masuk'}
        </button>

        <div className="demo-box">
          <div className="lbl">Isi Akun Demo (Opsional)</div>
          <div className="demo-actions">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                className="btn ghost sm"
                onClick={() => fillDemo(acc)}
                disabled={busy}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="hint center">
          Belum punya akun? <Link to="/register">Daftar di sini</Link>
        </p>
        <p className="hint center">
          Tugas-12 PaaS · <Link to="/team">Lihat Profil Anggota Kelompok HOREEE</Link>
        </p>
      </form>
    </div>
  )
}
