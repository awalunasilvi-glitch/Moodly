
import { useState, useEffect } from 'react'
import { supabase } from '../services/supabase'
import './Insights.css'

function Insights() {
  const [journals, setJournals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchJournals() {
      try {
        const { data: { user }, error: userError } =
          await supabase.auth.getUser()

        if (userError) throw userError

        if (!user) {
          setJournals([])
          return
        }

        const { data, error } = await supabase
          .from('journals')
          .select('id, mood, emoji, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (error) throw error

        setJournals(data || [])
      } catch (error) {
        console.error('Gagal mengambil data mood:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchJournals()
  }, [])

  const moods = [
    { emoji: '😊', name: 'Senang', color: '#E9A9BD' },
    { emoji: '😌', name: 'Tenang', color: '#B8BFE8' },
    { emoji: '😢', name: 'Sedih', color: '#A9CFB5' },
    { emoji: '😡', name: 'Marah', color: '#E9B99C' },
    { emoji: '😰', name: 'Cemas', color: '#CDB9DF' },
    { emoji: '😨', name: 'Takut', color: '#A9C8DF' },
    { emoji: '😪', name: 'Letih', color: '#D9C5A5' },
  ]

  const moodCounts = moods.map((mood) => ({
    ...mood,
    count: journals.filter(
      (journal) =>
        journal.mood === mood.name ||
        (mood.name === 'Letih' && journal.mood === 'Lelah')
    ).length,
  }))

  const highestCount = Math.max(
    ...moodCounts.map((mood) => mood.count),
    0
  )

  const mostFrequentMood =
    journals.length > 0
      ? moodCounts.find((mood) => mood.count === highestCount)
      : null

  const chartWidth = 600
  const chartHeight = 280

  const axisLeft = 65
  const chartLeft = 85
  const chartRight = 565
  const chartTop = 30
  const chartBottom = 215

  const axisMax = Math.max(
    4,
    Math.ceil(highestCount / 4) * 4
  )

  const points = moodCounts.map((mood, index) => ({
    ...mood,
    x:
      chartLeft +
      (index * (chartRight - chartLeft)) / (moods.length - 1),
    y:
      chartBottom -
      (mood.count / axisMax) * (chartBottom - chartTop),
  }))

  function createCurvePath(data) {
    if (data.length === 0) return ''

    let path = `M ${data[0].x} ${data[0].y}`

    for (let i = 0; i < data.length - 1; i++) {
      const current = data[i]
      const next = data[i + 1]
      const middleX = (current.x + next.x) / 2

      path += ` C ${middleX} ${current.y}, ${middleX} ${next.y}, ${next.x} ${next.y}`
    }

    return path
  }

  const curvePath = createCurvePath(points)

  const areaPath = points.length
    ? `${curvePath} L ${chartRight} ${chartBottom} L ${chartLeft} ${chartBottom} Z`
    : ''

  const gridValues = [0, 1, 2, 3, 4].map(
    (value) => (axisMax * value) / 4
  )

  return (
    <div className="insights-page">
      <section className="insights-heading">
        <span className="section-label">
          UNDERSTAND YOURSELF ✨
        </span>

        <h1>Mood Insights</h1>

        <p>
          Kenali pola suasana hatimu dan pahami perasaanmu
          melalui setiap cerita yang kamu tulis.
        </p>
      </section>

      <section className="insights-summary">
        <article className="insight-summary-card summary-pink">
          <span className="insight-icon">📖</span>

          <div>
            <p>Total Jurnal</p>
            <h2>{loading ? '...' : journals.length}</h2>
            <span>Cerita yang tersimpan</span>
          </div>
        </article>

        <article className="insight-summary-card summary-lavender">
          <span className="insight-icon">💗</span>

          <div>
            <p>Mood Terbanyak</p>

            <h2>
              {loading
                ? '...'
                : mostFrequentMood
                  ? `${mostFrequentMood.emoji} ${mostFrequentMood.name}`
                  : 'Belum ada'}
            </h2>

            <span>
              {loading
                ? 'Memuat data...'
                : mostFrequentMood
                  ? `${highestCount} kali dirasakan`
                  : 'Mulai tulis jurnalmu'}
            </span>
          </div>
        </article>
      </section>

      <section className="mood-chart-card">
        <div className="insights-section-title">
          <div>
            <span className="section-label">
              YOUR EMOTIONS
            </span>

            <h2>Distribusi Mood</h2>

            <p>
              Rangkuman suasana hati dari seluruh jurnalmu.
            </p>
          </div>

          <span className="chart-decoration">♡</span>
        </div>

        {loading ? (
          <div className="insights-empty">
            <span>🌷</span>
            <h3>Memuat data mood...</h3>
          </div>
        ) : journals.length === 0 ? (
          <div className="insights-empty">
            <span>🌱</span>
            <h3>Belum ada data mood</h3>
            <p>
              Yuk, mulai tulis jurnal agar pola suasana
              hatimu bisa terlihat di sini.
            </p>
          </div>
        ) : (
          <>
            <div className="curve-chart">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                role="img"
                aria-label="Grafik kurva distribusi tujuh mood"
              >
                <defs>
                  <linearGradient
                    id="moodAreaGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#E9A9BD"
                      stopOpacity="0.35"
                    />

                    <stop
                      offset="100%"
                      stopColor="#E9A9BD"
                      stopOpacity="0.02"
                    />
                  </linearGradient>
                </defs>

                {gridValues.map((value, index) => {
                  const y =
                    chartBottom -
                    (value / axisMax) *
                      (chartBottom - chartTop)

                  return (
                    <g key={index}>
                      <line
                        x1={chartLeft}
                        y1={y}
                        x2={chartRight}
                        y2={y}
                        stroke="#F0E8EC"
                        strokeDasharray="5 5"
                      />

                      <text
                        x="45"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="12"
                        fill="#A18E97"
                      >
                        {Math.round(value)}
                      </text>
                    </g>
                  )
                })}

                <path
                  d={areaPath}
                  fill="url(#moodAreaGradient)"
                />

                <line
                  x1={axisLeft}
                  y1={chartTop}
                  x2={axisLeft}
                  y2={chartBottom}
                  stroke="#897982"
                  strokeWidth="2.5"
                />

                <line
                  x1={axisLeft}
                  y1={chartBottom}
                  x2={chartRight}
                  y2={chartBottom}
                  stroke="#897982"
                  strokeWidth="2.5"
                />

                <path
                  d={curvePath}
                  fill="none"
                  stroke="#C77D9A"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {points.map((point) => (
                  <g key={point.name}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="7"
                      fill={point.color}
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    >
                      <title>
                        {point.name}: {point.count} jurnal
                      </title>
                    </circle>

                    <text
                      x={point.x}
                      y={point.y - 17}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="#89566C"
                    >
                      {point.count}
                    </text>

                    <text
                      x={point.x}
                      y="245"
                      textAnchor="middle"
                      fontSize="12"
                      fill="#76636D"
                    >
                      {point.emoji}
                    </text>

                    <text
                      x={point.x}
                      y="263"
                      textAnchor="middle"
                      fontSize="11"
                      fill="#76636D"
                    >
                      {point.name}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <div className="chart-description">
              <span className="chart-line-indicator" />
              <span>Jumlah jurnal berdasarkan mood</span>
            </div>
          </>
        )}
      </section>

      <section className="insights-note">
        <span>🌷</span>

        <p>
          Setiap perasaan itu valid. Grafik ini bukan untuk
          menilai perasaanmu, tetapi membantumu lebih
          mengenali diri sendiri.
        </p>
      </section>
    </div>
  )
}

export default Insights
