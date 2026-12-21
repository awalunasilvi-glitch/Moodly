
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import './Profile.css'

const defaultProfile = {
  name: '',
  email: '',
  phone: '',
  birthplace: '',
  birthdate: '',
  status: '',
  address: '',
  avatar: '',
}

function getSavedProfile() {
  try {
    const savedProfile = localStorage.getItem('moodly-profile')

    return savedProfile
      ? { ...defaultProfile, ...JSON.parse(savedProfile) }
      : { ...defaultProfile }
  } catch {
    return { ...defaultProfile }
  }
}

function calculateAge(birthdate) {
  if (!birthdate) return '-'

  const today = new Date()
  const birth = new Date(`${birthdate}T00:00:00`)

  if (Number.isNaN(birth.getTime()) || birth > today) return '-'

  let age = today.getFullYear() - birth.getFullYear()
  const monthDifference = today.getMonth() - birth.getMonth()

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birth.getDate())
  ) {
    age--
  }

  return age
}

function formatDate(dateString) {
  if (!dateString) return 'Belum diisi'

  return new Date(`${dateString}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function Profile() {
  const navigate = useNavigate()
  const cameraInputRef = useRef(null)
  const galleryInputRef = useRef(null)

  const [profile, setProfile] = useState(getSavedProfile)
  const [formData, setFormData] = useState(getSavedProfile)
  const [isEditing, setIsEditing] = useState(false)
  const [showPhotoMenu, setShowPhotoMenu] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let mounted = true

    async function loadProfile() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser()

        if (userError) throw userError

        const user = userData.user

        if (!user) {
          navigate('/login', { replace: true })
          return
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (error) throw error

        const saved = getSavedProfile()

        const loadedProfile = {
          ...defaultProfile,
          ...saved,
          ...(data || {}),
          email: user.email || data?.email || '',
          birthdate: data?.birthdate || saved.birthdate || '',
        }

        if (!data) {
          const { error: insertError } = await supabase
            .from('profiles')
            .upsert(
              {
                id: user.id,
                name:
                  user.user_metadata?.full_name ||
                  saved.name ||
                  '',
                email: user.email || '',
              },
              { onConflict: 'id' }
            )

          if (insertError) throw insertError
        }

        if (mounted) {
          setProfile(loadedProfile)
          setFormData(loadedProfile)
        }
      } catch (error) {
        console.error('Gagal memuat profil:', error)

        if (mounted) {
          alert('Profil gagal dimuat dari database. Silakan coba lagi.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      mounted = false
    }
  }, [navigate])

  useEffect(() => {
    try {
      localStorage.setItem('moodly-profile', JSON.stringify(profile))
      window.dispatchEvent(new Event('moodly-profile-updated'))
    } catch {
      alert('Penyimpanan lokal penuh. Coba gunakan foto dengan ukuran lebih kecil.')
    }
  }, [profile])

  async function saveProfileToDatabase(updatedProfile) {
    const { data: userData, error: userError } =
      await supabase.auth.getUser()

    if (userError) throw userError

    const user = userData.user

    if (!user) {
      throw new Error('Sesi login tidak ditemukan. Silakan masuk kembali.')
    }

    const { error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          name: updatedProfile.name || '',
          email: user.email || updatedProfile.email || '',
          phone: updatedProfile.phone || '',
          birthplace: updatedProfile.birthplace || '',
          birthdate: updatedProfile.birthdate || null,
          status: updatedProfile.status || '',
          address: updatedProfile.address || '',
          avatar: updatedProfile.avatar || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )

    if (error) throw error
  }

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSave(event) {
    event.preventDefault()

    if (
      formData.birthdate &&
      new Date(`${formData.birthdate}T00:00:00`) > new Date()
    ) {
      alert('Tanggal lahir tidak boleh melebihi hari ini.')
      return
    }

    setSaving(true)

    const updatedProfile = {
      ...formData,
      email: profile.email,
      avatar: profile.avatar,
    }

    try {
      await saveProfileToDatabase(updatedProfile)

      setProfile(updatedProfile)
      setFormData(updatedProfile)
      setIsEditing(false)

      alert('Profil berhasil disimpan! 💗')
    } catch (error) {
      console.error('Gagal menyimpan profil:', error)
      alert(error.message || 'Profil gagal disimpan. Silakan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setFormData(profile)
    setIsEditing(false)
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Pilih file gambar seperti JPG, PNG, atau WEBP.')
      event.target.value = ''
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran foto maksimal 2 MB, ya.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = async () => {
      const updatedProfile = {
        ...profile,
        avatar: reader.result,
      }

      setProfile(updatedProfile)
      setShowPhotoMenu(false)

      try {
        await saveProfileToDatabase(updatedProfile)
      } catch (error) {
        console.error('Gagal menyimpan foto:', error)
        alert('Foto tersimpan di perangkat ini, tetapi gagal disimpan ke database.')
      }
    }

    reader.onerror = () => {
      alert('Foto gagal dibuka. Silakan coba lagi.')
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  async function handleRemovePhoto() {
    const confirmed = window.confirm('Hapus foto profil saat ini?')

    if (!confirmed) return

    const updatedProfile = {
      ...profile,
      avatar: '',
    }

    setProfile(updatedProfile)
    setShowPhotoMenu(false)

    try {
      await saveProfileToDatabase(updatedProfile)
    } catch (error) {
      console.error('Gagal menghapus foto:', error)
      alert('Foto gagal diperbarui di database.')
    }
  }

  async function handleLogout() {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin keluar dari Moodly?'
    )

    if (!confirmed) return

    const { error } = await supabase.auth.signOut()

    if (error) {
      alert('Gagal keluar dari akun. Silakan coba lagi.')
      console.error('Logout error:', error)
      return
    }

    localStorage.removeItem('moodly-profile')
    navigate('/login', { replace: true })
  }

  const initials = profile.name
    ? profile.name.trim().charAt(0).toUpperCase()
    : 'M'

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#89566c' }}>
        Memuat profil... 🌷
      </div>
    )
  }

  return (
    <div className="profile-page">
      <div className="profile-page-heading">
        <div>
          <span className="profile-eyebrow">AKUN SAYA</span>
          <h1>My Profile <span>🌷</span></h1>
          <p>Kenali dan kelola informasi pribadimu.</p>
        </div>

        {!isEditing && (
          <button
            type="button"
            className="profile-edit-button"
            onClick={() => {
              setFormData(profile)
              setIsEditing(true)
            }}
          >
            ✎ Edit Profile
          </button>
        )}
      </div>

      <section className="profile-hero-card">
        <div className="profile-photo-wrapper">
          <button
            type="button"
            className="profile-avatar-button"
            onClick={() => setShowPhotoMenu((previous) => !previous)}
            aria-label="Ubah foto profil"
          >
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Foto profil"
                className="profile-avatar-image"
              />
            ) : (
              <span className="profile-avatar-initial">{initials}</span>
            )}

            <span className="profile-camera-icon">📷</span>
          </button>

          {showPhotoMenu && (
            <div className="profile-photo-menu">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
              >
                <span>📸</span>
                <span>
                  <strong>Ambil Foto</strong>
                  <small>Buka kamera perangkat</small>
                </span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
              >
                <span>🖼️</span>
                <span>
                  <strong>Galeri / Folder</strong>
                  <small>Pilih gambar dari perangkat</small>
                </span>
              </button>

              {profile.avatar && (
                <button
                  type="button"
                  className="profile-remove-photo"
                  onClick={handleRemovePhoto}
                >
                  <span>🗑️</span>
                  <span>
                    <strong>Hapus Foto</strong>
                    <small>Kembali ke inisial nama</small>
                  </span>
                </button>
              )}
            </div>
          )}

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="user"
            className="profile-hidden-input"
            onChange={handlePhotoChange}
          />

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            className="profile-hidden-input"
            onChange={handlePhotoChange}
          />
        </div>

        <div className="profile-hero-info">
          <span className="profile-welcome">Halo, selamat datang!</span>
          <h2>{profile.name || 'Pengguna Moodly'}</h2>
          <p>{profile.email || 'Tambahkan alamat email kamu'}</p>
          <span className="profile-photo-hint">
            Klik foto untuk mengubahnya
          </span>
        </div>

        <div className="profile-hero-flower">🌸</div>
      </section>

      <section className="profile-content-card">
        <div className="profile-section-heading">
          <div>
            <span className="profile-section-icon">♡</span>
            <div>
              <h3>Informasi Pribadi</h3>
              <p>Informasi dasar tentang dirimu.</p>
            </div>
          </div>

          {isEditing && (
            <span className="profile-edit-label">Mode Edit</span>
          )}
        </div>

        {isEditing ? (
          <form className="profile-form" onSubmit={handleSave}>
            <div className="profile-form-grid">
              <div className="profile-field">
                <label htmlFor="profile-name">Nama Lengkap</label>
                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  placeholder="Masukkan nama lengkap"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-email">Alamat Email</label>
                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  value={profile.email}
                  readOnly
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-phone">Nomor Telepon</label>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  placeholder="Masukkan nomor telepon"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-birthplace">Tempat Lahir</label>
                <input
                  id="profile-birthplace"
                  name="birthplace"
                  type="text"
                  placeholder="Contoh: Magelang"
                  value={formData.birthplace}
                  onChange={handleChange}
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-birthdate">Tanggal Lahir</label>
                <input
                  id="profile-birthdate"
                  name="birthdate"
                  type="date"
                  max={new Date().toLocaleDateString('en-CA')}
                  value={formData.birthdate || ''}
                  onChange={handleChange}
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-status">Status</label>
                <select
                  id="profile-status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="">Pilih status</option>
                  <option value="Pelajar">Pelajar</option>
                  <option value="Mahasiswa">Mahasiswa</option>
                  <option value="Bekerja">Bekerja</option>
                  <option value="Wirausaha">Wirausaha</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="profile-field profile-field-full">
                <label htmlFor="profile-address">Alamat</label>
                <textarea
                  id="profile-address"
                  name="address"
                  rows="3"
                  placeholder="Masukkan alamat kamu"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="profile-form-actions">
              <button
                type="button"
                className="profile-cancel-button"
                onClick={handleCancel}
                disabled={saving}
              >
                Batal
              </button>

              <button
                type="submit"
                className="profile-save-button"
                disabled={saving}
              >
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-information-grid">
            <div className="profile-information-item">
              <span className="profile-information-icon">👤</span>
              <div>
                <span>Nama Lengkap</span>
                <strong>{profile.name || 'Belum diisi'}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <span className="profile-information-icon">✉️</span>
              <div>
                <span>Alamat Email</span>
                <strong>{profile.email || 'Belum diisi'}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <span className="profile-information-icon">📱</span>
              <div>
                <span>Nomor Telepon</span>
                <strong>{profile.phone || 'Belum diisi'}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <span className="profile-information-icon">📍</span>
              <div>
                <span>Tempat Lahir</span>
                <strong>{profile.birthplace || 'Belum diisi'}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <span className="profile-information-icon">🎂</span>
              <div>
                <span>Tanggal Lahir</span>
                <strong>{formatDate(profile.birthdate)}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <span className="profile-information-icon">🎈</span>
              <div>
                <span>Umur</span>
                <strong>
                  {profile.birthdate
                    ? `${calculateAge(profile.birthdate)} tahun`
                    : 'Belum diisi'}
                </strong>
              </div>
            </div>

            <div className="profile-information-item">
              <span className="profile-information-icon">🌱</span>
              <div>
                <span>Status</span>
                <strong>{profile.status || 'Belum diisi'}</strong>
              </div>
            </div>

            <div className="profile-information-item profile-information-full">
              <span className="profile-information-icon">🏡</span>
              <div>
                <span>Alamat</span>
                <strong>{profile.address || 'Belum diisi'}</strong>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="profile-note-card">
        <span>💗</span>
        <div>
          <h3>Ruang kecil untuk dirimu sendiri</h3>
          <p>
            Informasi profil membantumu mengelola akun Moodly.
            Jaga selalu privasi dan keamanan akunmu.
          </p>
        </div>
      </section>

      <section className="profile-account-card">
        <div>
          <h3>Pengaturan Akun</h3>
          <p>Keluar dari akun Moodly di perangkat ini.</p>
        </div>

        <button
          type="button"
          className="profile-logout-button"
          onClick={handleLogout}
        >
          ↪ Keluar
        </button>
      </section>
    </div>
  )
}

export default Profile
