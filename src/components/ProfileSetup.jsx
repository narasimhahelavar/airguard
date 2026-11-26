import { useState } from 'react'

const COMMUTE_TYPES = ['Car (gasoline)', 'Car (diesel)', 'Motorcycle', 'Bus/Transit', 'Bicycle/E-bike', 'Work from home', 'Mixed']
const HEATING_TYPES = ['Natural gas', 'Oil/Diesel', 'Electric', 'Wood burning', 'Heat pump', 'District heating', 'None']
const LIFESTYLE_TYPES = ['Urban apartment', 'Urban house', 'Suburban', 'Rural']

export default function ProfileSetup({ profile, onSave, onClose }) {
  const [form, setForm] = useState({ ...profile })

  function update(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function Toggle({ label, value, onChange }) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.875rem', color: 'var(--text)' }}>{label}</span>
        <button
          onClick={() => onChange(!value)}
          style={{
            width: 44,
            height: 24,
            borderRadius: 12,
            border: 'none',
            cursor: 'pointer',
            background: value ? 'var(--primary)' : 'var(--border)',
            position: 'relative',
            transition: 'background 0.2s',
            flexShrink: 0,
          }}
        >
          <span style={{
            position: 'absolute',
            top: 2,
            left: value ? 22 : 2,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: '#fff',
            transition: 'left 0.2s',
            boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
          }} />
        </button>
      </div>
    )
  }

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
          maxWidth: 520,
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
        onClick={e => e.stopPropagation()}
        className="fade-in"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>👨‍👩‍👧 Family Profile</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Personalize AI recommendations for your family
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-muted)', padding: '0.3rem 0.6rem', cursor: 'pointer', fontSize: '1rem' }}>✕</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Family size */}
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: '0.5rem' }}>
              Family Size: <span style={{ color: 'var(--primary)' }}>{form.familySize} people</span>
            </label>
            <input
              type="range"
              min="1" max="10"
              value={form.familySize}
              onChange={e => update('familySize', parseInt(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
              <span>1 person</span><span>10 people</span>
            </div>
          </div>

          {/* Health conditions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Family Members
            </span>
            <Toggle label="👶 Infants or young children" value={form.hasChildren} onChange={v => update('hasChildren', v)} />
            <Toggle label="👴 Elderly members (65+)" value={form.hasElderly} onChange={v => update('hasElderly', v)} />
            <Toggle label="🫁 Respiratory conditions (asthma, COPD)" value={form.hasRespiratoryConditions} onChange={v => update('hasRespiratoryConditions', v)} />
          </div>

          {/* Commute */}
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: '0.5rem' }}>
              Primary Commute
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {COMMUTE_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => update('commuteType', t)}
                  style={{
                    background: form.commuteType === t ? 'var(--primary-glow)' : 'var(--bg)',
                    border: `1px solid ${form.commuteType === t ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 8,
                    padding: '0.35rem 0.7rem',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    color: form.commuteType === t ? 'var(--primary)' : 'var(--text-muted)',
                    fontWeight: form.commuteType === t ? 600 : 400,
                    transition: 'all 0.15s'
                  }}
                >{t}</button>
              ))}
            </div>
          </div>

          {/* Heating */}
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: '0.5rem' }}>
              Home Heating
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {HEATING_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => update('heatingType', t)}
                  style={{
                    background: form.heatingType === t ? 'var(--primary-glow)' : 'var(--bg)',
                    border: `1px solid ${form.heatingType === t ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 8,
                    padding: '0.35rem 0.7rem',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    color: form.heatingType === t ? 'var(--primary)' : 'var(--text-muted)',
                    fontWeight: form.heatingType === t ? 600 : 400,
                    transition: 'all 0.15s'
                  }}
                >{t}</button>
              ))}
            </div>
          </div>

          {/* Lifestyle */}
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: '0.5rem' }}>
              Lifestyle / Location Type
            </label>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {LIFESTYLE_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => update('lifestyle', t)}
                  style={{
                    background: form.lifestyle === t ? 'var(--primary-glow)' : 'var(--bg)',
                    border: `1px solid ${form.lifestyle === t ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 8,
                    padding: '0.35rem 0.7rem',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    color: form.lifestyle === t ? 'var(--primary)' : 'var(--text-muted)',
                    fontWeight: form.lifestyle === t ? 600 : 400,
                    transition: 'all 0.15s'
                  }}
                >{t}</button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button onClick={onClose} style={{
            flex: 1,
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            color: 'var(--text-muted)',
            padding: '0.65rem',
            cursor: 'pointer',
            fontSize: '0.875rem'
          }}>Cancel</button>
          <button onClick={() => onSave(form)} style={{
            flex: 2,
            background: 'var(--primary)',
            border: 'none',
            borderRadius: 10,
            color: '#fff',
            padding: '0.65rem',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600,
            boxShadow: '0 2px 10px rgba(59,130,246,0.3)'
          }}>✅ Save Profile</button>
        </div>
      </div>
    </div>
  )
}
