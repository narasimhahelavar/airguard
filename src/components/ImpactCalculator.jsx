import { useState } from 'react'

const ACTIONS = [
  { id: 'car_trip', label: '🚗 Skip a car trip', unit: 'km', placeholder: '15', desc: 'Replace with walking, cycling, or transit' },
  { id: 'plant_tree', label: '🌳 Plant trees', unit: 'trees', placeholder: '5', desc: 'Carbon sequestration impact' },
  { id: 'switch_cooking', label: '🍳 Use electric vs gas cooking', unit: 'hours/month', placeholder: '30', desc: 'Switch from gas to induction cooking' },
  { id: 'reduce_heating', label: '🌡️ Reduce heating by 1°C', unit: 'days', placeholder: '30', desc: 'Lowering thermostat impact' },
  { id: 'use_mask', label: '😷 Wear N95 mask outdoors', unit: 'hours', placeholder: '2', desc: 'Reducing inhaled PM2.5' },
  { id: 'avoid_burning', label: '🪵 Avoid wood burning', unit: 'sessions', placeholder: '10', desc: 'Replace fireplace/bonfire sessions' },
  { id: 'eat_plant_based', label: '🥗 Eat plant-based meals', unit: 'meals', placeholder: '20', desc: 'Replace meat with plant protein' },
  { id: 'air_dry_laundry', label: '👕 Air-dry clothes', unit: 'loads', placeholder: '8', desc: 'Skip the dryer' },
]

function ImpactCard({ icon, label, value, sublabel, color = 'var(--primary)' }) {
  return (
    <div style={{
      background: 'var(--bg)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: '1rem',
      textAlign: 'center',
    }}>
      <div style={{ fontSize: '1.6rem', marginBottom: '0.3rem' }}>{icon}</div>
      <div style={{ fontSize: '1.3rem', fontWeight: 700, color, fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.2, marginBottom: '0.2rem' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text)', fontWeight: 500, marginBottom: '0.15rem' }}>{label}</div>
      {sublabel && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{sublabel}</div>}
    </div>
  )
}

function MarkdownRenderer({ content }) {
  if (!content) return null
  return (
    <div style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--text)' }}>
      {content.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} style={{ height: '0.4rem' }} />
        if (line.startsWith('## ') || line.startsWith('# ')) return <h3 key={i} style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary)', margin: '0.75rem 0 0.3rem' }}>{line.replace(/^#+\s/, '')}</h3>
        if (line.match(/^\d+\./)) {
          return <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>{line.match(/^\d+/)[0]}.</span>
            <span>{line.replace(/^\d+\.\s*/, '').replace(/\*\*/g, '')}</span>
          </div>
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return <div key={i} style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.3rem', paddingLeft: '0.5rem' }}>
            <span style={{ color: 'var(--teal)', flexShrink: 0 }}>▸</span>
            <span>{line.slice(2).replace(/\*\*/g, '')}</span>
          </div>
        }
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return <p key={i} style={{ marginBottom: '0.35rem' }}>{parts.map((p, j) => p.startsWith('**') && p.endsWith('**') ? <strong key={j} style={{ color: 'var(--success)' }}>{p.slice(2,-2)}</strong> : p)}</p>
      })}
    </div>
  )
}

