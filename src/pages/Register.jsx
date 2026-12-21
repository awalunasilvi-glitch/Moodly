
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import './Register.css'

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.26 5.64c4.24-3.92 7.52-9.72 7.52-17.29Z" />
      <path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.12.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.98-6.19Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.79l-7.26-5.64c-2.01 1.35-4.58 2.16-8.65 2.16-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  )
}

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor">
      <path d="M17.05 12.54c-.02-2.17 1.77-3.22 1.85-3.27-1.01-1.48-2.58-1.68-3.13-1.7-1.33-.14-2.62.8-3.3.8-.69 0-1.73-.78-2.85-.76-1.47.02-2.82.86-3.58 2.18-1.53 2.65-.39 6.56 1.1 8.7.73 1.04 1.6 2.21 2.74 2.17 1.1-.04 1.51-.7 2.84-.7 1.32 0 1.7.7 2.85.68 1.18-.02 1.93-1.06 1.2-2.11.84-1.21 1.18-2.39 1.2-2.45-.03-.01-2.35-.9-2.37-3.54ZM14.9 6.15c.6-.73 1.01-1.74.9-2.75-.87.04-1.93.58-2.55 1.3-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.57-1.22Z" />
    </svg>
  )
}

function GmailLogo() {
  return (
    <svg viewBox="0 0 48 36" width="24" height="20">
      <path fill="#4285F4" d="M5 4h7v28H5z" />
      <path fill="#34A853" d="M36 4h7v28h-7z" />
      <path fill="#EA4335" d="M5 4l19 15L43 4v8L24 27 5 12z" />
      <path fill="#C5221F" d="M5 4l7 5v7l-7-5z" />
      <path fill="#FBBC04" d="M36 9l7-5v7l-7 5z" />
    </svg>
  )
}

function Register() {
  const navigate = useNavigate()
  const emailInputRef = useRef(null)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function handleRegister(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const form = event.currentTarget
    const name = form.name.value.trim()
    const email = form.email.value.trim().toLowerCase()
    const password = form.password.value
    const confirmPassword = form.confirmPassword.value

    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak sama.')
      return
    }

    if (password.length < 8) {
      setErrorMessage('Password minimal 8 karakter.')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      })

      if (error) throw error

      if (!data.user) {
        throw new Error('Akun belum berhasil dibuat. Silakan coba lagi.')
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: data.user.id,
            name,
            email,
          },
          { onConflict: 'id' }
        )

      if (profileError) {
        console.error('Gagal menyimpan profil:', profileError)
      }

      if (data.session) {
        setSuccessMessage('Akun berhasil dibuat! Mengarahkan ke Moodly...')

        localStorage.setItem(
          'moodly-profile',
          JSON.stringify({
            name,
            email,
            phone: '',
            birthplace: '',
            birthdate: '',
            status: '',
            address: '',
            avatar: '',
          })
        )

        setTimeout(() => navigate('/home', { replace: true }), 700)
      } else {
        setSuccessMessage(
          'Akun berhasil dibuat. Silakan cek email untuk konfirmasi, lalu masuk ke Moodly.'
        )
        form.reset()
      }
    } catch (error) {
      console.error('Register error:', error)
      setErrorMessage(
        error.message || 'Pendaftaran gagal. Silakan coba lagi.'
      )
    } finally {
      setLoading(false)
    }
  }

  function showProviderMessage(provider) {
    setErrorMessage(
      `Pendaftaran dengan ${provider} belum diaktifkan. Gunakan alamat email dan password terlebih dahulu.`
    )
    setSuccessMessage('')
  }

  return (
    <div className="register-page">
      <div className="register-decoration register-decoration-one">♡</div>
      <div className="register-decoration register-decoration-two">✿</div>
      <div className="register-decoration register-decoration-three">♡</div>

      <main className="register-card">
        <div className="register-brand">
          <div className="register-logo">🌷</div>
          <h1>Moodly</h1>
          <p>Kenali perasaanmu, ceritakan harimu.</p>
        </div>

        <div className="register-heading">
          <h2>Buat Akun</h2>
          <p>Mulai perjalanan mengenal dirimu bersama Moodly.</p>
        </div>

        <form className="register-form" onSubmit={handleRegister}>
          <label htmlFor="register-name">Nama Lengkap</label>
          <input
            id="register-name"
            name="name"
            type="text"
            placeholder="Masukkan nama lengkap"
            required
          />

          <label htmlFor="register-email">Alamat Email</label>
          <input
            ref={emailInputRef}
            id="register-email"
            name="email"
            type="email"
            placeholder="Masukkan email kamu"
            required
          />

          <label htmlFor="register-password">Password</label>
          <div className="register-password-wrapper">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Buat password (minimal 8 karakter)"
              minLength="8"
              required
            />
            <button
              type="button"
              className="register-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>

          <label htmlFor="register-confirm-password">
            Konfirmasi Password
          </label>
          <div className="register-password-wrapper">
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Ulangi password"
              minLength="8"
              required
            />
            <button
              type="button"
              className="register-password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showConfirmPassword ? '🙈' : '👁️'}
            </button>
          </div>

          {errorMessage && (
            <p role="alert" style={{ color: '#b4234d', fontSize: '13px' }}>
              {errorMessage}
            </p>
          )}

          {successMessage && (
            <p role="status" style={{ color: '#287a52', fontSize: '13px' }}>
              {successMessage}
            </p>
          )}

          <div className="register-divider">
            <span></span>
            <p>atau daftar dengan</p>
            <span></span>
          </div>

          <div className="register-options">
            <button
              className="register-provider-button"
              type="button"
              onClick={() => showProviderMessage('Google')}
            >
              <GoogleLogo />
              <span>Lanjutkan dengan Google</span>
            </button>

            <button
              className="register-provider-button"
              type="button"
              onClick={() => showProviderMessage('Apple')}
            >
              <AppleLogo />
              <span>Lanjutkan dengan Apple</span>
            </button>

            <button
              className="register-provider-button"
              type="button"
              onClick={() => emailInputRef.current?.focus()}
            >
              <GmailLogo />
              <span>Lanjutkan dengan Email</span>
            </button>
          </div>

          <button
            className="register-submit-button"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Memproses...' : 'Daftar'}
            <span>→</span>
          </button>
        </form>

        <p className="register-login-text">
          Sudah punya akun? <Link to="/login">Masuk sekarang</Link>
        </p>

        <div className="register-footer">
          Made with 💗 by Moodly
        </div>
      </main>
    </div>
  )
}

export default Register
