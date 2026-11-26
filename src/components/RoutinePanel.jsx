import { useState } from 'react'

const ROUTINE_TYPES = [
  { id: 'commute',  emoji: '🚗', label: 'Commute',          desc: 'Low-emission ways to get around' },
  { id: 'cooking',  emoji: '🍳', label: 'Cooking',          desc: 'Cleaner kitchen habits & appliances' },
  { id: 'heating',  emoji: '🔥', label: 'Home Heating',     desc: 'Warmer home, less pollution' },
  { id: 'exercise', emoji: '🏃', label: 'Exercise & Outdoors', desc: 'Stay active while staying safe' },
]

function MarkdownRenderer({ content }) {
  if (!content) return null
  const lines = content.split('\n')
  return (
    <div style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--text)' }}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} style={{ height: '0.5rem' }} />
        if (line.startsWith('# ')) return <h2 key={i} style={{ fontSize: '1.1rem', fontWeight: 700, margin: '1rem 0 0.4rem', color: 'var(--text)' }}>{line.slice(2)}</h2>
        if (line.startsWith('## ')) return <h3 key={i} style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0.75rem 0 0.3rem', color: 'var(--primary)' }}>{line.slice(3)}</h3>
        if (line.match(/^\d+\./)) {
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 600, flexShrink: 0 }}>{line.match(/^\d+/)[0]}.</span>
            <span>{line.replace(/^\d+\.\s*/, '').replace(/\*\*([^*]+)\*\*/g, (_, t) => t)}</span>
          </div>
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem', paddingLeft: '0.5rem' }}>
            <span style={{ color: 'var(--teal)', flexShrink: 0 }}>▸</span>
            <span>{line.slice(2)}</span>
          </div>
        }
        // Bold inline
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        return (
          <p key={i} style={{ marginBottom: '0.4rem' }}>
            {parts.map((p, j) =>
              p.startsWith('**') && p.endsWith('**')
                ? <strong key={j} style={{ color: 'var(--primary)' }}>{p.slice(2, -2)}</strong>
                : p
            )}
          </p>
        )
      })}
    </div>
  )
}

export default function RoutinePanel({ aqiData, userProfile }) {
  const [selected, setSelected] = useState('commute')
  const [content, setContent] = useState({})
  const [loading, setLoading] = useState(false)

  async function fetchRoutine(type) {
    setSelected(type)
    if (content[type]) return
    setLoading(true)
    try {
      const res = await fetch('/api/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aqiData, userProfile, routineType: type })
      })
      const data = await res.json()
      setContent(prev => ({ ...prev, [type]: data.suggestions }))
    } catch (err) {
      setContent(prev => ({ ...prev, [type]: '⚠️ Failed to load suggestions. Please try again.' }))
    } finally {
      setLoading(false)
    }
  }

  const rt = ROUTINE_TYPES.find(r => r.id === selected)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '1rem', minHeight: 500 }}>
      {/* Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {ROUTINE_TYPES.map(r => (
          <button
            key={r.id}
            onClick={() => fetchRoutine(r.id)}
            style={{
              background: selected === r.id ? 'var(--primary-glow)' : 'var(--card)',
              border: `1px solid ${selected === r.id ? 'var(--primary)' : 'var(--border)'}`,
              borderRadius: 12,
              padding: '1rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s',
            }}
          >
            <div style={{ fontSize: '1.4rem', marginBottom: '0.3rem' }}>{r.emoji}</div>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: selected === r.id ? 'var(--primary)' : 'var(--text)', marginBottom: '0.2rem' }}>
              {r.label}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{r.desc}</div>
          </button>
        ))}

        {/* AQI context card */}
        {aqiData && (
          <div style={{
            marginTop: 'auto',
            background: 'var(--card)',
            border: `1px solid ${aqiData.category?.color}40`,
            borderRadius: 12,
            padding: '0.875rem',
          }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Today's Context
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                width: 10, height: 10,
                borderRadius: '50%',
                background: aqiData.category?.color,
                boxShadow: `0 0 5px ${aqiData.category?.color}`,
                flexShrink: 0
              }} />
              <span style={{ fontSize: '0.82rem', color: 'var(--text)', fontWeight: 600 }}>
                AQI {aqiData.aqi}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: aqiData.category?.color, marginTop: '0.2rem' }}>
              {aqiData.category?.label}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
              Suggestions tailored to current conditions
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: '1.5rem',
        overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <span style={{ fontSize: '1.75rem' }}>{rt?.emoji}</span>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{rt?.label} Guide</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Personalized for {aqiData?.location} • AQI {aqiData?.aqi}
            </p>
          </div>
          <button
            onClick={() => { setContent(prev => ({ ...prev, [selected]: undefined })); fetchRoutine(selected) }}
            style={{
              marginLeft: 'auto',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              color: 'var(--text-muted)',
              padding: '0.3rem 0.7rem',
              cursor: 'pointer',
              fontSize: '0.78rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}
          >
            🔄 Refresh
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[...Array(6)].map((_, i) => (
              <div key={i} style={{
                height: i % 3 === 0 ? 20 : 14,
                borderRadius: 6,
                width: `${[100, 85, 92, 78, 95, 70][i]}%`,
                background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.5s infinite',
              }} />
            ))}
            <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⚙️</span>
              Generating personalized suggestions with AI...
            </div>
          </div>
        ) : content[selected] ? (
          <MarkdownRenderer content={content[selected]} />
        ) : (
          <div style={{ textAlign: 'center', paddingTop: '3rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{rt?.emoji}</div>
            <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
              Get AI-powered {rt?.label.toLowerCase()} suggestions tailored to current air quality
            </p>
            <button
              onClick={() => fetchRoutine(selected)}
              style={{
                background: 'var(--primary)',
                color: '#fff',
                border: 'none',
                borderRadius: 10,
                padding: '0.6rem 1.5rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                boxShadow: '0 2px 10px rgba(59,130,246,0.3)'
              }}
            >
              Generate Suggestions ✨
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
