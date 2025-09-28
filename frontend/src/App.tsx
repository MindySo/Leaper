import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import InfluencerSignupPage from './pages/auth/influencer/InfluencerSignupPage'
import AdvertiserLoginPage from './pages/auth/advertiser/AdvertiserLoginPage'
import AdvertiserSignupPage from './pages/auth/advertiser/AdvertiserSignupPage'
import AuthCallBack from './pages/auth/AuthCallback'
import Dashboard from './pages/influencer/AllDashboard'
import InstagramDashboard from './pages/influencer/InstagramDashboard'
import YouTubeDashboard from './pages/influencer/YouTubeDashboard'
import BlogDashboard from './pages/influencer/BlogDashboard'
import ChatPage from './pages/influencer/ChatPage'
import AdvertiserChatPage from './pages/advertiser/ChatPage'
import { ProtectedRoute } from './components/common'
import InfluencerSearchPage from './pages/advertiser/InfluencerSearchPage'
import PrivacyPolicyPage from './pages/legal/PrivacyPolicyPage'
import TermsOfServicePage from './pages/legal/TermsOfServicePage'


function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          {/* 공개 라우트 (토큰 없어도 접근 가능) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/influencer/signup" element={<InfluencerSignupPage />} />
          <Route path="/advertiser/login" element={<AdvertiserLoginPage />} />
          <Route path="/advertiser/signup" element={<AdvertiserSignupPage />} />
          <Route path="/auth/callback" element={<AuthCallBack />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          
          {/* 보호된 라우트 (토큰 필요) */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/instagram" element={
            <ProtectedRoute>
              <InstagramDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/youtube" element={
            <ProtectedRoute>
              <YouTubeDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/blog" element={
            <ProtectedRoute>
              <BlogDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/chat" element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          } />
          <Route path='/influencer/search' element={<InfluencerSearchPage/>}/>
          <Route path='/advertiser/chat' element={
            <ProtectedRoute>
              <AdvertiserChatPage />
            </ProtectedRoute>
          }/>
        </Routes>
      </div>
    </Router>
  )
}

export default App
