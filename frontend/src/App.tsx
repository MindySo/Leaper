import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import InfluencerSignupPage from './pages/InfluencerSignupPage'
import AdvertiserLoginPage from './pages/AdvertiserLoginPage'
import AdvertiserSignupPage from './pages/AdvertiserSignupPage'
import AuthCallBack from './pages/auth/AuthCallback'
import Dashboard from './pages/Dashboard'
import InstagramDashboard from './pages/dashboard/InstagramDashboard'
import YouTubeDashboard from './pages/dashboard/YouTubeDashboard'
import BlogDashboard from './pages/dashboard/BlogDashboard'
import ChatPage from './pages/dashboard/ChatPage'

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/influencer/signup" element={<InfluencerSignupPage />} />
          <Route path="/advertiser/login" element={<AdvertiserLoginPage />} />
          <Route path="/advertiser/signup" element={<AdvertiserSignupPage />} />
          <Route path="/auth/callback" element={<AuthCallBack />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/instagram" element={<InstagramDashboard />} />
          <Route path="/dashboard/youtube" element={<YouTubeDashboard />} />
          <Route path="/dashboard/blog" element={<BlogDashboard />} />
          <Route path="/dashboard/chat" element={<ChatPage />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
