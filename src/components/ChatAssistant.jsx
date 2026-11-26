import { useState, useRef, useEffect } from 'react'

function formatMessage(text) {
  // Convert markdown-ish text to JSX
  return text
    .split('\n')
    .map((line, i) => {
      if (!line.trim()) return <br key={i} />
      // Bold
      const parts = line.split(/(\*\*[^*]+\*\*)/g)
      return (
        <p key={i} style={{ marginBottom: '0.4rem' }}>
          {parts.map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={j} style={{ color: 'var(--primary)' }}>{part.slice(2, -2)}</strong>
            }
            return part
          })}
        </p>
      )
    })
}

const QUICK_PROMPTS = [
  { label: '🌅 Morning routine?', text: 'What should my morning routine look like today given the current air quality?' },
  { label: '😷 Best masks?', text: 'Which masks are most effective for today\'s pollution level and how should I use them?' },
  { label: '🏃 Safe exercise?', text: 'Is it safe to exercise outdoors today? What alternatives do I have?' },
  { label: '🌿 Indoor plants?', text: 'Which indoor plants are best for filtering air pollution in my home?' },
  { label: '🍳 Cooking tips?', text: 'How can I reduce indoor air pollution while cooking?' },
  { label: '👶 Kids safety?', text: 'What specific precautions should I take for children on a day like today?' },
]

export default function ChatAssistant({ aqiData, userProfile }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `🌬️ **Hello! I'm AirGuard**, your personal air quality assistant.\n\nI can see the current air quality in your area and I'm ready to help your family breathe safer and live greener. Here's what I can help with:\n\n🏠 **Indoor air quality hacks** to protect your home\n🚶 **Safe outdoor activity guidance** based on real-time AQI\n🌱 **Sustainable daily routines** that reduce your pollution footprint\n❤️ **Health impact explanations** in plain language\n\nTry one of the quick prompts below, or just ask me anything!`,
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text) {
    const userMsg = text || input.trim()
    if (!userMsg || isLoading) return

    const newMessages = [...messages, { role: 'user', content: userMsg, timestamp: new Date() }]
    setMessages(newMessages)
    setInput('')
    setIsLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          aqiData,
          userProfile
        })
      })
      const data = await res.json()

      if (data.message) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.message,
          timestamp: new Date()
        }])
      } else {
        throw new Error(data.error || 'Unknown error')
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ Sorry, I encountered an error: ${err.message}. Please check your API key configuration and try again.`,
        timestamp: new Date(),
        isError: true
      }])
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 260px',
      gap: '1rem',
      height: 'calc(100vh - 340px)',
      minHeight: 500,
    }}>
      {/* Chat area */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        {/* Messages */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {messages.map((msg, i) => (
            <div key={i} className="fade-in" style={{
              display: 'flex',
              gap: '0.75rem',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              alignItems: 'flex-start'
            }}>
              {/* Avatar */}
              <div style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                flexShrink: 0,
                background: msg.role === 'user'
                  ? 'var(--primary)'
                  : msg.isError ? 'var(--danger)' : 'linear-gradient(135deg, #3b82f6, #14b8a6)',
              }}>
                {msg.role === 'user' ? '👤' : '🌬️'}
              </div>

              {/* Bubble */}
              <div style={{
                maxWidth: '78%',
                background: msg.role === 'user'
                  ? 'var(--primary)'
                  : msg.isError ? '#7f1d1d20' : 'var(--bg-secondary)',
                border: msg.isError ? '1px solid #ef444440' : '1px solid var(--border)',
                borderRadius: msg.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                padding: '0.75rem 1rem',
                color: msg.role === 'user' ? '#fff' : 'var(--text)',
                fontSize: '0.875rem',
                lineHeight: 1.65,
              }}>
                <div className="ai-response">{formatMessage(msg.content)}</div>
                <div style={{
                  fontSize: '0.7rem',
                  color: msg.role === 'user' ? 'rgba(255,255,255,0.65)' : 'var(--text-dim)',
                  marginTop: '0.4rem',
                  textAlign: msg.role === 'user' ? 'right' : 'left'
                }}>
                  {msg.timestamp?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}

          {/* Loading */}
          {isLoading && (
            <div className="fade-in" style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <div style={{
                width: 34, height: 34,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #3b82f6, #14b8a6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1rem', flexShrink: 0
              }}>🌬️</div>
              <div style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: '4px 16px 16px 16px',
                padding: '0.75rem 1rem',
                display: 'flex', alignItems: 'center', gap: '0.5rem'
              }}>
                <div className="loading-dots" style={{ display: 'flex', gap: '4px' }}>
                  {[...Array(3)].map((_, i) => (
                    <span key={i} style={{
                      display: 'inline-block', width: 7, height: 7,
                      borderRadius: '50%', background: 'var(--primary)'
                    }} />
                  ))}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Analyzing air quality data...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{
          borderTop: '1px solid var(--border)',
          padding: '1rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'flex-end'
        }}>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about air quality, health tips, sustainable alternatives..."
            rows={2}
            style={{
              flex: 1,
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              color: 'var(--text)',
              padding: '0.6rem 0.9rem',
              fontSize: '0.875rem',
              resize: 'none',
              outline: 'none',
              lineHeight: 1.5,
              fontFamily: 'inherit',
              transition: 'border-color 0.2s'
            }}
            onFocus={e => e.target.style.borderColor = 'var(--primary)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            style={{
              background: input.trim() && !isLoading ? 'var(--primary)' : 'var(--bg-secondary)',
              border: 'none',
              borderRadius: 10,
              color: input.trim() && !isLoading ? '#fff' : 'var(--text-dim)',
              padding: '0.6rem 1rem',
              cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
              fontSize: '1.1rem',
              transition: 'all 0.2s',
              height: 42,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isLoading ? '⏳' : '➤'}
          </button>
        </div>
      </div>

      {/* Quick Prompts Sidebar */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        overflowY: 'auto'
      }}>
        <h3 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>
          Quick Questions
        </h3>
        {QUICK_PROMPTS.map(({ label, text }) => (
          <button
            key={label}
            onClick={() => sendMessage(text)}
            disabled={isLoading}
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              color: 'var(--text)',
              padding: '0.6rem 0.75rem',
              cursor: 'pointer',
              fontSize: '0.8rem',
              textAlign: 'left',
              lineHeight: 1.4,
              transition: 'all 0.2s',
              opacity: isLoading ? 0.5 : 1
            }}
            onMouseOver={e => { if (!isLoading) { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.background = 'var(--primary-glow)' }}}
            onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg)' }}
          >
            {label}
          </button>
        ))}

        {/* AQI context */}
        {aqiData && (
          <div style={{
            marginTop: 'auto',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)'
          }}>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginBottom: '0.5rem' }}>AI is aware of:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {[
                { label: 'Location', value: aqiData.location },
                { label: 'AQI', value: `${aqiData.aqi} – ${aqiData.category?.label}` },
                { label: 'PM2.5', value: `${aqiData.pm25} µg/m³` },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--text-dim)' }}>{item.label}</span>
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
