import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'

const EMPTY = { name: '', email: '', faculty: 'Informatika', role: 'student', password: '' }

export default function Register() {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      const user = await api.register(form)
      setInfo(`Akun ${user.email} berhasil dibuat. Silakan masuk.`)
      setForm(EMPTY)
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
          <div className="auth-head-row">
            <span className="mark big" aria-hidden="true">TU</span>
            <div>
              <h1>Daftar Akun</h1>
              <p>Gunakan email resmi Telkom University</p>
            </div>
          </div>
        </div>
        <Message error={error} info={info} />
        <label htmlFor="reg-name">Nama Lengkap</label>
        <input id="reg-name" value={form.name} onChange={set('name')} minLength={3} required />
        <label htmlFor="reg-email">Email</label>
        <input id="reg-email" type="email" value={form.email} onChange={set('email')} required />
        <div className="grid2">
          <div>
            <label htmlFor="reg-faculty">Fakultas</label>
            <input id="reg-faculty" value={form.faculty} onChange={set('faculty')} required />
          </div>
          <div>
            <label htmlFor="reg-role">Peran</label>
            <select id="reg-role" value={form.role} onChange={set('role')}>
              <option value="student">Student</option>
              <option value="lecturer">Lecturer</option>
            </select>
          </div>
        </div>
        <label htmlFor="reg-password">Kata Sandi</label>
        <input
          id="reg-password"
          type="password"
          value={form.password}
          onChange={set('password')}
          minLength={6}
          required
        />
        <p className="hint">Minimal 6 karakter. Akun Admin hanya dapat dibuat oleh Admin.</p>
        <button type="submit" className="btn block" disabled={busy}>
          {busy ? 'Menyimpan...' : 'Buat Akun'}
        </button>
        <p className="hint center">
          Sudah punya akun? <Link to="/">Masuk</Link> ·{' '}
          <Link to="/team">Profil Anggota Kelompok HOREEE</Link>
        </p>
      </form>
    </div>
  )
}
