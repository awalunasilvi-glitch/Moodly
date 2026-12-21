
import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom'

import { supabase } from './services/supabase'
import MainLayout from './layouts/MainLayout'

import Home from './pages/Home'
import Journal from './pages/Journal'
import History from './pages/History'
import Insights from './pages/Insights'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Profile from './pages/Profile'
import PeriodTracker from './pages/PeriodTracker'

function ProtectedRoute() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    let mounted = true
    let authEventReceived = false

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      authEventReceived = true

      if (mounted) {
        setSession(newSession)
      }
    })

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()

      if (mounted && !authEventReceived) {
        setSession(error ? null : data.session)
      }
    }

    checkSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (session === undefined) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#89566c',
          background: '#FFF6E9',
        }}
      >
        Memuat Moodly... 🌷
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/history" element={<History />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/period-tracker" element={<PeriodTracker />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
