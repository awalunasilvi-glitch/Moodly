
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../services/supabase'

const defaultProfile = {
  name: '',
  email: '',
  avatar: '',
}

function getSavedProfile() {
  try {
    const saved = localStorage.getItem('moodly-profile')
    return saved ? { ...defaultProfile, ...JSON.parse(saved) } : defaultProfile
  } catch {
    return defaultProfile
  }
}

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profile, setProfile] = useState(getSavedProfile)

  useEffect(() => {
    let mounted = true

    async function loadProfile() {
      const { data: userData } = await supabase.auth.getUser()
      const user = userData?.user

      if (!user) return

      const { data, error } = await supabase
        .from('profiles')
        .select('name, email, avatar')
        .eq('id', user.id)
        .maybeSingle()

      if (!mounted) return

      if (!error && data) {
        const updatedProfile = {
          ...getSavedProfile(),
          ...data,
          email: user.email || data.email || '',
        }

        setProfile(updatedProfile)
        localStorage.setItem(
          'moodly-profile',
          JSON.stringify(updatedProfile)
        )
      } else {
        setProfile((previous) => ({
          ...previous,
          email: user.email || previous.email,
          name:
            user.user_metadata?.full_name ||
            previous.name ||
            '',
        }))
      }
    }

    function updateProfile() {
      setProfile(getSavedProfile())
    }

    loadProfile()

    window.addEventListener('moodly-profile-updated', updateProfile)
    window.addEventListener('storage', updateProfile)

    return () => {
      mounted = false
      window.removeEventListener('moodly-profile-updated', updateProfile)
      window.removeEventListener('storage', updateProfile)
    }
  }, [])

  const menuItems = [
    { path: '/home', icon: '🏠', label: 'Home' },
    { path: '/journal', icon: '📝', label: 'My Journal' },
    { path: '/history', icon: '📚', label: 'Journal History' },
    { path: '/period-tracker', icon: '🌸', label: 'Period Tracker' },
    { path: '/insights', icon: '📊', label: 'Mood Insights' },
  ]

  function closeSidebar() {
    setSidebarOpen(false)
  }

  const profileInitial = profile.name
    ? profile.name.trim().charAt(0).toUpperCase()
    : 'M'

  return (
    <div className="moodly-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-icon">🌷</span>
            <span>Moodly</span>
          </div>

          <button
            className="sidebar-close"
            type="button"
            onClick={closeSidebar}
            aria-label="Tutup menu"
          >
            ×
          </button>
        </div>

        <p className="sidebar-caption">MENU UTAMA</p>

        <nav className="sidebar-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
              onClick={closeSidebar}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p className="sidebar-caption">AKUN</p>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `profile-link ${isActive ? 'active' : ''}`
            }
            onClick={closeSidebar}
          >
            <div className="profile-avatar">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt="Foto profil"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '50%',
                    display: 'block',
                  }}
                />
              ) : (
                profileInitial
              )}
            </div>

            <div className="profile-text">
              <strong>{profile.name || 'My Profile'}</strong>
              <span>{profile.email || 'Pengaturan akun'}</span>
            </div>

            <span className="profile-arrow">›</span>
          </NavLink>

          <div className="sidebar-note">
            <span>💗</span>
            <p>Jangan lupa sayangi dirimu hari ini.</p>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            className="menu-toggle"
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Buka atau tutup menu"
          >
            ☰
          </button>

          <div className="topbar-greeting">
            <span>Hai, selamat datang!</span>
            <span>Semoga harimu menyenangkan 🌷</span>
          </div>

          <div className="topbar-decoration">♡</div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
