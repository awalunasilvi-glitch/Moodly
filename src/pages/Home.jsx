
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import './Home.css'

function Home() {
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
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (error) throw error

        const formattedJournals = (data || []).map((journal) => {
          const journalDate = new Date(journal.created_at)

          return {
            ...journal,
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
      } catch (error) {
        console.error('Gagal mengambil jurnal:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchJournals()
  }, [])

  const latestJournal = journals[0]

  return (
    <div className="home-page">
      <section className="home-welcome">
        <div>
          <span className="welcome-label">YOUR PERSONAL SPACE 🌷</span>
          <h1>Hai, selamat datang!</h1>
          <p>
            Setiap perasaan punya cerita.
            Yuk, kenali perasaanmu hari ini.
          </p>
        </div>

        <div className="welcome-decoration">♡</div>
      </section>

      <section className="daily-mood-card">
        <div className="daily-mood-content">
          <span className="section-label">DAILY CHECK-IN</span>
          <h2>Bagaimana perasaanmu hari ini?</h2>
          <p>
            Luangkan sedikit waktu untuk mengenali
            suasana hatimu.
          </p>

          <Link to="/journal" className="home-primary-button">
            Tulis Jurnal Sekarang
            <span>→</span>
          </Link>
        </div>

        <div className="mood-decoration">🌸</div>
      </section>

      <section className="home-statistics">
        <article className="stat-card stat-pink">
          <div className="stat-icon">📖</div>
          <div>
            <span>Total Jurnal</span>
            <h3>{loading ? '...' : journals.length}</h3>
            <p>Cerita yang tersimpan</p>
          </div>
        </article>

        <article className="stat-card stat-lavender">
          <div className="stat-icon">💭</div>
          <div>
            <span>Mood Terakhir</span>
            <h3>
              {loading
                ? '...'
                : latestJournal
                  ? `${latestJournal.emoji} ${latestJournal.mood}`
                  : 'Belum ada'}
            </h3>
            <p>Suasana hati terakhirmu</p>
          </div>
        </article>
      </section>

      <section className="home-latest">
        <div className="home-section-heading">
          <div>
            <span className="section-label">YOUR MEMORIES</span>
            <h2>Aktivitas Terakhir</h2>
          </div>

          <Link to="/history">Lihat Semua →</Link>
        </div>

        {loading ? (
          <div className="home-empty-state">
            <p>Memuat jurnal...</p>
          </div>
        ) : latestJournal ? (
          <article className="latest-journal-card">
            <div className="latest-mood">
              <span>{latestJournal.emoji}</span>
              <div>
                <h3>{latestJournal.mood}</h3>
                <p>
                  {latestJournal.date} • {latestJournal.time}
                </p>
              </div>
            </div>

            <p className="latest-note">
              {latestJournal.note}
            </p>
          </article>
        ) : (
          <div className="home-empty-state">
            <span>📝</span>
            <h3>Belum ada cerita hari ini</h3>
            <p>
              Mulai tulis jurnal pertamamu dan
              simpan setiap cerita berharga.
            </p>
            <Link to="/journal">Mulai Menulis →</Link>
          </div>
        )}
      </section>

      <section className="home-quote">
        <span>💗</span>
        <p>
          Tidak apa-apa jika harimu tidak selalu sempurna.
          Kamu tetap berharga dalam setiap keadaan.
        </p>
      </section>
    </div>
  )
}

export default Home
