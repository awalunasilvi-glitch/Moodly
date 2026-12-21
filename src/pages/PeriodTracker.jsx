
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../services/supabase'
import './PeriodTracker.css'

const monthNames = [
  'Januari', 'Februari', 'Maret', 'April',
  'Mei', 'Juni', 'Juli', 'Agustus',
  'September', 'Oktober', 'November', 'Desember',
]

const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function getDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`)
  date.setDate(date.getDate() + days)
  return getDateKey(date)
}

function formatDate(dateString) {
  if (!dateString) return '-'

  return new Date(`${dateString}T12:00:00`).toLocaleDateString(
    'id-ID',
    { day: 'numeric', month: 'long', year: 'numeric' }
  )
}

function getDuration(start, end) {
  if (!end) return null

  const startDate = new Date(`${start}T12:00:00`)
  const endDate = new Date(`${end}T12:00:00`)

  return Math.round(
    (endDate - startDate) / (1000 * 60 * 60 * 24)
  ) + 1
}

function PeriodTracker() {
  const today = getDateKey(new Date())

  const [periods, setPeriods] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [showForm, setShowForm] = useState(false)

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [cycleEstimate, setCycleEstimate] = useState(28)
  const [displayedMonth, setDisplayedMonth] = useState(() => {
    const date = new Date()
    return new Date(date.getFullYear(), date.getMonth(), 1)
  })

  useEffect(() => {
    loadPeriods()
  }, [])

  async function loadPeriods() {
    setLoading(true)

    const { data: userData, error: userError } =
      await supabase.auth.getUser()

    if (userError || !userData?.user) {
      setErrorMessage('Sesi akun tidak ditemukan. Silakan login kembali.')
      setLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('period_logs')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('start_date', { ascending: false })

    if (error) {
      setErrorMessage('Catatan menstruasi gagal dimuat.')
      setLoading(false)
      return
    }

    const records = data || []
    setPeriods(records)
    setShowForm(records.length === 0)
    setLoading(false)
  }

  const sortedPeriods = useMemo(() => {
    return [...periods].sort((a, b) =>
      a.start_date.localeCompare(b.start_date)
    )
  }, [periods])

  const cycleLengths = useMemo(() => {
    const lengths = []

    for (let index = 1; index < sortedPeriods.length; index += 1) {
      const previous = new Date(
        `${sortedPeriods[index - 1].start_date}T12:00:00`
      )
      const current = new Date(
        `${sortedPeriods[index].start_date}T12:00:00`
      )

      const difference = Math.round(
        (current - previous) / (1000 * 60 * 60 * 24)
      )

      if (difference > 0) lengths.push(difference)
    }

    return lengths
  }, [sortedPeriods])

  const averageCycle = useMemo(() => {
    if (cycleLengths.length === 0) return null

    const recentCycles = cycleLengths.slice(-6)
    const total = recentCycles.reduce((sum, value) => sum + value, 0)

    return Math.round(total / recentCycles.length)
  }, [cycleLengths])

  const latestPeriod = sortedPeriods[sortedPeriods.length - 1]

  const prediction = useMemo(() => {
    if (!latestPeriod) return null

    const cycleLength = averageCycle || Number(cycleEstimate)

    if (!cycleLength || cycleLength < 15 || cycleLength > 60) {
      return null
    }

    return {
      date: addDays(latestPeriod.start_date, cycleLength),
      cycleLength,
      isEstimated: !averageCycle,
    }
  }, [latestPeriod, averageCycle, cycleEstimate])

  const actualPeriodDates = useMemo(() => {
    const dates = new Set()

    periods.forEach((period) => {
      const end = period.end_date || period.start_date
      let current = period.start_date

      while (current <= end) {
        dates.add(current)
        current = addDays(current, 1)
      }
    })

    return dates
  }, [periods])

  const calendarDays = useMemo(() => {
    const year = displayedMonth.getFullYear()
    const month = displayedMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days = []

    for (let index = 0; index < firstDay; index += 1) {
      days.push(null)
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      days.push(getDateKey(new Date(year, month, day)))
    }

    return days
  }, [displayedMonth])

  function changeMonth(direction) {
    setDisplayedMonth((current) => (
      new Date(
        current.getFullYear(),
        current.getMonth() + direction,
        1
      )
    ))
  }

  function resetForm() {
    setStartDate('')
    setEndDate('')
    setNotes('')
    setEditingId(null)
    setShowForm(false)
    setErrorMessage('')
  }

  function openNewForm() {
    setStartDate('')
    setEndDate('')
    setNotes('')
    setEditingId(null)
    setMessage('')
    setErrorMessage('')
    setShowForm(true)
  }

  function handleEdit(period) {
    setEditingId(period.id)
    setStartDate(period.start_date)
    setEndDate(period.end_date || '')
    setNotes(period.notes || '')
    setMessage('')
    setErrorMessage('')
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setErrorMessage('')

    if (!startDate) {
      setErrorMessage('Pilih tanggal mulai menstruasi terlebih dahulu.')
      return
    }

    if (endDate && endDate < startDate) {
      setErrorMessage('Tanggal selesai tidak boleh sebelum tanggal mulai.')
      return
    }

    setSaving(true)

    const { data: userData, error: userError } =
      await supabase.auth.getUser()

    if (userError || !userData?.user) {
      setErrorMessage('Sesi akun tidak ditemukan. Silakan login kembali.')
      setSaving(false)
      return
    }

    const payload = {
      user_id: userData.user.id,
      start_date: startDate,
      end_date: endDate || null,
      notes: notes.trim(),
      updated_at: new Date().toISOString(),
    }

    let result

    if (editingId) {
      result = await supabase
        .from('period_logs')
        .update(payload)
        .eq('id', editingId)
        .eq('user_id', userData.user.id)
    } else {
      result = await supabase
        .from('period_logs')
        .insert(payload)
    }

    if (result.error) {
      setErrorMessage(
        result.error.code === '23505'
          ? 'Tanggal mulai tersebut sudah pernah dicatat.'
          : 'Catatan gagal disimpan. Coba lagi, ya.'
      )
      setSaving(false)
      return
    }

    setStartDate('')
    setEndDate('')
    setNotes('')
    setEditingId(null)
    setShowForm(false)
    setMessage(
      editingId
        ? 'Catatan menstruasi berhasil diperbarui. 💗'
        : 'Catatan menstruasi berhasil disimpan. 💗'
    )

    await loadPeriods()
    setSaving(false)
  }

  async function handleDelete(periodId) {
    const confirmed = window.confirm(
      'Yakin ingin menghapus catatan menstruasi ini?'
    )

    if (!confirmed) return

    const { data: userData } = await supabase.auth.getUser()
    if (!userData?.user) return

    const { error } = await supabase
      .from('period_logs')
      .delete()
      .eq('id', periodId)
      .eq('user_id', userData.user.id)

    if (error) {
      setErrorMessage('Catatan gagal dihapus.')
      return
    }

    if (editingId === periodId) resetForm()

    setMessage('Catatan menstruasi berhasil dihapus.')
    await loadPeriods()
  }

  return (
    <div className="period-page">
      <div className="period-heading">
        <div>
          <p className="period-eyebrow">KENALI SIKLUS TUBUHMU</p>
          <h1>Period Tracker 🌷</h1>
          <p>
            Catat siklus menstruasimu dan kenali pola tubuhmu
            dengan lebih baik.
          </p>
        </div>
      </div>

      <div className="period-info-card">
        <span className="period-info-icon">💗</span>
        <div>
          <strong>Setiap siklus punya ceritanya sendiri.</strong>
          <p>
            Catat tanggal menstruasimu secara rutin agar Moodly
            dapat membantu memperkirakan siklus berikutnya.
          </p>
        </div>
      </div>

      <section className="period-form-card">
        {showForm ? (
          <>
            <div className="period-section-heading">
              <div>
                <span className="period-small-label">
                  {editingId ? 'PERBARUI CATATAN' : 'CATATAN BARU'}
                </span>
                <h2>{editingId ? 'Edit Menstruasi' : 'Catat Menstruasi'}</h2>
              </div>
              <span className="period-heading-icon">🩷</span>
            </div>

            <form onSubmit={handleSubmit} className="period-form">
              <div className="period-form-grid">
                <label>
                  Hari pertama menstruasi
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    required
                  />
                </label>

                <label>
                  Hari terakhir menstruasi
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(event) => setEndDate(event.target.value)}
                  />
                  <small>Boleh dikosongkan jika belum selesai.</small>
                </label>
              </div>

              <label>
                Catatan tambahan (opsional)
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Misalnya: kram perut, nyeri pinggang, atau perubahan mood..."
                  rows={3}
                />
              </label>

              {errorMessage && (
                <p className="period-message period-error">{errorMessage}</p>
              )}

              <div className="period-form-actions">
                <button
                  type="button"
                  className="period-cancel-button"
                  onClick={resetForm}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="period-save-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingId
                      ? 'Simpan Perubahan'
                      : 'Simpan Catatan'}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="period-collapsed">
            <div className="period-collapsed-heading">
              <div>
                <span className="period-small-label">CATATAN MENSTRUASI</span>
                <h2>Catatan Tersimpan 💗</h2>
              </div>
              <span className="period-heading-icon">🌸</span>
            </div>

            {latestPeriod ? (
              <div className="period-saved-details">
                <div>
                  <span>Hari pertama</span>
                  <strong>{formatDate(latestPeriod.start_date)}</strong>
                </div>

                <div>
                  <span>Hari terakhir</span>
                  <strong>
                    {latestPeriod.end_date
                      ? formatDate(latestPeriod.end_date)
                      : 'Belum dicatat'}
                  </strong>
                </div>

                {latestPeriod.notes && (
                  <div className="period-saved-note">
                    <span>Catatan</span>
                    <p>{latestPeriod.notes}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="period-collapsed-empty">
                Belum ada catatan menstruasi.
              </p>
            )}

            <div className="period-collapsed-actions">
              {latestPeriod && (
                <button
                  type="button"
                  className="period-edit-button"
                  onClick={() => handleEdit(latestPeriod)}
                >
                  ✏️ Edit Catatan
                </button>
              )}

              <button
                type="button"
                className="period-new-button"
                onClick={openNewForm}
              >
                + Catat Menstruasi Baru
              </button>
            </div>
          </div>
        )}

        {message && (
          <p className="period-message period-success">{message}</p>
        )}
      </section>

      {/* SATU BOX RINGKASAN */}
      <section className="period-summary-card">
        <div className="period-summary-item">
          <span className="period-summary-icon">🩸</span>
          <div>
            <p>Rata-rata siklus</p>
            <strong>
              {averageCycle ? `${averageCycle} hari` : 'Belum tersedia'}
            </strong>
            <small>
              {averageCycle
                ? 'Berdasarkan catatanmu'
                : 'Perlu minimal 2 tanggal mulai'}
            </small>
          </div>
        </div>

        <div className="period-summary-divider" />

        <div className="period-summary-item">
          <span className="period-summary-icon">🌸</span>
          <div>
            <p>Menstruasi terakhir</p>
            <strong>
              {latestPeriod ? formatDate(latestPeriod.start_date) : '-'}
            </strong>
            <small>Hari pertama menstruasi</small>
          </div>
        </div>

        <div className="period-summary-divider" />

        <div className="period-summary-item">
          <span className="period-summary-icon">🗓️</span>
          <div>
            <p>Perkiraan berikutnya</p>
            <strong>
              {prediction ? formatDate(prediction.date) : 'Belum tersedia'}
            </strong>
            <small>
              {prediction
                ? `Estimasi siklus ${prediction.cycleLength} hari`
                : 'Tambahkan catatan menstruasi'}
            </small>
          </div>
        </div>
      </section>

      {prediction?.isEstimated && (
        <section className="period-estimate-card">
          <div>
            <strong>Atur estimasi siklus awal</strong>
            <p>
              Belum cukup riwayat untuk menghitung rata-rata.
              Kamu bisa mengubah perkiraan awal ini sesuai siklus
              yang biasanya kamu alami.
            </p>
          </div>

          <label>
            <input
              type="number"
              min="15"
              max="60"
              value={cycleEstimate}
              onChange={(event) => setCycleEstimate(event.target.value)}
            />
            <span>hari</span>
          </label>
        </section>
      )}

      <section className="period-calendar-card">
        <div className="period-section-heading">
          <div>
            <span className="period-small-label">KALENDER SIKLUS</span>
            <h2>Kalender Menstruasi</h2>
          </div>
          <span className="period-heading-icon">📅</span>
        </div>

        <div className="period-calendar-navigation">
          <button type="button" onClick={() => changeMonth(-1)}>‹</button>
          <strong>
            {monthNames[displayedMonth.getMonth()]}{' '}
            {displayedMonth.getFullYear()}
          </strong>
          <button type="button" onClick={() => changeMonth(1)}>›</button>
        </div>

        <div className="period-calendar-grid">
          {dayNames.map((day) => (
            <div className="period-calendar-weekday" key={day}>{day}</div>
          ))}

          {calendarDays.map((date, index) => {
            if (!date) return <div key={`empty-${index}`} />

            const isActual = actualPeriodDates.has(date)
            const isPredicted = prediction?.date === date
            const isToday = date === today

            return (
              <div
                key={date}
                className={[
                  'period-calendar-day',
                  isActual ? 'actual-period-day' : '',
                  isPredicted && !isActual ? 'predicted-period-day' : '',
                  isToday ? 'today-period-day' : '',
                ].filter(Boolean).join(' ')}
                title={
                  isActual
                    ? 'Tanggal menstruasi tercatat'
                    : isPredicted
                      ? 'Perkiraan menstruasi'
                      : date
                }
              >
                {Number(date.slice(-2))}
              </div>
            )
          })}
        </div>

        <div className="period-calendar-legend">
          <span><i className="legend-actual" /> Menstruasi tercatat</span>
          <span><i className="legend-predicted" /> Perkiraan menstruasi</span>
        </div>
      </section>

      <section className="period-history-card">
        <div className="period-section-heading">
          <div>
            <span className="period-small-label">RIWAYAT SIKLUS</span>
            <h2>Catatan Menstruasi</h2>
          </div>
          <span className="period-heading-icon">📖</span>
        </div>

        {loading ? (
          <p className="period-empty">Memuat catatan menstruasi...</p>
        ) : periods.length === 0 ? (
          <div className="period-empty">
            <span>🌷</span>
            <p>Belum ada catatan menstruasi.</p>
            <small>Yuk, mulai catat siklus pertamamu!</small>
          </div>
        ) : (
          <div className="period-record-list">
            {periods.map((period) => (
              <article className="period-record" key={period.id}>
                <div className="period-record-icon">🩸</div>

                <div className="period-record-details">
                  <strong>{formatDate(period.start_date)}</strong>
                  <span>
                    {period.end_date
                      ? `Sampai ${formatDate(period.end_date)}`
                      : 'Tanggal selesai belum dicatat'}
                  </span>

                  {period.end_date && (
                    <small>
                      Durasi {getDuration(period.start_date, period.end_date)} hari
                    </small>
                  )}

                  {period.notes && <p>{period.notes}</p>}
                </div>

                <div className="period-record-actions">
                  <button type="button" onClick={() => handleEdit(period)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDelete(period.id)}>
                    Hapus
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="period-disclaimer">
        * Prediksi hanya perkiraan berdasarkan catatan siklusmu,
        bukan tanggal yang pasti. Siklus setiap orang bisa berbeda
        dan berubah dari bulan ke bulan.
      </p>
    </div>
  )
}

export default PeriodTracker
