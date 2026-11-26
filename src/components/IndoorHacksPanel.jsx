import { useState } from 'react'

function MarkdownRenderer({ content }) {
  if (!content) return null
  const lines = content.split('\n')
  return (
    <div style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--text)' }}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} style={{ height: '0.5rem' }} />
        if (line.startsWith('## ')) return <h3 key={i} style={{ fontSize: '1rem', fontWeight: 700, margin: '1.2rem 0 0.4rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} style={{ fontSize: '1.1rem', fontWeight: 700, margin: '1rem 0 0.5rem', color: 'var(--text)' }}>{line.slice(2)}</h2>
        if (line.match(/^\d+\./)) {
          const text = line.replace(/^\d+\.\s*/, '')
          const parts = text.split(/(\*\*[^*]+\*\*)/)
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', background: 'var(--bg)', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>{line.match(/^\d+/)[0]}.</span>
            <span>{parts.map((p, j) => p.startsWith('**') && p.endsWith('**') ? <strong key={j} style={{ color: 'var(--primary)' }}>{p.slice(2,-2)}</strong> : p)}</span>
          </div>
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          const text = line.slice(2)
          const parts = text.split(/(\*\*[^*]+\*\*)/)
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem', paddingLeft: '0.75rem' }}>
            <span style={{ color: 'var(--teal)', flexShrink: 0 }}>▸</span>
            <span>{parts.map((p, j) => p.startsWith('**') && p.endsWith('**') ? <strong key={j} style={{ color: 'var(--teal)' }}>{p.slice(2,-2)}</strong> : p)}</span>
          </div>
        }
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return <p key={i} style={{ marginBottom: '0.4rem' }}>{parts.map((p, j) => p.startsWith('**') && p.endsWith('**') ? <strong key={j} style={{ color: 'var(--primary)' }}>{p.slice(2,-2)}</strong> : p)}</p>
      })}
    </div>
  )
}

const BUDGET_OPTIONS = [
  { value: 'free', label: '🆓 Free only', desc: 'No-cost solutions' },
  { value: 'low', label: '💵 Budget-friendly', desc: 'Under \$50' },
  { value: 'mixed', label: '💰 Mixed', desc: 'Free to \$200' },
  { value: 'premium', label: '💎 Premium', desc: 'Best solutions' },
]

const HOME_TYPES = [
  { value: 'apartment', label: '🏢 Apartment' },
  { value: 'house', label: '🏠 House' },
  { value: 'studio', label: '🏨 Studio' },
  { value: 'townhouse', label: '🏘️ Townhouse' },
]

export default function IndoorHacksPanel({ aqiData }) {
  const [budget, setBudget] = useState('mixed')
  const [homeType, setHomeType] = useState('apartment')
  const [hacks, setHacks] = useState(null)
  const [loading, setLoading] = useState(false)

  async function fetchHacks() {
    if (!aqiData) return
    setLoading(true)
    setHacks(null)
    try {
      const res = await fetch('/api/indoor-hacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aqiData, budget, homeType })
      })
      const data = await res.json()
      setHacks(data.hacks)
    } catch (err) {
      setHacks('⚠️ Failed to load hacks. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Config row */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '1.25rem',
        display: 'flex',
        gap: '1.5rem',
        flexWrap: 'wrap',
        alignItems: 'flex-end'
      }}>
        {/* Budget */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>
            Budget
          </label>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {BUDGET_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setBudget(opt.value)}
                style={{
                  background: budget === opt.value ? 'var(--primary-glow)' : 'var(--bg)',
                  border: `1px solid ${budget === opt.value ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 8,
                  padding: '0.4rem 0.75rem',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  color: budget === opt.value ? 'var(--primary)' : 'var(--text-muted)',
                  fontWeight: budget === opt.value ? 600 : 400,
                  transition: 'all 0.15s'
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Home type */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>
            Home Type
          </label>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {HOME_TYPES.map(opt => (
              <button
                key={opt.value}
                onClick={() => setHomeType(opt.value)}
                style={{
                  background: homeType === opt.value ? 'var(--primary-glow)' : 'var(--bg)',
                  border: `1px solid ${homeType === opt.value ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 8,
                  padding: '0.4rem 0.75rem',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  color: homeType === opt.value ? 'var(--primary)' : 'var(--text-muted)',
                  fontWeight: homeType === opt.value ? 600 : 400,
                  transition: 'all 0.15s'
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={fetchHacks}
          disabled={loading || !aqiData}
          style={{
            background: loading ? 'var(--bg-secondary)' : 'linear-gradient(135deg, #3b82f6, #14b8a6)',
            color: loading ? 'var(--text-muted)' : '#fff',
            border: 'none',
            borderRadius: 10,
            padding: '0.6rem 1.5rem',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600,
            boxShadow: loading ? 'none' : '0 2px 10px rgba(59,130,246,0.3)',
            transition: 'all 0.2s',
            flexShrink: 0
          }}
        >
          {loading ? '⏳ Generating...' : '🏠 Get Indoor Hacks'}
        </button>
      </div>

      {/* Results */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: '1.5rem',
        minHeight: 400
      }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block', fontSize: '1.2rem' }}>🔄</span>
              Crafting personalized indoor air quality hacks for your {homeType}...
            </div>
            {[...Array(8)].map((_, i) => (
              <div key={i} style={{
                height: i % 4 === 0 ? 22 : 14,
                borderRadius: 6,
                width: `${[100, 88, 76, 93, 100, 82, 71, 90][i]}%`,
                background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.5s infinite',
              }} />
            ))}
          </div>
        ) : hacks ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
              <span style={{ fontSize: '1.4rem' }}>🏠</span>
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Indoor Air Quality Guide</h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  For your {homeType} in {aqiData?.location} • Budget: {BUDGET_OPTIONS.find(b => b.value === budget)?.label}
                </p>
              </div>
            </div>
            <MarkdownRenderer content={hacks} />
          </>
        ) : (
          <div style={{ textAlign: 'center', paddingTop: '4rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🏠</div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text)' }}>
              Personalized Indoor Air Hacks
            </h3>
            <p style={{ fontSize: '0.875rem', maxWidth: 400, margin: '0 auto 1.5rem' }}>
              Configure your budget and home type above, then get AI-generated strategies to dramatically improve your indoor air quality.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', maxWidth: 500, margin: '0 auto' }}>
              {[
                { icon: '🌿', text: 'Air-purifying plants' },
                { icon: '🔧', text: 'DIY air purifiers' },
                { icon: '💨', text: 'Ventilation strategy' },
                { icon: '🧹', text: 'Cleaning routines' },
                { icon: '🛒', text: 'Product recommendations' },
                { icon: '📏', text: 'Air quality monitoring' },
              ].map(item => (
                <div key={item.icon} style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '0.75rem 0.5rem',
                  textAlign: 'center',
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)'
                }}>
                  <div style={{ fontSize: '1.4rem', marginBottom: '0.3rem' }}>{item.icon}</div>
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
