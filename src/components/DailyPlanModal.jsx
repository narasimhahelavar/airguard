import { useState, useEffect } from 'react'

function MarkdownRenderer({ content }) {
  if (!content) return null
  return (
    <div style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--text)' }}>
      {content.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} style={{ height: '0.4rem' }} />
        if (line.startsWith('## ') || line.startsWith('# ')) return (
          <h3 key={i} style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary)', margin: '1rem 0 0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {line.replace(/^#+\s/, '')}
          </h3>
        )
        if (line.match(/^\d+\./)) {
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', background: 'var(--bg)', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>{line.match(/^\d+/)[0]}.</span>
            <span>{line.replace(/^\d+\.\s*/, '').replace(/\*\*/g, '')}</span>
          </div>
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem', paddingLeft: '0.75rem' }}>
            <span style={{ color: 'var(--teal)', flexShrink: 0 }}>▸</span>
            <span>{line.slice(2).replace(/\*\*/g, '')}</span>
          </div>
        }
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return <p key={i} style={{ marginBottom: '0.4rem' }}>{parts.map((p, j) => p.startsWith('**') && p.endsWith('**') ? <strong key={j} style={{ color: 'var(--primary)' }}>{p.slice(2,-2)}</strong> : p)}</p>
      })}
    </div>
  )
}

export default function DailyPlanModal({ aqiData, userProfile, onClose }) {
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchPlan() {
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ aqiData, userProfile })
        })
        const data = await res.json()
        setPlan(data.plan)
      } catch (err) {
        setPlan('⚠️ Failed to generate today\'s plan. Please ensure your API key is configured and try again.')
      } finally {
        setLoading(false)
      }
    }
    fetchPlan()
  }, [])

  const color = aqiData?.category?.color || '#3b82f6'

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.65)',
      backdropFilter: 'blur(4px)',
      zIndex: 200,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem'
    }} onClick={onClose}>
      <div
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: '2rem',
          width: '100%',
          maxWidth: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
        onClick={e => e.stopPropagation()}
        className="fade-in"
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            background: `${color}20`,
            border: `2px solid ${color}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.75rem',
            flexShrink: 0,
          }}>🌅</div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Today's Air Quality Plan</h2>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                📍 {aqiData?.location}
              </span>
              <span style={{
                fontSize: '0.78rem',
                color,
                background: `${color}18`,
                padding: '0.1rem 0.5rem',
                borderRadius: 999,
                border: `1px solid ${color}40`
              }}>
                AQI {aqiData?.aqi} · {aqiData?.category?.label}
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </span>
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text-muted)',
            padding: '0.3rem 0.6rem',
            cursor: 'pointer',
            fontSize: '1rem',
            flexShrink: 0,
          }}>✕</button>
        </div>

        {/* Content */}
        {loading ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block', fontSize: '1.1rem' }}>🔄</span>
              Generating your personalized daily plan...
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[...Array(10)].map((_, i) => (
                <div key={i} style={{
                  height: i % 4 === 0 ? 20 : 14,
                  borderRadius: 6,
                  width: `${[100, 85, 92, 70, 100, 88, 76, 95, 80, 65][i]}%`,
                  background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'shimmer 1.5s infinite',
                }} />
              ))}
            </div>
          </div>
        ) : (
          <div className="fade-in">
            <MarkdownRenderer content={plan} />
          </div>
        )}

        {!loading && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.75rem' }}>
            <button onClick={onClose} style={{
              flex: 1,
              background: 'var(--primary)',
              border: 'none',
              borderRadius: 10,
              color: '#fff',
              padding: '0.65rem',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: 600,
              boxShadow: '0 2px 10px rgba(59,130,246,0.3)'
            }}>✅ Got it, let's go!</button>
          </div>
        )}
      </div>
    </div>
  )
}
