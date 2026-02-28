import { useState, useEffect } from 'react'
import './ResultTab.css'

export default function ResultTab({ mode, t }) {
  const [history, setHistory] = useState([])
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    chrome.storage.local.get('simulationHistory', (data) => {
      const h = data.simulationHistory || []
      setHistory(h)
      if (h.length > 0) {
        setSelectedId(h[h.length - 1].id)
      }
    })
  }, [])

  useEffect(() => {
    const listener = (changes) => {
      if (changes.simulationHistory?.newValue) {
        const h = changes.simulationHistory.newValue
        setHistory(h)
        if (h.length > 0) {
          setSelectedId(h[h.length - 1].id)
        }
      }
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  const selectedItem = history.find(h => h.id === selectedId)

  const handleDownload = () => {
    if (!selectedItem) return
    const link = document.createElement('a')
    link.download = `bangpisyel_${Date.now()}.png`
    link.href = selectedItem.image
    link.click()
  }

  const handleReset = () => {
    setHistory([])
    setSelectedId(null)
    chrome.storage.local.remove(['simulationHistory', 'currentRoomImage', 'lastResult'])
    chrome.storage.local.get('products', (data) => {
      if (data.products) {
        const reset = data.products.map(p => ({ ...p, applied: false }))
        chrome.storage.local.set({ products: reset })
      }
    })
  }

  const c = mode.result

  if (history.length === 0) {
    return (
      <div className="result-tab">
        <div className="result-empty">
          <div className="result-empty-icon">✨</div>
          <p className="result-empty-text">{c.emptyText}</p>
          <p className="result-empty-hint">
            {c.emptyHint.split('\n').map((line, i) => (
              <span key={i}>{line}{i === 0 && <br />}</span>
            ))}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="result-tab">
      <h2 className="result-title">{c.title}</h2>

      <div className="history-strip">
        {history.map((item) => (
          <button
            key={item.id}
            className={`history-thumb ${selectedId === item.id ? 'active' : ''}`}
            onClick={() => setSelectedId(item.id)}
          >
            <img src={item.image} alt={item.furnitureName} />
            <span className="history-thumb-label">{item.furnitureName}</span>
          </button>
        ))}
      </div>

      {selectedItem && (
        <>
          <div className="result-image-wrap">
            <img src={selectedItem.image} alt={t.simulationResult} className="result-image" />
          </div>
          <p className="result-meta">
            {selectedItem.furnitureName} {t.applied} · {new Date(selectedItem.timestamp).toLocaleTimeString(t.localeCode)}
          </p>
        </>
      )}

      <div className="result-actions">
        <button className="btn btn-outline" onClick={handleReset}>
          {t.reset}
        </button>
        <button className="btn btn-primary" onClick={handleDownload}>
          {t.save}
        </button>
      </div>
    </div>
  )
}
