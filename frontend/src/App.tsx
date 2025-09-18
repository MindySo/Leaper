import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import InfluencerSignupPage from './pages/InfluencerSignupPage'
import AdvertiserLoginPage from './pages/AdvertiserLoginPage'
import AdvertiserSignupPage from './pages/AdvertiserSignupPage'
import AuthCallBack from './pages/auth/AuthCallback'
import Dashboard from './pages/Dashboard'
import InfluencerSearchPage from './styles/pages/InfluencerSearchPage'

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/influencer/signup" element={<InfluencerSignupPage />} />
          <Route path="/advertiser/login" element={<AdvertiserLoginPage />} />
          <Route path="/advertiser/signup" element={<AdvertiserSignupPage />} />
          <Route path="/auth/callback" element={<AuthCallBack />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path='/influencer/search' element={<InfluencerSearchPage/>}/>
        </Routes>
      </div>
    </Router>
  )
}

export default App
