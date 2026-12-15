import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'

export default function SearchRooms() {
  const [filters, setFilters] = useState({ building: '', min_capacity: '', facility: '' })
  const [rooms, setRooms] = useState([])
  const [error, setError] = useState('')

  const load = async (f = filters) => {
    setError('')
    try {
      setRooms(await api.listRooms(f))
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load({})
  }, [])

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })

  return (
    <main className="page">
      <h1>Cari Ruangan Tersedia</h1>
      <p className="lead">Saring ruangan sesuai gedung, kapasitas, dan fasilitas yang dibutuhkan</p>
      <Message error={error} />
      <div className="row">
        <aside className="card side">
          <div className="lbl">Filter</div>
          <label>Gedung</label>
          <input value={filters.building} onChange={set('building')} placeholder="mis. TULT" />
          <label>Kapasitas Minimum</label>
          <input
            type="number"
            min="1"
            value={filters.min_capacity}
            onChange={set('min_capacity')}
            placeholder="mis. 30"
          />
          <label>Fasilitas</label>
          <select value={filters.facility} onChange={set('facility')}>
            <option value="">Semua fasilitas</option>
            <option value="projector">Projector</option>
            <option value="ac">AC</option>
            <option value="whiteboard">Whiteboard</option>
            <option value="sound system">Sound System</option>
            <option value="pc">PC</option>
          </select>
          <button className="btn block" onClick={() => load()}>
            Terapkan Filter
          </button>
          <button
            className="btn ghost block"
            onClick={() => {
              const empty = { building: '', min_capacity: '', facility: '' }
              setFilters(empty)
              load(empty)
            }}
          >
            Reset
          </button>
        </aside>

        <section className="grow">
          <h2>{rooms.length} ruangan ditemukan</h2>
          <div className="rooms">
            {rooms.map((r) => (
              <article className="card room" key={r.id}>
                <div className="room-head">
                  <div>
                    <div className="code">{r.code}</div>
                    <div className="muted">{r.building}</div>
                  </div>
                  <StatusTag value={r.status} />
                </div>
                <div className="muted">
                  Kapasitas <b>{r.capacity} orang</b>
                </div>
                <div className="chips">
                  {r.facilities.map((f) => (
                    <span className="chip" key={f}>
                      {f}
                    </span>
                  ))}
                </div>
                {r.status === 'available' ? (
                  <Link className="btn block" to={`/rooms/${r.id}/book`}>
                    Ajukan Peminjaman
                  </Link>
                ) : (
                  <button className="btn ghost block" disabled>
                    Sedang Perawatan
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
