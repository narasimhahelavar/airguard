import { useState, useEffect } from 'react'
import Header from './components/Header.jsx'
import AQIDashboard from './components/AQIDashboard.jsx'
import ChatAssistant from './components/ChatAssistant.jsx'
import RoutinePanel from './components/RoutinePanel.jsx'
import IndoorHacksPanel from './components/IndoorHacksPanel.jsx'
import ImpactCalculator from './components/ImpactCalculator.jsx'
import ProfileSetup from './components/ProfileSetup.jsx'
import DailyPlanModal from './components/DailyPlanModal.jsx'

const DEFAULT_PROFILE = {
  familySize: 4,
  hasChildren: true,
  hasElderly: false,
  hasRespiratoryConditions: false,
  commuteType: 'car',
  heatingType: 'gas',
  lifestyle: 'urban'
}

export default function App() {
  const [theme, setTheme] = useState('dark')
  const [location, setLocation] = useState('Delhi')
  const [aqiData, setAqiData] = useState(null)
  const [userProfile, setUserProfile] = useState(DEFAULT_PROFILE)
  const [activeTab, setActiveTab] = useState('chat')
  const [showProfile, setShowProfile] = useState(false)
  const [showDailyPlan, setShowDailyPlan] = useState(false)
  const [isLoadingAQI, setIsLoadingAQI] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    fetchAQI(location)
  }, [location])

  async function fetchAQI(loc) {
    setIsLoadingAQI(true)
    try {
      const res = await fetch(`/api/aqi/${encodeURIComponent(loc)}`)
      const data = await res.json()
      setAqiData(data)
    } catch (err) {
      console.error('Failed to fetch AQI:', err)
    } finally {
      setIsLoadingAQI(false)
    }
  }

  const tabs = [
    { id: 'chat',    label: '💬 AI Assistant',      title: 'Chat with AirGuard' },
    { id: 'routine', label: '📅 Daily Routines',    title: 'Low-Emission Routines' },
    { id: 'indoor',  label: '🏠 Indoor Air Hacks',  title: 'Indoor Air Quality' },
    { id: 'impact',  label: '📊 Impact Calculator', title: 'Measure Your Impact' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Header
        theme={theme}
        setTheme={setTheme}
        location={location}
        setLocation={setLocation}
        aqiData={aqiData}
        onProfileClick={() => setShowProfile(true)}
        onDailyPlanClick={() => setShowDailyPlan(true)}
      />

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem 2rem' }}>
        {/* AQI Dashboard */}
        <AQIDashboard aqiData={aqiData} isLoading={isLoadingAQI} />

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          margin: '1.5rem 0 1rem',
          background: 'var(--bg-secondary)',
          padding: '0.375rem',
          borderRadius: '14px',
          border: '1px solid var(--border)',
          overflowX: 'auto'
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                minWidth: 'max-content',
                padding: '0.6rem 1.2rem',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: activeTab === tab.id ? '600' : '400',
                transition: 'all 0.2s ease',
                background: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                color: activeTab === tab.id ? '#fff' : 'var(--text-muted)',
                boxShadow: activeTab === tab.id ? '0 2px 8px rgba(59,130,246,0.35)' : 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="fade-in" key={activeTab}>
          {activeTab === 'chat' && (
            <ChatAssistant aqiData={aqiData} userProfile={userProfile} />
          )}
          {activeTab === 'routine' && (
            <RoutinePanel aqiData={aqiData} userProfile={userProfile} />
          )}
          {activeTab === 'indoor' && (
            <IndoorHacksPanel aqiData={aqiData} />
          )}
          {activeTab === 'impact' && (
            <ImpactCalculator />
          )}
        </div>
      </main>

      {/* Modals */}
      {showProfile && (
        <ProfileSetup
          profile={userProfile}
          onSave={(p) => { setUserProfile(p); setShowProfile(false) }}
          onClose={() => setShowProfile(false)}
        />
      )}
      {showDailyPlan && aqiData && (
        <DailyPlanModal
          aqiData={aqiData}
          userProfile={userProfile}
          onClose={() => setShowDailyPlan(false)}
        />
      )}
    </div>
  )
}
