import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'

const EMPTY = { code: '', building: '', capacity: 30, facilities: '', status: 'available' }

export default function ManageRooms() {
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const load = async () => {
    try {
      setRooms(await api.listRooms())
    } catch (err) {
      setError(err.message)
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
    try {
      if (editingId) {
        await api.updateRoom(editingId, payload)
        setInfo(`Ruangan ${payload.code} diperbarui.`)
      } else {
        await api.createRoom(payload)
        setInfo(`Ruangan ${payload.code} ditambahkan.`)
      }
      reset()
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const edit = (room) => {
    setEditingId(room.id)
    setForm({ ...room, facilities: room.facilities.join(', ') })
  }

  const remove = async (id) => {
    setError('')
    try {
      await api.deleteRoom(id)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <h1>Kelola Ruangan</h1>
      <p className="lead">CRUD katalog ruangan beserta gedung, kapasitas, dan fasilitasnya</p>
      <Message error={error} info={info} />
      <div className="row">
        <div className="grow card flush">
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
                  <td>
                    <b>{r.code}</b>
                  </td>
                  <td>{r.building}</td>
                  <td>{r.capacity}</td>
                  <td>{r.facilities.join(', ')}</td>
                  <td>
                    <StatusTag value={r.status} />
                  </td>
                  <td className="nowrap">
                    <button className="btn ghost sm" onClick={() => edit(r)}>
                      Ubah
                    </button>{' '}
                    <button className="btn danger sm" onClick={() => remove(r.id)}>
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="card side wide" onSubmit={submit}>
          <div className="lbl">{editingId ? 'Ubah Ruangan' : 'Tambah Ruangan'}</div>
          <label>Kode Ruangan</label>
          <input value={form.code} onChange={set('code')} required />
          <label>Gedung</label>
          <input value={form.building} onChange={set('building')} required />
          <label>Kapasitas</label>
          <input type="number" min="1" value={form.capacity} onChange={set('capacity')} required />
          <label>Fasilitas (pisahkan dengan koma)</label>
          <input value={form.facilities} onChange={set('facilities')} placeholder="projector, ac" />
          <label>Status</label>
          <select value={form.status} onChange={set('status')}>
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <div className="actions">
            <button className="btn">Simpan</button>
            <button type="button" className="btn ghost" onClick={reset}>
              Batal
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
