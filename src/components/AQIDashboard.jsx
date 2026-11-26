function Skeleton({ width = '100%', height = 20, style = {} }) {
  return (
    <div style={{
      width,
      height,
      borderRadius: 6,
      background: 'linear-gradient(90deg, var(--bg-secondary) 25%, var(--border) 50%, var(--bg-secondary) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      ...style
    }} />
  )
}

function PollutantBar({ label, value, max, unit, color }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{label}</span>
        <span style={{ fontSize: '0.78rem', fontFamily: 'JetBrains Mono, monospace', fontWeight: 500, color }}>
          {value} <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem' }}>{unit}</span>
        </span>
      </div>
      <div style={{ height: 6, background: 'var(--bg)', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: color,
          borderRadius: 999,
          transition: 'width 0.8s ease',
          boxShadow: `0 0 6px ${color}60`
        }} />
      </div>
    </div>
  )
}

function AQIGauge({ aqi, color, label }) {
  const angle = Math.min((aqi / 500) * 180, 180)
  const r = 70
  const cx = 90, cy = 90
  const toRad = deg => (deg * Math.PI) / 180
  const x = cx + r * Math.cos(toRad(180 - angle))
  const y = cy - r * Math.sin(toRad(180 - angle))

  const segments = [
    { max: 50, color: '#22c55e' },
    { max: 100, color: '#eab308' },
    { max: 150, color: '#f97316' },
    { max: 200, color: '#ef4444' },
    { max: 300, color: '#8b5cf6' },
    { max: 500, color: '#7f1d1d' },
  ]

  function segPath(start, end, innerR, outerR) {
    const s = toRad(180 - (start / 500) * 180)
    const e = toRad(180 - (end / 500) * 180)
    const x1 = cx + outerR * Math.cos(s)
    const y1 = cy - outerR * Math.sin(s)
    const x2 = cx + outerR * Math.cos(e)
    const y2 = cy - outerR * Math.sin(e)
    const x3 = cx + innerR * Math.cos(e)
    const y3 = cy - innerR * Math.sin(e)
    const x4 = cx + innerR * Math.cos(s)
    const y4 = cy - innerR * Math.sin(s)
    return `M${x1},${y1} A${outerR},${outerR} 0 0,0 ${x2},${y2} L${x3},${y3} A${innerR},${innerR} 0 0,1 ${x4},${y4} Z`
  }

  let prev = 0
  return (
    <svg viewBox="0 0 180 110" style={{ width: '100%', maxWidth: 220 }}>
      {segments.map(seg => {
        const path = segPath(prev, seg.max, 50, 78)
        prev = seg.max
        return <path key={seg.max} d={path} fill={seg.color} opacity="0.85" />
      })}
      {/* Needle */}
      <line
        x1={cx} y1={cy}
        x2={x} y2={y}
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 4px ${color})` }}
      />
      <circle cx={cx} cy={cy} r="5" fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
      {/* AQI Value */}
      <text x={cx} y={cy + 22} textAnchor="middle" fill={color} fontSize="18" fontWeight="700" fontFamily="JetBrains Mono, monospace">{aqi}</text>
      <text x={cx} y={cy + 36} textAnchor="middle" fill="var(--text-muted)" fontSize="8">{label}</text>
    </svg>
  )
}

export default function AQIDashboard({ aqiData, isLoading }) {
  if (isLoading) {
    return (
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        margin: '1.5rem 0 0',
      }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} style={{ background: 'var(--card)', borderRadius: 14, padding: '1.25rem', border: '1px solid var(--border)' }}>
            <Skeleton height={14} width="60%" style={{ marginBottom: 12 }} />
            <Skeleton height={40} style={{ marginBottom: 8 }} />
            <Skeleton height={12} width="80%" />
          </div>
        ))}
      </div>
    )
  }

  if (!aqiData) return null

  const { aqi, pm25, pm10, no2, o3, co, so2, category, location } = aqiData
  const color = category?.color || '#3b82f6'

  const healthTip = aqi > 300
    ? '🚨 Stay indoors. Use N95 masks even inside if ventilation is poor.'
    : aqi > 200
    ? '⚠️ Avoid all outdoor activity. Keep all windows shut. Run air purifiers.'
    : aqi > 150
    ? '😷 Wear N95/FFP2 masks outdoors. Limit outdoor time for children & elderly.'
    : aqi > 100
    ? '👁️ Sensitive groups should stay indoors. Everyone else limit outdoor exercise.'
    : aqi > 50
    ? '🌤️ Moderate air. Sensitive individuals should take care during prolonged outdoor activity.'
    : '✅ Good air quality. Great day for outdoor activities!'

  const cigaretteEquiv = Math.round((pm25 / 22) * 10) / 10

  return (
    <div style={{ marginTop: '1.5rem' }}>
      {/* Main AQI card */}
      <div style={{
        background: 'var(--card)',
        border: `1px solid ${color}40`,
        borderRadius: 16,
        padding: '1.5rem',
        marginBottom: '1rem',
        display: 'grid',
        gridTemplateColumns: 'auto 1fr auto',
        gap: '1.5rem',
        alignItems: 'center',
        boxShadow: `0 4px 24px ${color}12`,
      }}>
        {/* Gauge */}
        <div style={{ width: 160, flexShrink: 0 }}>
          <AQIGauge aqi={aqi} color={color} label={category?.label} />
        </div>

        {/* Info */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{
              background: `${color}20`,
              color,
              padding: '0.2rem 0.75rem',
              borderRadius: 999,
              fontSize: '0.8rem',
              fontWeight: 700,
              border: `1px solid ${color}50`
            }}>
              {category?.label}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>📍 {location}</span>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text)', marginBottom: '0.6rem', lineHeight: 1.5 }}>
            {healthTip}
          </p>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'var(--bg)',
            borderRadius: 8,
            padding: '0.4rem 0.75rem',
            width: 'fit-content'
          }}>
            <span style={{ fontSize: '0.8rem' }}>🚬</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Breathing here ≈ <strong style={{ color }}>{cigaretteEquiv} cigarettes/day</strong> in PM2.5 exposure
            </span>
          </div>
        </div>

        {/* Time */}
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>Last updated</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: 2 }}>
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Pollutant bars */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '1.25rem',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
      }}>
        <PollutantBar label="PM2.5 (Fine particles)" value={pm25} max={300} unit="µg/m³" color={pm25 > 150 ? '#ef4444' : pm25 > 55 ? '#f97316' : '#22c55e'} />
        <PollutantBar label="PM10 (Coarse particles)" value={pm10} max={420} unit="µg/m³" color={pm10 > 250 ? '#ef4444' : pm10 > 100 ? '#f97316' : '#eab308'} />
        <PollutantBar label="NO₂ (Nitrogen Dioxide)" value={no2} max={200} unit="µg/m³" color={no2 > 100 ? '#ef4444' : no2 > 40 ? '#f97316' : '#14b8a6'} />
        <PollutantBar label="O₃ (Ground Ozone)" value={o3} max={180} unit="µg/m³" color={o3 > 100 ? '#ef4444' : o3 > 50 ? '#eab308' : '#22c55e'} />
        <PollutantBar label="CO (Carbon Monoxide)" value={co} max={15} unit="mg/m³" color={co > 7 ? '#ef4444' : co > 2 ? '#f97316' : '#22c55e'} />
        <PollutantBar label="SO₂ (Sulfur Dioxide)" value={so2} max={350} unit="µg/m³" color={so2 > 125 ? '#ef4444' : so2 > 20 ? '#eab308' : '#14b8a6'} />
      </div>
    </div>
  )
}