export default function ImpactCalculator() {
  const [selectedAction, setSelectedAction] = useState(ACTIONS[0])
  const [quantity, setQuantity] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])

  async function calculate() {
    const qty = parseFloat(quantity)
    if (!qty || qty <= 0) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: selectedAction.label,
          quantity: qty,
          unit: selectedAction.unit
        })
      })
      const data = await res.json()
      setResult(data.impact)
      setHistory(prev => [
        { action: selectedAction.label, quantity: qty, unit: selectedAction.unit, timestamp: new Date() },
        ...prev.slice(0, 4)
      ])
    } catch (err) {
      setResult('⚠️ Failed to calculate impact. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '1rem', minHeight: 500 }}>
      {/* Left: input */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '1.25rem',
        }}>
          <h3 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.75rem' }}>
            Choose an Action
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {ACTIONS.map(action => (
              <button
                key={action.id}
                onClick={() => { setSelectedAction(action); setResult(null) }}
                style={{
                  background: selectedAction.id === action.id ? 'var(--primary-glow)' : 'var(--bg)',
                  border: `1px solid ${selectedAction.id === action.id ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 9,
                  padding: '0.6rem 0.75rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: selectedAction.id === action.id ? 600 : 400, color: selectedAction.id === action.id ? 'var(--primary)' : 'var(--text)', marginBottom: '0.15rem' }}>
                  {action.label}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{action.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Quantity input */}
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '1.25rem',
        }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
            How many {selectedAction.unit}?
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="number"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              placeholder={selectedAction.placeholder}
              min="0"
              style={{
                flex: 1,
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 9,
                color: 'var(--text)',
                padding: '0.5rem 0.75rem',
                fontSize: '1rem',
                fontFamily: 'JetBrains Mono, monospace',
                outline: 'none',
              }}
              onKeyDown={e => e.key === 'Enter' && calculate()}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
            <span style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 9,
              padding: '0 0.75rem',
              flexShrink: 0
            }}>
              {selectedAction.unit}
            </span>
          </div>
          <button
            onClick={calculate}
            disabled={!quantity || loading}
            style={{
              width: '100%',
              marginTop: '0.75rem',
              background: quantity && !loading ? 'linear-gradient(135deg, #22c55e, #14b8a6)' : 'var(--bg-secondary)',
              color: quantity && !loading ? '#fff' : 'var(--text-dim)',
              border: 'none',
              borderRadius: 9,
              padding: '0.65rem',
              cursor: quantity && !loading ? 'pointer' : 'not-allowed',
              fontSize: '0.875rem',
              fontWeight: 600,
              transition: 'all 0.2s',
              boxShadow: quantity && !loading ? '0 2px 10px rgba(34,197,94,0.3)' : 'none'
            }}
          >
            {loading ? '⏳ Calculating...' : '📊 Calculate Impact'}
          </button>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '1rem',
          }}>
            <h3 style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.5rem' }}>
              Recent Calculations
            </h3>
            {history.map((h, i) => (
              <div key={i} style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                padding: '0.3rem 0',
                borderBottom: i < history.length - 1 ? '1px solid var(--border)' : 'none',
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span>{h.action.split(' ').slice(0, 3).join(' ')}…</span>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--success)' }}>
                  {h.quantity} {h.unit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: results */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: '1.5rem',
        overflowY: 'auto'
      }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block', fontSize: '1.2rem' }}>♻️</span>
              Calculating your environmental impact...
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              {[...Array(3)].map((_, i) => (
                <div key={i} style={{ background: 'var(--bg)', borderRadius: 12, padding: '1rem', height: 100 }}>
                  <div style={{ height: 14, borderRadius: 6, background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', marginBottom: 8 }} />
                  <div style={{ height: 28, borderRadius: 6, background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
                </div>
              ))}
            </div>
            {[...Array(5)].map((_, i) => (
              <div key={i} style={{ height: 14, borderRadius: 6, width: `${[100, 85, 92, 78, 95][i]}%`, background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
            ))}
          </div>
        ) : result ? (
          <div className="fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
              <span style={{ fontSize: '1.4rem' }}>📊</span>
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Impact Analysis</h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {selectedAction.label} • {quantity} {selectedAction.unit}
                </p>
              </div>
            </div>
            <MarkdownRenderer content={result} />
          </div>
        ) : (
          <div style={{ textAlign: 'center', paddingTop: '4rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🌍</div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text)' }}>
              Measure Your Environmental Impact
            </h3>
            <p style={{ fontSize: '0.875rem', maxWidth: 400, margin: '0 auto' }}>
              Select an action on the left and enter a quantity to see your real environmental and health impact — with relatable comparisons.
            </p>
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
              {[
                { icon: '🌳', label: 'CO₂ saved' },
                { icon: '😷', label: 'Health impact' },
                { icon: '👨‍👩‍👧', label: 'Community effect' },
                { icon: '💰', label: 'Economic value' },
              ].map(item => (
                <div key={item.icon} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '2rem' }}>{item.icon}</div>
                  <div style={{ fontSize: '0.78rem', marginTop: '0.3rem' }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
