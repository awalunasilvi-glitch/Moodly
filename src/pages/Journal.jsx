
import { useState, useEffect } from 'react'
import { supabase } from '../services/supabase'
import '../App.css'

function Journal() {
  const [selectedMood, setSelectedMood] = useState('')
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [journals, setJournals] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const moods = [
    { emoji: '😊', name: 'Senang' },
    { emoji: '😌', name: 'Tenang' },
    { emoji: '😢', name: 'Sedih' },
    { emoji: '😡', name: 'Marah' },
    { emoji: '😰', name: 'Cemas' },
    { emoji: '😨', name: 'Takut' },
    { emoji: '😪', name: 'Letih' },
  ]

  // Mengambil jurnal milik pengguna yang sedang login
  async function fetchJournals() {
    setLoading(true)

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      alert('Sesi login tidak ditemukan. Silakan login kembali.')
      setLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('journals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Gagal mengambil jurnal:', error)
      alert('Gagal memuat jurnal. Silakan coba lagi.')
    } else {
      setJournals(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchJournals()
  }, [])

  // Format tanggal
  function formatDate(date) {
    return new Date(date).toLocaleDateString('id-ID')
  }

  // Format waktu
  function formatTime(date) {
    return new Date(date).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Menyimpan jurnal baru
  async function handleSaveJournal() {
    if (!selectedMood || !note.trim()) {
      alert('Pilih mood dan tuliskan ceritamu terlebih dahulu!')
      return
    }

    setSaving(true)

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      alert('Silakan login kembali.')
      setSaving(false)
      return
    }

    const mood = moods.find((item) => item.name === selectedMood)

    const { error } = await supabase
      .from('journals')
      .insert({
        user_id: user.id,
        mood: selectedMood,
        emoji: mood.emoji,
        title: '',
        content: note.trim(),
      })

    if (error) {
      console.error('Gagal menyimpan jurnal:', error)
      alert('Jurnal gagal disimpan. Silakan coba lagi.')
      setSaving(false)
      return
    }

    await fetchJournals()

    setSelectedMood('')
    setNote('')
    setSaving(false)

    alert('Jurnal berhasil disimpan! 💗')
  }

  // Mengedit jurnal
  function handleEditJournal(journal) {
    setEditingId(journal.id)
    setSelectedMood(journal.mood)
    setNote(journal.content)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // Memperbarui jurnal
  async function handleUpdateJournal() {
    if (!selectedMood || !note.trim()) {
      alert('Pilih mood dan tuliskan ceritamu terlebih dahulu!')
      return
    }

    setSaving(true)

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      alert('Silakan login kembali.')
      setSaving(false)
      return
    }

    const mood = moods.find((item) => item.name === selectedMood)

    const { error } = await supabase
      .from('journals')
      .update({
        mood: selectedMood,
        emoji: mood.emoji,
        content: note.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', editingId)
      .eq('user_id', user.id)

    if (error) {
      console.error('Gagal memperbarui jurnal:', error)
      alert('Jurnal gagal diperbarui.')
      setSaving(false)
      return
    }

    await fetchJournals()

    setEditingId(null)
    setSelectedMood('')
    setNote('')
    setSaving(false)

    alert('Jurnal berhasil diperbarui! 💗')
  }

  // Membatalkan edit
  function handleCancelEdit() {
    setEditingId(null)
    setSelectedMood('')
    setNote('')
  }

  // Menghapus jurnal
  async function handleDeleteJournal(id) {
    const confirmDelete = window.confirm(
      'Apakah kamu yakin ingin menghapus jurnal ini?'
    )

    if (!confirmDelete) return

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      alert('Silakan login kembali.')
      return
    }

    const { error } = await supabase
      .from('journals')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      console.error('Gagal menghapus jurnal:', error)
      alert('Jurnal gagal dihapus.')
      return
    }

    setJournals((previousJournals) =>
      previousJournals.filter((journal) => journal.id !== id)
    )

    if (editingId === id) {
      handleCancelEdit()
    }

    alert('Jurnal berhasil dihapus!')
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🌷 Moodly</h1>
        <p>Kenali perasaanmu, ceritakan harimu.</p>
      </header>

      <main className="container">
        <section className="welcome">
          <h2>Halo, bagaimana perasaanmu hari ini?</h2>
          <p>Luangkan sedikit waktu untuk mengenali suasana hatimu.</p>
        </section>

        <section className="journal-form">
          <h3>
            {editingId !== null ? 'Edit Jurnal' : 'Apa yang kamu rasakan?'}
          </h3>

          <div className="mood-list">
            {moods.map((mood) => (
              <button
                key={mood.name}
                className={`mood-item ${
                  selectedMood === mood.name ? 'active' : ''
                }`}
                onClick={() => setSelectedMood(mood.name)}
                type="button"
              >
                <span>{mood.emoji}</span>
                <p>{mood.name}</p>
              </button>
            ))}
          </div>

          <label htmlFor="journal-note">Ceritakan harimu</label>

          <textarea
            id="journal-note"
            placeholder="Tuliskan apa yang kamu rasakan hari ini..."
            rows="5"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />

          {editingId !== null ? (
            <div className="form-actions">
              <button
                className="save-button"
                type="button"
                onClick={handleUpdateJournal}
                disabled={saving}
              >
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>

              <button
                className="cancel-button"
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              className="save-button"
              type="button"
              onClick={handleSaveJournal}
              disabled={saving}
            >
              {saving ? 'Menyimpan...' : 'Simpan Jurnal'}
            </button>
          )}
        </section>

        <section className="history">
          <h3>Riwayat Jurnal</h3>

          {loading ? (
            <p className="empty-message">
              Memuat jurnal...
            </p>
          ) : journals.length === 0 ? (
            <p className="empty-message">
              Belum ada jurnal hari ini. Yuk, mulai ceritakan harimu!
            </p>
          ) : (
            <div className="journal-list">
              {journals.map((journal) => (
                <article className="journal-card" key={journal.id}>
                  <div className="journal-card-header">
                    <h4>
                      {journal.emoji} {journal.mood}
                    </h4>

                    <span>
                      {formatDate(journal.created_at)} • {formatTime(journal.created_at)}
                    </span>
                  </div>

                  <p>{journal.content}</p>

                  <div className="card-actions">
                    <button
                      className="edit-button"
                      type="button"
                      onClick={() => handleEditJournal(journal)}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-button"
                      type="button"
                      onClick={() => handleDeleteJournal(journal.id)}
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Made with 💗 by Moodly</p>
      </footer>
    </div>
  )
}

export default Journal
