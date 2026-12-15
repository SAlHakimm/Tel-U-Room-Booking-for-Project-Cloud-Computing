import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'

export default function MyBookings({ user }) {
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      setRows(await api.listBookings({ user_id: user.id, status: filter }))
    } catch (err) {
      setError(err.message)
    }
  }, [user.id, filter])

  useEffect(() => {
    load()
  }, [load])

  const cancel = async (id) => {
    try {
      await api.cancelBooking(id)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <h1>Peminjaman Saya</h1>
      <p className="lead">Pantau status permohonan, lalu batalkan yang masih berstatus pending</p>
      <Message error={error} />
      <div className="chips">
        {['', 'pending', 'approved', 'rejected', 'cancelled'].map((s) => (
          <button
            key={s || 'all'}
            className={`chip ${filter === s ? 'on' : ''}`}
            onClick={() => setFilter(s)}
          >
            {s || 'Semua'}
          </button>
        ))}
      </div>
      <div className="card flush">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Ruangan</th>
              <th>Jadwal</th>
              <th>Keperluan</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td>#BK-{String(b.id).padStart(3, '0')}</td>
                <td>
                  <b>{b.room_code}</b>
                </td>
                <td>
                  {b.date}
                  <div className="muted">
                    {b.start_time} - {b.end_time}
                  </div>
                </td>
                <td>{b.purpose}</td>
                <td>
                  <StatusTag value={b.status} />
                </td>
                <td>
                  {b.status === 'pending' ? (
                    <button className="btn danger sm" onClick={() => cancel(b.id)}>
                      Batalkan
                    </button>
                  ) : (
                    <span className="muted">-</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="muted center">
                  Belum ada peminjaman.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}
