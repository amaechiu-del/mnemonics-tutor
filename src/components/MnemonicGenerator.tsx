import { useState, useRef, useEffect } from 'react'

type MnemonicType = 'acronym' | 'spell' | 'sequence'

interface HistoryItem {
  input: string
  type: MnemonicType
  mnemonics: string[]
  timestamp: Date
}

const TYPE_CONFIG: Record<MnemonicType, { label: string; placeholder: string; hint: string }> = {
  acronym: {
    label: 'Acronym',
    placeholder: 'e.g. NASA, HOMES, ROYGBIV',
    hint: 'Each word of the mnemonic will begin with a letter from your acronym',
  },
  spell: {
    label: 'Spelling',
    placeholder: 'e.g. NECESSARY, RHYTHM',
    hint: 'Remember how to spell a tricky word letter by letter',
  },
  sequence: {
    label: 'Sequence',
    placeholder: 'e.g. Mercury, Venus, Earth, Mars',
    hint: 'Comma-separated items to remember in order',
  },
}

function LetterHighlight({ text, letters }: { text: string; letters: string[] }) {
  const words = text.split(' ')
  return (
    <span>
      {words.map((word, i) => {
        const targetLetter = letters[i]?.toUpperCase()
        const firstLetter = word[0]?.toUpperCase()
        const isMatch = targetLetter && firstLetter === targetLetter
        return (
          <span key={i}>
            {isMatch ? (
              <span>
                <span className="mnemonic-letter">{word[0]}</span>
                <span className="mnemonic-word-rest">{word.slice(1)}</span>
              </span>
            ) : (
              <span className="mnemonic-plain">{word}</span>
            )}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        )
      })}
    </span>
  )
}

