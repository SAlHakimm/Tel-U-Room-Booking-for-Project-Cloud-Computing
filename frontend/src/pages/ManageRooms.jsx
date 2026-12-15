import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'

const EMPTY = { code: '', building: '', capacity: 30, facilities: '', status: 'available' }

export default function ManageRooms() {
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      setRooms(await api.listRooms())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const reset = () => {
    setForm(EMPTY)
    setEditingId(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    const payload = {
      ...form,
      capacity: Number(form.capacity),
      facilities: form.facilities
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean),
    }
    setBusy(true)
    try {
      if (editingId) {
        await api.updateRoom(editingId, payload)
        setInfo(`Ruangan ${payload.code} diperbarui.`)
      } else {
        await api.createRoom(payload)
        setInfo(`Ruangan ${payload.code} ditambahkan.`)
      }
      reset()
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const edit = (room) => {
    setError('')
    setInfo('')
    setEditingId(room.id)
    setForm({ ...room, facilities: room.facilities.join(', ') })
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setError('')
    setInfo('')
    setDeleting(true)
    try {
      await api.deleteRoom(deleteTarget.id)
      if (editingId === deleteTarget.id) reset()
      setInfo(`Ruangan ${deleteTarget.code} berhasil dihapus.`)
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
          <h1>Kelola Ruangan</h1>
          <p className="lead">CRUD katalog ruangan beserta gedung, kapasitas, dan fasilitasnya</p>
        </div>
      </div>

      <Message error={error} info={info} />

      <div className="row">
        <div className="grow card flush">
          {loading ? (
            <div className="loading-state" role="status" aria-live="polite">
              Memuat daftar ruangan...
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Gedung</th>
                    <th>Kapasitas</th>
                    <th>Fasilitas</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">
                        <b>{r.code}</b>
                      </td>
                      <td>{r.building}</td>
                      <td className="mono">{r.capacity}</td>
                      <td>{r.facilities.join(', ') || '—'}</td>
                      <td>
                        <StatusTag value={r.status} />
                      </td>
                      <td className="nowrap">
                        <div className="row-actions">
                          <button type="button" className="btn ghost sm" onClick={() => edit(r)}>
                            Ubah
                          </button>
                          <button
                            type="button"
                            className="btn danger sm"
                            onClick={() => setDeleteTarget(r)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {rooms.length === 0 && (
                    <tr>
                      <td colSpan={6} className="muted center">
                        Belum ada data ruangan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form className="card side wide" onSubmit={submit}>
          <div className="lbl">{editingId ? 'Ubah Ruangan' : 'Tambah Ruangan'}</div>
          <label htmlFor="room-code">Kode Ruangan</label>
          <input id="room-code" value={form.code} onChange={set('code')} required />
          <label htmlFor="room-building">Gedung</label>
          <input id="room-building" value={form.building} onChange={set('building')} required />
          <label htmlFor="room-cap">Kapasitas</label>
          <input
            id="room-cap"
            type="number"
            min="1"
            value={form.capacity}
            onChange={set('capacity')}
            required
          />
          <label htmlFor="room-fac">Fasilitas (pisahkan dengan koma)</label>
          <input
            id="room-fac"
            value={form.facilities}
            onChange={set('facilities')}
            placeholder="projector, ac"
          />
          <label htmlFor="room-status">Status</label>
          <select id="room-status" value={form.status} onChange={set('status')}>
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <div className="actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
            <button type="button" className="btn ghost" onClick={reset} disabled={busy}>
              Batal
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Ruangan?"
        description={
          deleteTarget
            ? `Ruangan ${deleteTarget.code} (${deleteTarget.building}) akan dihapus permanen dari daftar ruangan.`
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
