import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [queue, setQueue] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [s, q] = await Promise.all([api.summary(), api.listBookings({ status: 'pending' })])
      setStats(s)
      setQueue(q)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const decide = async (id, status) => {
    try {
      await api.decide(id, status)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <h1>Dashboard Admin</h1>
      <p className="lead">Ringkasan dihitung dari koleksi users, rooms, dan bookings</p>
      <Message error={error} />
      <div className="stats">
        <div className="card stat">
          <div className="k">Permohonan Pending</div>
          <div className="v">{stats?.pending_requests ?? '-'}</div>
        </div>
        <div className="card stat green">
          <div className="k">Disetujui Hari Ini</div>
          <div className="v">{stats?.approved_today ?? '-'}</div>
        </div>
        <div className="card stat blue">
          <div className="k">Ruangan Maintenance</div>
          <div className="v">{stats?.rooms_maintenance ?? '-'}</div>
          <div className="muted">dari {stats?.total_rooms ?? '-'} ruangan</div>
        </div>
      </div>

      <h2>Antrean Permohonan</h2>
      <div className="card flush">
        <table>
          <thead>
            <tr>
              <th>Pemohon</th>
              <th>Ruangan</th>
              <th>Jadwal</th>
              <th>Keperluan</th>
              <th>Keputusan</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((b) => (
              <tr key={b.id}>
                <td>
                  <b>{b.user_name}</b>
                </td>
                <td>{b.room_code}</td>
                <td>
                  {b.date}
                  <div className="muted">
                    {b.start_time} - {b.end_time}
                  </div>
                </td>
                <td>{b.purpose}</td>
                <td className="nowrap">
                  <button className="btn success sm" onClick={() => decide(b.id, 'approved')}>
                    Setujui
                  </button>{' '}
                  <button className="btn danger sm" onClick={() => decide(b.id, 'rejected')}>
                    Tolak
                  </button>
                </td>
              </tr>
            ))}
            {queue.length === 0 && (
              <tr>
                <td colSpan={5} className="muted center">
                  Tidak ada permohonan menunggu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}