export default function MnemonicGenerator() {
  const [input, setInput] = useState('')
  const [type, setType] = useState<MnemonicType>('acronym')
  const [loading, setLoading] = useState(false)
  const [mnemonics, setMnemonics] = useState<string[]>([])
  const [error, setError] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selectedHistory, setSelectedHistory] = useState<number | null>(null)
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)

  const letters = type !== 'sequence' ? input.toUpperCase().replace(/[^A-Z]/g, '').split('') : []

  async function handleGenerate() {
    const trimmed = input.trim()
    if (!trimmed) return

    setLoading(true)
    setError('')
    setMnemonics([])
    setSelectedHistory(null)

    try {
      const res = await fetch('/api/generate-mnemonic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: trimmed, type }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate')

      setMnemonics(data.mnemonics)
      setHistory((h) => [{ input: trimmed, type, mnemonics: data.mnemonics, timestamp: new Date() }, ...h.slice(0, 9)])
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleSpeak(text: string, index: number) {
    audioRef.current?.pause()
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
    setSpeakingIndex(index)
    setError('')

    try {
      const response = await fetch('/api/speak-mnemonic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error || 'Could not play this mnemonic')
      }

      const audioUrl = URL.createObjectURL(await response.blob())
      audioUrlRef.current = audioUrl
      const audio = new Audio(audioUrl)
      audioRef.current = audio
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl)
        audioUrlRef.current = null
        audioRef.current = null
        setSpeakingIndex(null)
      }
      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl)
        audioUrlRef.current = null
        audioRef.current = null
        setSpeakingIndex(null)
        setError('Audio playback failed')
      }
      await audio.play()
    } catch (e: unknown) {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
      audioRef.current = null
      setSpeakingIndex(null)
      setError(e instanceof Error ? e.message : 'Could not play this mnemonic')
    }
  }

  useEffect(() => () => {
    audioRef.current?.pause()
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
  }, [])

  function loadHistory(idx: number) {
    const item = history[idx]
    setInput(item.input)
    setType(item.type)
    setMnemonics(item.mnemonics)
    setSelectedHistory(idx)
    setError('')
  }

  useEffect(() => {
    inputRef.current?.focus()
  }, [type])

  const displayMnemonics = selectedHistory !== null ? history[selectedHistory].mnemonics : mnemonics
  const displayLetters = selectedHistory !== null
    ? (history[selectedHistory].type !== 'sequence' ? history[selectedHistory].input.toUpperCase().replace(/[^A-Z]/g, '').split('') : [])
    : letters

  return (
    <div className="mnemonic-app">
      <div className="mnemonic-noise" />

      <header className="mnemonic-header">
        <div className="mnemonic-header-eyebrow">Memory Architecture</div>
        <h1 className="mnemonic-title">
          <span className="mnemonic-title-line1">Mnemonic</span>
          <span className="mnemonic-title-line2">Generator</span>
        </h1>
        <p className="mnemonic-subtitle">
          Craft unforgettable memory hooks with AI
        </p>
      </header>

      <main className="mnemonic-main">
        <div className="mnemonic-panel">
          <div className="mnemonic-type-selector">
            {(Object.keys(TYPE_CONFIG) as MnemonicType[]).map((t) => (
              <button
                key={t}
                onClick={() => { setType(t); setMnemonics([]); setError(''); setSelectedHistory(null) }}
                className={`mnemonic-type-btn ${type === t ? 'active' : ''}`}
              >
                {TYPE_CONFIG[t].label}
              </button>
            ))}
          </div>

          <p className="mnemonic-hint">{TYPE_CONFIG[type].hint}</p>

          <div className="mnemonic-input-row">
            {type === 'sequence' ? (
              <textarea
                ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={TYPE_CONFIG[type].placeholder}
                className="mnemonic-textarea"
                rows={3}
                onKeyDown={(e) => { if (e.key === 'Enter' && e.metaKey) handleGenerate() }}
              />
            ) : (
              <input
                ref={inputRef as React.RefObject<HTMLInputElement>}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={TYPE_CONFIG[type].placeholder}
                className="mnemonic-input"
                onKeyDown={(e) => { if (e.key === 'Enter') handleGenerate() }}
                maxLength={24}
              />
            )}
            <button
              onClick={handleGenerate}
              disabled={loading || !input.trim()}
              className="mnemonic-generate-btn"
            >
              {loading ? (
                <span className="mnemonic-loading-dots">
                  <span /><span /><span />
                </span>
              ) : (
                'Generate'
              )}
            </button>
          </div>

          {type !== 'sequence' && input && (
            <div className="mnemonic-letters-preview">
              {input.toUpperCase().replace(/[^A-Z]/g, '').split('').map((l, i) => (
                <span key={i} className="mnemonic-letter-chip">{l}</span>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mnemonic-error">
            <span className="mnemonic-error-icon">!</span>
            {error}
          </div>
        )}

        {loading && (
          <div className="mnemonic-skeleton-list">
            {[1, 2, 3].map((i) => (
              <div key={i} className="mnemonic-skeleton" style={{ animationDelay: `${i * 0.1}s` }} />
            ))}
          </div>
        )}

        {!loading && displayMnemonics.length > 0 && (
          <div className="mnemonic-results">
            <div className="mnemonic-results-label">
              {displayMnemonics.length} mnemonic{displayMnemonics.length !== 1 ? 's' : ''} for <em>"{selectedHistory !== null ? history[selectedHistory].input : input}"</em>
            </div>
            <ol className="mnemonic-list">
              {displayMnemonics.map((m, i) => (
                <li key={i} className="mnemonic-card" style={{ animationDelay: `${i * 0.12}s` }}>
                  <span className="mnemonic-card-num">{String(i + 1).padStart(2, '0')}</span>
                  <p className="mnemonic-card-text">
                    {(selectedHistory !== null ? history[selectedHistory].type : type) !== 'sequence' ? (
                      <LetterHighlight text={m} letters={displayLetters} />
                    ) : (
                      m
                    )}
                  </p>
                  <button
                    type="button"
                    className="mnemonic-speak-btn"
                    onClick={() => handleSpeak(m, i)}
                    disabled={speakingIndex !== null}
                    aria-label={`${speakingIndex === i ? 'Playing' : 'Listen to'} mnemonic ${i + 1}`}
                  >
                    {speakingIndex === i ? 'Playing…' : 'Listen'}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {!loading && displayMnemonics.length === 0 && !error && (
          <div className="mnemonic-empty">
            <div className="mnemonic-empty-glyph">∴</div>
            <p>Enter text above and press <kbd>Generate</kbd> to begin</p>
          </div>
        )}
      </main>

      {history.length > 0 && (
        <aside className="mnemonic-history">
          <div className="mnemonic-history-label">Recent</div>
          <ul className="mnemonic-history-list">
            {history.map((item, i) => (
              <li key={i}>
                <button
                  onClick={() => loadHistory(i)}
                  className={`mnemonic-history-item ${selectedHistory === i ? 'active' : ''}`}
                >
                  <span className="mnemonic-history-type">{TYPE_CONFIG[item.type].label[0]}</span>
                  <span className="mnemonic-history-text">{item.input}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  )
}
