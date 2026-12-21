
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import './ResetPassword.css'

function ResetPassword() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [validSession, setValidSession] = useState(false)
  const [checking, setChecking] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    async function checkRecoverySession() {
      const { data } = await supabase.auth.getSession()

      if (mounted) {
        setValidSession(Boolean(data.session))
        setChecking(false)
      }
    }

    checkRecoverySession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      if (event === 'PASSWORD_RECOVERY' && session) {
        setValidSession(true)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (password.length < 8) {
      setError('Password minimal harus 8 karakter.')
      return
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sama.')
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.updateUser({
      password,
    })

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setMessage('Password berhasil diperbarui! Silakan login kembali 💗')

    await supabase.auth.signOut()

    setTimeout(() => {
      navigate('/login')
    }, 2000)
  }

  if (checking) {
    return <div className="reset-loading">Memuat Moodly... 🌷</div>
  }

  return (
    <div className="reset-page">
      <div className="reset-decoration reset-decoration-one">♡</div>
      <div className="reset-decoration reset-decoration-two">✿</div>
      <div className="reset-decoration reset-decoration-three">♡</div>

      <main className="reset-card">
        <div className="reset-brand">
          <div className="reset-logo">🌷</div>
          <h1>Moodly</h1>
          <p>Kenali perasaanmu, ceritakan harimu.</p>
        </div>

        <div className="reset-icon">🔐</div>

        <div className="reset-heading">
          <h2>Buat Password Baru</h2>
          <p>Masukkan password baru untuk mengamankan akun Moodly kamu.</p>
        </div>

        {!validSession ? (
          <div className="reset-message reset-error">
            Sesi pemulihan tidak ditemukan atau tautan sudah kedaluwarsa.
            Silakan minta tautan pemulihan baru.
            <Link to="/forgot-password">Kembali ke Lupa Password</Link>
          </div>
        ) : (
          <form className="reset-form" onSubmit={handleSubmit}>
            <label htmlFor="new-password">Password Baru</label>
            <div className="reset-input-wrapper">
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>

            <label htmlFor="confirm-new-password">
              Konfirmasi Password
            </label>
            <input
              id="confirm-new-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Masukkan ulang password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            {error && <p className="reset-error">{error}</p>}
            {message && <p className="reset-success">{message}</p>}

            <button
              type="submit"
              className="reset-submit-button"
              disabled={loading}
            >
              {loading ? 'Menyimpan...' : 'Simpan Password Baru'}
              <span>→</span>
            </button>
          </form>
        )}

        <Link to="/login" className="reset-back-link">
          ← Kembali ke halaman Login
        </Link>

        <div className="reset-footer">
          Made with 💗 by Moodly
        </div>
      </main>
    </div>
  )
}

export default ResetPassword
