import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import InfluencerSignupPage from './pages/InfluencerSignupPage'
import AdvertiserLoginPage from './components/advertiserauth/advertiserLogin'
import AdvertiserSignupPage from './pages/AdvertiserSignupPage'


function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/influencer/signup" element={<InfluencerSignupPage />} />
          <Route path="/advertiser/login" element={<AdvertiserLoginPage />} />
          <Route path="/advertiser/signup" element={<AdvertiserSignupPage />} />

        </Routes>
      </div>
    </Router>
  )
}

export default App
