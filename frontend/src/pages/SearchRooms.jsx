import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import { IconBuilding, IconCalendar, IconSearch, IconUsers } from '../components/Icons.jsx'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'
import { getLocalToday } from '../utils/date.js'

const EMPTY_FILTERS = {
  q: '',
  building: '',
  min_capacity: '',
  facility: '',
  status: '',
  date: '',
  start_time: '',
  end_time: '',
}

export default function SearchRooms() {
  const today = getLocalToday()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedSchedule, setAppliedSchedule] = useState(null)
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async (nextFilters = filters) => {
    const hasAnySchedule = Boolean(nextFilters.date || nextFilters.start_time || nextFilters.end_time)
    const hasAllSchedule = Boolean(nextFilters.date && nextFilters.start_time && nextFilters.end_time)

    if (hasAnySchedule && !hasAllSchedule) {
      setError('Lengkapi Tanggal, Jam Mulai, dan Jam Selesai untuk mengecek ketersediaan jadwal.')
      return
    }
    if (hasAllSchedule && nextFilters.start_time >= nextFilters.end_time) {
      setError('Jam selesai harus lebih besar daripada jam mulai.')
      return
    }

    setError('')
    setLoading(true)
    try {
      const data = await api.listRooms(nextFilters)
      setRooms(data)
      setAppliedSchedule(
        hasAllSchedule
          ? {
              date: nextFilters.date,
              start_time: nextFilters.start_time,
              end_time: nextFilters.end_time,
            }
          : null
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(EMPTY_FILTERS)
  }, [])

  const set = (k) => (e) => setFilters((prev) => ({ ...prev, [k]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    load(filters)
  }

  const handleReset = () => {
    setFilters(EMPTY_FILTERS)
    setAppliedSchedule(null)
    load(EMPTY_FILTERS)
  }

  const buildBookUrl = (roomId) => {
    const sched =
      appliedSchedule ||
      (filters.date && filters.start_time && filters.end_time && filters.start_time < filters.end_time
        ? { date: filters.date, start_time: filters.start_time, end_time: filters.end_time }
        : null)

    if (!sched) return `/rooms/${roomId}/book`
    const qs = new URLSearchParams(sched).toString()
    return `/rooms/${roomId}/book?${qs}`
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Cari Ruangan Tersedia</h1>
          <p className="lead">
            Saring ruangan berdasarkan kata kunci, status, fasilitas, maupun jadwal bebas bentrok
          </p>
        </div>
        {appliedSchedule && (
          <span className="tag info mono">
            Jadwal: {appliedSchedule.date} ({appliedSchedule.start_time}–{appliedSchedule.end_time})
          </span>
        )}
      </div>

      <Message error={error} />

      <div className="row">
        <aside className="card side">
          <form onSubmit={handleSubmit}>
            <div className="lbl">Filter Ruangan</div>

            <label htmlFor="filter-q">Cari Kode / Gedung</label>
            <div className="input-icon-wrap">
              <span className="input-icon">
                <IconSearch size={15} />
              </span>
              <input
                id="filter-q"
                value={filters.q}
                onChange={set('q')}
                placeholder="mis. TULT-0901 atau GKU"
              />
            </div>

            <label htmlFor="filter-status">Status Ruangan</label>
            <select id="filter-status" value={filters.status} onChange={set('status')}>
              <option value="">Semua Status</option>
              <option value="available">Available</option>
            </select>

            <label htmlFor="filter-building">Gedung</label>
            <input
              id="filter-building"
              value={filters.building}
              onChange={set('building')}
              placeholder="mis. TULT"
            />

            <div className="grid2">
              <div>
                <label htmlFor="filter-cap">Min. Kapasitas</label>
                <input
                  id="filter-cap"
                  type="number"
                  min="1"
                  value={filters.min_capacity}
                  onChange={set('min_capacity')}
                  placeholder="30"
                />
              </div>
              <div>
                <label htmlFor="filter-fac">Fasilitas</label>
                <select id="filter-fac" value={filters.facility} onChange={set('facility')}>
                  <option value="">Semua</option>
                  <option value="projector">Projector</option>
                  <option value="ac">AC</option>
                  <option value="whiteboard">Whiteboard</option>
                  <option value="sound system">Sound System</option>
                  <option value="pc">PC</option>
                </select>
              </div>
            </div>

            <hr className="section-sep" />
            <div className="lbl">Cek Ketersediaan Jadwal (Opsional)</div>

            <label htmlFor="filter-date">Tanggal</label>
            <input
              id="filter-date"
              type="date"
              min={today}
              value={filters.date}
              onChange={set('date')}
            />

            <div className="grid2">
              <div>
                <label htmlFor="filter-start">Jam Mulai</label>
                <input
                  id="filter-start"
                  type="time"
                  value={filters.start_time}
                  onChange={set('start_time')}
                />
              </div>
              <div>
                <label htmlFor="filter-end">Jam Selesai</label>
                <input
                  id="filter-end"
                  type="time"
                  value={filters.end_time}
                  onChange={set('end_time')}
                />
              </div>
            </div>

            <button type="submit" className="btn block" disabled={loading}>
              {loading ? 'Memuat...' : 'Terapkan Filter'}
            </button>
            <button type="button" className="btn ghost block" onClick={handleReset} disabled={loading}>
              Reset
            </button>
          </form>
        </aside>

        <section className="grow">
          <div className="results-bar">
            <h2>{rooms.length} ruangan ditemukan</h2>
            {appliedSchedule && (
              <span className="muted">Menampilkan ruangan tanpa bentrok approved pada jadwal dipilih</span>
            )}
          </div>

          {loading ? (
            <div className="card loading-state" role="status" aria-live="polite">
              Memuat ruangan...
            </div>
          ) : rooms.length === 0 ? (
            <div className="card center">
              <p className="muted">Tidak ada ruangan yang sesuai dengan kriteria pencarian Anda.</p>
            </div>
          ) : (
            <div className="rooms">
              {rooms.map((r) => (
                <article className="card room" key={r.id}>
                  <div className="room-head">
                    <div>
                      <div className="code">{r.code}</div>
                      <div className="meta-line">
                        <IconBuilding size={14} />
                        <span>{r.building}</span>
                      </div>
                    </div>
                    <StatusTag value={r.status} />
                  </div>

                  <div className="meta-line">
                    <IconUsers size={14} />
                    <span>
                      Kapasitas <b className="mono">{r.capacity}</b> orang
                    </span>
                  </div>

                  <div className="facility-list">
                    {r.facilities.map((f) => (
                      <span className="facility-badge" key={f}>
                        {f}
                      </span>
                    ))}
                  </div>

                  {r.status === 'available' ? (
                    <Link className="btn block" to={buildBookUrl(r.id)}>
                      <IconCalendar size={15} />
                      <span>Ajukan Peminjaman</span>
                    </Link>
                  ) : (
                    <button type="button" className="btn ghost block" disabled>
                      Sedang Perawatan
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
