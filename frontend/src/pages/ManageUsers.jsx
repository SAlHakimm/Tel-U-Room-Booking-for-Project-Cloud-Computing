import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Message from '../components/Message.jsx'

const EMPTY_FORM = {
  name: '',
  email: '',
  faculty: '',
  role: 'student',
  password: '',
}

export default function ManageUsers({ currentUser, onSelfUpdate }) {
  const [users, setUsers] = useState([])
  const [roleFilter, setRoleFilter] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      setUsers(await api.listUsers({ role: roleFilter }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [roleFilter])

  useEffect(() => {
    load()
  }, [load])

  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const reset = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  const startEdit = (u) => {
    setError('')
    setInfo('')
    setEditingId(u.id)
    setForm({
      name: u.name,
      email: u.email,
      faculty: u.faculty,
      role: u.role,
      password: '',
    })
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!editingId && form.password.length < 6) {
      setError('Kata sandi minimal 6 karakter.')
      return
    }
    if (editingId && form.password && form.password.length < 6) {
      setError('Kata sandi baru minimal 6 karakter.')
      return
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      faculty: form.faculty.trim(),
      role: form.role,
    }
    if (!editingId || form.password) {
      payload.password = form.password
    }

    setBusy(true)
    try {
      if (editingId) {
        const updated = await api.updateUser(editingId, payload)
        if (editingId === currentUser.id) {
          onSelfUpdate?.(updated)
        }
        setInfo(`Data pengguna ${updated.name} berhasil diperbarui.`)
      } else {
        const created = await api.createUser(payload)
        setInfo(`Pengguna ${created.name} (${created.role}) berhasil ditambahkan.`)
      }
      reset()
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget || deleteTarget.id === currentUser.id) return
    setError('')
    setInfo('')
    setDeleting(true)
    try {
      await api.deleteUser(deleteTarget.id)
      if (editingId === deleteTarget.id) {
        reset()
      }
      setInfo(`Pengguna ${deleteTarget.name} telah dihapus.`)
      setDeleteTarget(null)
      await load()
    } catch (err) {
      setError(err.message)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Kelola Pengguna</h1>
          <p className="lead">
            Kelola akun mahasiswa, dosen, dan administrator yang terdaftar di sistem
          </p>
        </div>
      </div>

      <Message error={error} info={info} />

      <div className="chips" role="tablist" aria-label="Filter peran pengguna">
        {[
          ['', 'Semua'],
          ['student', 'Student'],
          ['lecturer', 'Lecturer'],
          ['admin', 'Admin'],
        ].map(([val, label]) => (
          <button
            key={val || 'all'}
            type="button"
            role="tab"
            aria-selected={roleFilter === val}
            className={`chip ${roleFilter === val ? 'on' : ''}`}
            onClick={() => setRoleFilter(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="row">
        <div className="grow card flush">
          {loading ? (
            <div className="loading-state" role="status" aria-live="polite">
              Memuat daftar pengguna...
            </div>
          ) : (
            <div className="table-scroll">
              <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Fakultas</th>
                  <th>Peran</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser.id
                  return (
                    <tr key={u.id}>
                      <td className="mono nowrap">#USR-{String(u.id).padStart(3, '0')}</td>
                      <td>
                        <b>{u.name}</b>
                        {isSelf && (
                          <span className="tag info" style={{ marginLeft: 8 }}>
                            Anda
                          </span>
                        )}
                      </td>
                      <td className="mono">{u.email}</td>
                      <td>{u.faculty}</td>
                      <td>
                        <span className={`role-pill ${u.role}`}>{u.role}</span>
                      </td>
                      <td className="nowrap">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => startEdit(u)}
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            className="btn danger sm"
                            disabled={isSelf}
                            title={
                              isSelf
                                ? 'Tidak dapat menghapus akun sendiri yang sedang login'
                                : `Hapus ${u.name}`
                            }
                            onClick={() => setDeleteTarget(u)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted center">
                      Tidak ada pengguna pada peran ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          )}
        </div>

        <form className="card side wide" onSubmit={submit}>
          <div className="lbl">{editingId ? 'Ubah Pengguna' : 'Tambah Pengguna Baru'}</div>

          <label htmlFor="usr-name">Nama Lengkap</label>
          <input
            id="usr-name"
            value={form.name}
            onChange={set('name')}
            minLength={3}
            required
          />

          <label htmlFor="usr-email">Email</label>
          <input
            id="usr-email"
            type="email"
            value={form.email}
            onChange={set('email')}
            required
          />

          <div className="grid2">
            <div>
              <label htmlFor="usr-faculty">Fakultas / Unit</label>
              <input
                id="usr-faculty"
                value={form.faculty}
                onChange={set('faculty')}
                placeholder="Informatika"
                required
              />
            </div>
            <div>
              <label htmlFor="usr-role">Peran</label>
              <select
                id="usr-role"
                value={form.role}
                onChange={set('role')}
                disabled={editingId === currentUser.id}
                title={
                  editingId === currentUser.id
                    ? 'Peran akun yang sedang login tidak dapat diubah sendiri'
                    : undefined
                }
              >
                <option value="student">Student</option>
                <option value="lecturer">Lecturer</option>
                <option value="admin">Admin</option>
              </select>
              {editingId === currentUser.id && (
                <p className="hint">Peran akun sendiri terkunci untuk mencegah kehilangan akses admin.</p>
              )}
            </div>
          </div>

          <label htmlFor="usr-password">
            {editingId ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi'}
          </label>
          <input
            id="usr-password"
            type="password"
            value={form.password}
            onChange={set('password')}
            minLength={editingId && !form.password ? undefined : 6}
            required={!editingId}
          />
          <p className="hint">
            {editingId
              ? 'Kosongkan jika tidak ingin mengubah kata sandi. Minimal 6 karakter bila diisi.'
              : 'Minimal 6 karakter. Admin dapat membuat akun student, lecturer, maupun admin.'}
          </p>

          <div className="actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Pengguna'}
            </button>
            <button type="button" className="btn ghost" onClick={reset} disabled={busy}>
              Batal
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengguna?"
        description={
          deleteTarget
            ? `Akun ${deleteTarget.name} (${deleteTarget.email}) dengan peran ${deleteTarget.role} akan dihapus permanen.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  )
}
