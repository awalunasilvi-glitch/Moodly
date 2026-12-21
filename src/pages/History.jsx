
import { useState, useEffect } from 'react'
import { supabase } from '../services/supabase'
import './History.css'

function getDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function addOneDay(dateString) {
  const date = new Date(`${dateString}T12:00:00`)
  date.setDate(date.getDate() + 1)
  return getDateKey(date)
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`)
  date.setDate(date.getDate() + days)
  return getDateKey(date)
}

function formatDate(dateString) {
  if (!dateString) return 'Belum dicatat'

  return new Date(`${dateString}T12:00:00`).toLocaleDateString(
    'id-ID',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  )
}

function History() {
  const [journals, setJournals] = useState([])
  const [periods, setPeriods] = useState([])
  const [menstrualDates, setMenstrualDates] = useState(new Set())

  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState('')

  const [displayedMonth, setDisplayedMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })

  useEffect(() => {
    async function fetchHistoryData() {
      try {
        const { data: { user }, error: userError } =
          await supabase.auth.getUser()

        if (userError) throw userError

        if (!user) {
          setJournals([])
          setPeriods([])
          setMenstrualDates(new Set())
          return
        }

        // Mengambil data jurnal
        const { data: journalData, error: journalError } =
          await supabase
            .from('journals')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        if (journalError) throw journalError

        const formattedJournals = (journalData || []).map((journal) => {
          const journalDate = new Date(journal.created_at)

          return {
            ...journal,
            dateKey: getDateKey(journalDate),
            date: journalDate.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }),
            time: journalDate.toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            note: journal.content,
          }
        })

        setJournals(formattedJournals)

        // Mengambil data menstruasi
        const { data: periodData, error: periodError } =
          await supabase
            .from('period_logs')
            .select('id, start_date, end_date, notes')
            .eq('user_id', user.id)
            .order('start_date', { ascending: false })

        if (periodError) throw periodError

        const records = periodData || []
        setPeriods(records)

        // Menandai semua tanggal menstruasi
        const dates = new Set()

        records.forEach((period) => {
          const endDate = period.end_date || period.start_date
          let currentDate = period.start_date

          while (currentDate <= endDate) {
            dates.add(currentDate)
            currentDate = addOneDay(currentDate)
          }
        })

        setMenstrualDates(dates)
      } catch (error) {
        console.error('Gagal mengambil data riwayat:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchHistoryData()
  }, [])

  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ]

  const weekDays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

  const year = displayedMonth.getFullYear()
  const month = displayedMonth.getMonth()

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const calendarDays = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const journalDates = new Set(
    journals.map((journal) => journal.dateKey)
  )

  // Menghitung prediksi menstruasi
  const sortedPeriods = [...periods].sort(
    (a, b) => a.start_date.localeCompare(b.start_date)
  )

  const cycleIntervals = []

  for (let i = 1; i < sortedPeriods.length; i++) {
    const previousDate = new Date(
      `${sortedPeriods[i - 1].start_date}T12:00:00`
    )

    const currentDate = new Date(
      `${sortedPeriods[i].start_date}T12:00:00`
    )

    const difference = Math.round(
      (currentDate - previousDate) / (1000 * 60 * 60 * 24)
    )

    if (difference >= 15 && difference <= 60) {
      cycleIntervals.push(difference)
    }
  }

  const recentIntervals = cycleIntervals.slice(-6)

  const averageCycle = recentIntervals.length > 0
    ? Math.round(
        recentIntervals.reduce((total, days) => total + days, 0) /
        recentIntervals.length
      )
    : null

  const cycleLength = averageCycle || 28

  const latestPeriod = sortedPeriods.length > 0
    ? sortedPeriods[sortedPeriods.length - 1]
    : null

  const predictedDate = latestPeriod
    ? addDays(latestPeriod.start_date, cycleLength)
    : ''

  // Mencari periode menstruasi pada tanggal yang dipilih
  const selectedPeriod = selectedDate
    ? periods.find((period) => {
        const endDate = period.end_date || period.start_date

        return (
          selectedDate >= period.start_date &&
          selectedDate <= endDate
        )
      })
    : null

  const isPredictedDate = selectedDate === predictedDate

  function changeMonth(direction) {
    setDisplayedMonth(
      new Date(year, month + direction, 1)
    )
  }

  function selectCalendarDate(day) {
    const date = new Date(year, month, day)
    const dateKey = getDateKey(date)

    setSelectedDate((current) =>
      current === dateKey ? '' : dateKey
    )
  }

  function resetFilters() {
    setSelectedDate('')
    setDisplayedMonth(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    )
  }

  const filteredJournals = selectedDate
    ? journals.filter((journal) => journal.dateKey === selectedDate)
    : journals

  const selectedDateLabel = selectedDate
    ? formatDate(selectedDate)
    : ''

  const cardColors = [
    'history-pink',
    'history-lavender',
    'history-green',
    'history-cream',
  ]

  return (
    <div className="history-page">
      <div className="history-heading">
        <div>
          <span className="history-label">YOUR MEMORIES</span>
          <h1>📚 Journal History</h1>
          <p>Semua cerita dan kenangan yang pernah kamu tulis.</p>
        </div>

        <div className="history-total">
          <span>📖</span>
          <div>
            <strong>
              {loading ? '...' : filteredJournals.length}
            </strong>
            <small>Jurnal ditemukan</small>
          </div>
        </div>
      </div>

      {!loading && (journals.length > 0 || menstrualDates.size > 0) && (
        <section className="history-calendar">
          <div className="history-calendar-heading">
            <div>
              <h3>🔎 Cari Riwayat Journal</h3>
              <p>Pilih tanggal untuk melihat jurnal dan menstruasimu.</p>
            </div>
          </div>

          <div className="calendar-box">
            <div className="calendar-navigation">
              <button
                type="button"
                className="calendar-nav-button"
                onClick={() => changeMonth(-1)}
                aria-label="Bulan sebelumnya"
              >
                ‹
              </button>

              <h4>
                {monthNames[month]} {year}
              </h4>

              <button
                type="button"
                className="calendar-nav-button"
                onClick={() => changeMonth(1)}
                aria-label="Bulan berikutnya"
              >
                ›
              </button>
            </div>

            <div className="calendar-grid">
              {weekDays.map((day) => (
                <div className="calendar-weekday" key={day}>
                  {day}
                </div>
              ))}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return (
                    <div
                      className="calendar-empty-day"
                      key={`empty-${index}`}
                    />
                  )
                }

                const dateKey = getDateKey(
                  new Date(year, month, day)
                )

                const hasJournal = journalDates.has(dateKey)
                const hasMenstruation = menstrualDates.has(dateKey)
                const hasPrediction = dateKey === predictedDate
                const isSelected = selectedDate === dateKey

                return (
                  <button
                    type="button"
                    key={dateKey}
                    className={[
                      'calendar-day',
                      hasJournal ? 'has-journal' : '',
                      hasMenstruation ? 'has-menstruation' : '',
                      hasPrediction ? 'has-prediction' : '',
                      isSelected ? 'is-selected' : '',
                    ].filter(Boolean).join(' ')}
                    onClick={() => selectCalendarDate(day)}
                    aria-label={`${day} ${monthNames[month]} ${year}`}
                    aria-pressed={isSelected}
                  >
                    {day}
                    {(hasJournal || hasMenstruation || hasPrediction) && (
                      <span className="calendar-day-dot" />
                    )}
                  </button>
                )
              })}
            </div>

            <div className="calendar-legend">
              <div>
                <span className="legend-color legend-menstruation" />
                <small>Menstruasi</small>
              </div>

              <div>
                <span className="legend-color legend-journal" />
                <small>Ada jurnal</small>
              </div>

              <div>
                <span className="legend-color legend-prediction" />
                <small>Prediksi menstruasi</small>
              </div>
            </div>
          </div>

          {selectedDate && (
            <div className="history-selected-details">
              <div className="history-selected-heading">
                <div>
                  <span className="history-selected-label">
                    TANGGAL DIPILIH
                  </span>
                  <h3>{selectedDateLabel}</h3>
                </div>
                <span className="history-selected-icon">🌷</span>
              </div>

              {selectedPeriod ? (
                <div className="history-period-detail">
                  <div className="history-period-status">
                    <span>🩸</span>
                    <strong>Sedang menstruasi</strong>
                  </div>

                  <div className="history-period-information">
                    <div>
                      <small>Hari pertama</small>
                      <strong>
                        {formatDate(selectedPeriod.start_date)}
                      </strong>
                    </div>

                    <div>
                      <small>Hari terakhir</small>
                      <strong>
                        {formatDate(selectedPeriod.end_date)}
                      </strong>
                    </div>
                  </div>

                  {selectedPeriod.notes && (
                    <div className="history-period-note">
                      <small>Catatan menstruasi</small>
                      <p>{selectedPeriod.notes}</p>
                    </div>
                  )}
                </div>
              ) : isPredictedDate ? (
                <div className="history-prediction-detail">
                  <div className="history-prediction-status">
                    <span>🌷</span>
                    <strong>Perkiraan menstruasi berikutnya</strong>
                  </div>

                  <p>
                    Berdasarkan perhitungan siklus sekitar {cycleLength} hari.
                  </p>

                  <small>
                    {averageCycle
                      ? 'Prediksi dihitung dari rata-rata riwayat siklusmu.'
                      : 'Prediksi masih menggunakan perkiraan awal 28 hari.'}
                  </small>
                </div>
              ) : (
                <p className="history-no-period">
                  Tidak ada catatan menstruasi pada tanggal ini.
                </p>
              )}

              <div className="history-selected-journal">
                <span>📖</span>
                <p>
                  {journals.some(
                    (journal) => journal.dateKey === selectedDate
                  )
                    ? `${journals.filter(
                        (journal) => journal.dateKey === selectedDate
                      ).length} jurnal ditemukan pada tanggal ini.`
                    : 'Belum ada jurnal pada tanggal ini.'}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            className="history-reset-button"
            onClick={resetFilters}
          >
            Reset Filter
          </button>
        </section>
      )}

      {loading ? (
        <div className="history-empty">
          <span>🌷</span>
          <h3>Memuat riwayat jurnal...</h3>
        </div>
      ) : journals.length === 0 ? (
        <div className="history-empty">
          <span>📝</span>
          <h3>Belum ada jurnal</h3>
          <p>
            Ceritakan harimu dan jurnalmu akan muncul
            di halaman ini.
          </p>
        </div>
      ) : filteredJournals.length === 0 ? (
        <div className="history-empty">
          <span>🔎</span>
          <h3>Jurnal tidak ditemukan</h3>
          <p>
            Belum ada jurnal pada tanggal yang kamu pilih.
          </p>
          <button
            type="button"
            className="history-reset-button"
            onClick={resetFilters}
          >
            Tampilkan Semua Jurnal
          </button>
        </div>
      ) : (
        <div className="history-grid">
          {filteredJournals.map((journal, index) => (
            <article
              className={`history-card ${cardColors[index % cardColors.length]}`}
              key={journal.id}
            >
              <div className="history-card-top">
                <div className="history-mood">
                  <span className="history-emoji">{journal.emoji}</span>

                  <div>
                    <h3>{journal.mood}</h3>
                    <span className="history-date">{journal.date}</span>
                  </div>
                </div>

                <span className="history-time">{journal.time}</span>
              </div>

              <div className="history-divider" />

              <p className="history-note">{journal.note}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default History
