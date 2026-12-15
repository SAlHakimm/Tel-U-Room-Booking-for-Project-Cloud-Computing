import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'

const EMPTY = { name: '', email: '', faculty: 'Informatika', role: 'student', password: '' }

export default function Register() {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    try {
      const user = await api.register(form)
      setInfo(`Akun ${user.email} berhasil dibuat. Silakan masuk.`)
      setForm(EMPTY)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-head">
          <span className="mark big">TU</span>
          <h1>Daftar Akun</h1>
          <p>Gunakan email resmi Telkom University</p>
        </div>
        <Message error={error} info={info} />
        <label>Nama Lengkap</label>
        <input value={form.name} onChange={set('name')} minLength={3} required />
        <label>Email</label>
        <input type="email" value={form.email} onChange={set('email')} required />
        <div className="grid2">
          <div>
            <label>Fakultas</label>
            <input value={form.faculty} onChange={set('faculty')} required />
          </div>
          <div>
            <label>Peran</label>
            <select value={form.role} onChange={set('role')}>
              <option value="student">Student</option>
              <option value="lecturer">Lecturer</option>
            </select>
          </div>
        </div>
        <label>Kata Sandi</label>
        <input type="password" value={form.password} onChange={set('password')} minLength={6} required />
        <p className="hint">Minimal 8 karakter. Akun Admin hanya dapat dibuat oleh Admin.</p>
        <button className="btn block">Buat Akun</button>
        <p className="hint center">
          Sudah punya akun? <Link to="/">Masuk</Link>
        </p>
      </form>
    </div>
  )
}
