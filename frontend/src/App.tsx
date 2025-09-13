import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import InfluencerSignupPage from './pages/InfluencerSignupPage'

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/influencer/signup" element={<InfluencerSignupPage />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
