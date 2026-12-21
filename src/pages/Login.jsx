
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import './Login.css'

function Login() {
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleLogin(event) {
    event.preventDefault()
    setErrorMessage('')
    setLoading(true)

    const email = event.currentTarget.email.value.trim().toLowerCase()
    const password = event.currentTarget.password.value

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      navigate('/home', { replace: true })
    } catch (error) {
      console.error('Login error:', error)

      setErrorMessage(
        error.message === 'Invalid login credentials'
          ? 'Email atau password salah. Periksa kembali, ya.'
          : error.message || 'Login gagal. Silakan coba lagi.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-decoration decoration-one">♡</div>
      <div className="login-decoration decoration-two">✿</div>
      <div className="login-decoration decoration-three">♡</div>

      <main className="login-card">
        <div className="login-brand">
          <div className="login-logo">🌷</div>
          <h1>Moodly</h1>
          <p>Kenali perasaanmu, ceritakan harimu.</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <label htmlFor="login-email">Alamat Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="Masukkan email kamu"
            required
          />

          <div className="password-label">
            <label htmlFor="login-password">Password</label>
            <Link to="/forgot-password">Lupa Password?</Link>
          </div>

          <div className="password-input-wrapper">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Masukkan password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword
                  ? 'Sembunyikan password'
                  : 'Tampilkan password'
              }
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>

          {errorMessage && (
            <p role="alert" style={{ color: '#b4234d', fontSize: '13px' }}>
              {errorMessage}
            </p>
          )}

          <button
            className="login-submit-button"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Memproses...' : 'Masuk'}
            <span>→</span>
          </button>
        </form>

        <p className="login-register-text">
          Belum punya akun? <Link to="/register">Daftar sekarang</Link>
        </p>

        <div className="login-footer">
          Made with 💗 by Moodly
        </div>
      </main>
    </div>
  )
}

export default Login
