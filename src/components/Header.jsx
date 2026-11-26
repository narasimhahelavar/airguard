import { useState } from 'react'

const POPULAR_CITIES = ['Delhi', 'Mumbai', 'Kolkata', 'Beijing', 'London', 'Los Angeles', 'Lahore', 'Dhaka', 'Kathmandu']

export default function Header({ theme, setTheme, location, setLocation, aqiData, onProfileClick, onDailyPlanClick }) {
  const [editing, setEditing] = useState(false)
  const [inputVal, setInputVal] = useState(location)

  function handleSubmit(e) {
    e.preventDefault()
    if (inputVal.trim()) {
      setLocation(inputVal.trim())
      setEditing(false)
    }
  }

  const aqiColor = aqiData?.category?.color || '#3b82f6'

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg)',
      backdropFilter: 'blur(12px)',
    }}>
      <div style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '0.875rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
          <span style={{ fontSize: '1.75rem' }} className="float">🌬️</span>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.1 }} className="gradient-text">
              AirGuard
            </h1>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1 }}>
              Winter Smog Assistant
            </p>
          </div>
        </div>

        {/* AQI Badge */}
        {aqiData && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: `${aqiColor}18`,
            border: `1px solid ${aqiColor}40`,
            borderRadius: '999px',
            padding: '0.3rem 0.75rem',
            flexShrink: 0
          }}>
            <span style={{
              width: 10, height: 10,
              borderRadius: '50%',
              background: aqiColor,
              boxShadow: `0 0 6px ${aqiColor}`,
              flexShrink: 0,
              animation: 'pulse-soft 2s ease-in-out infinite'
            }} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: aqiColor }}>
              AQI {aqiData.aqi}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {aqiData.category?.label}
            </span>
          </div>
        )}

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Location picker */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>📍</span>
          {editing ? (
            <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <input
                autoFocus
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                list="cities"
                placeholder="Enter city..."
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--primary)',
                  borderRadius: '8px',
                  color: 'var(--text)',
                  padding: '0.3rem 0.6rem',
                  fontSize: '0.85rem',
                  outline: 'none',
                  width: 140
                }}
              />
              <datalist id="cities">
                {POPULAR_CITIES.map(c => <option key={c} value={c} />)}
              </datalist>
              <button type="submit" style={{
                background: 'var(--primary)',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.3rem 0.6rem',
                cursor: 'pointer',
                fontSize: '0.8rem'
              }}>✓</button>
              <button type="button" onClick={() => setEditing(false)} style={{
                background: 'var(--bg-secondary)',
                color: 'var(--text-muted)',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                padding: '0.3rem 0.6rem',
                cursor: 'pointer',
                fontSize: '0.8rem'
              }}>✗</button>
            </form>
          ) : (
            <button onClick={() => { setInputVal(location); setEditing(true) }} style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              color: 'var(--text)',
              padding: '0.3rem 0.75rem',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              transition: 'all 0.2s'
            }}>
              {location} <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>✏️</span>
            </button>
          )}
        </div>

        {/* Action buttons */}
        <button
          onClick={onDailyPlanClick}
          style={{
            background: 'linear-gradient(135deg, #3b82f6, #14b8a6)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.4rem 0.9rem',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 600,
            flexShrink: 0,
            boxShadow: '0 2px 8px rgba(59,130,246,0.3)',
            transition: 'opacity 0.2s'
          }}
          onMouseOver={e => e.target.style.opacity = '0.9'}
          onMouseOut={e => e.target.style.opacity = '1'}
        >
          🌅 Today's Plan
        </button>

        <button
          onClick={onProfileClick}
          title="Family Profile"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            color: 'var(--text-muted)',
            padding: '0.4rem 0.75rem',
            cursor: 'pointer',
            fontSize: '0.82rem',
            flexShrink: 0,
            transition: 'all 0.2s'
          }}
        >
          👨‍👩‍👧 Profile
        </button>

        <button
          onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            color: 'var(--text-muted)',
            padding: '0.4rem 0.6rem',
            cursor: 'pointer',
            fontSize: '1rem',
            flexShrink: 0,
          }}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>
    </header>
  )
}
