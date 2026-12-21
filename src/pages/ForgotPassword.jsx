
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import './ForgotPassword.css'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    setLoading(true)
    setMessage('')
    setError('')

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      )

      if (error) {
        throw error
      }

      setMessage(
        'Jika email terdaftar, tautan pemulihan password akan dikirim ke inbox kamu. Silakan periksa email 💗'
      )
    } catch (err) {
      setError(err.message || 'Gagal mengirim tautan pemulihan.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="forgot-page">
      <div className="forgot-decoration forgot-decoration-one">♡</div>
      <div className="forgot-decoration forgot-decoration-two">✿</div>
      <div className="forgot-decoration forgot-decoration-three">♡</div>

      <main className="forgot-card">
        <div className="forgot-brand">
          <div className="forgot-logo">🌷</div>
          <h1>Moodly</h1>
          <p>Kenali perasaanmu, ceritakan harimu.</p>
        </div>

        <div className="forgot-icon">💌</div>

        <div className="forgot-heading">
          <h2>Lupa Password?</h2>
          <p>
            Jangan khawatir! Masukkan alamat email yang
            terdaftar untuk memulihkan akunmu.
          </p>
        </div>

        <form className="forgot-form" onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">Alamat Email</label>

          <input
            id="forgot-email"
            type="email"
            placeholder="Masukkan email kamu"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={loading}
          />

          <button
            type="submit"
            className="forgot-submit-button"
            disabled={loading}
          >
            {loading ? 'Mengirim...' : 'Kirim Tautan Pemulihan'}
            <span>→</span>
          </button>
        </form>

        {message && (
          <p role="status" style={{ color: '#39845b', marginTop: '15px' }}>
            {message}
          </p>
        )}

        {error && (
          <p role="alert" style={{ color: '#c0394b', marginTop: '15px' }}>
            {error}
          </p>
        )}

        <Link to="/login" className="forgot-back-link">
          ← Kembali ke halaman Login
        </Link>

        <div className="forgot-footer">
          Made with 💗 by Moodly
        </div>
      </main>
    </div>
  )
}

export default ForgotPassword
