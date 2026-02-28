import { useState, useEffect } from 'react'
import RoomTab from '../src/components/RoomTab.jsx'
import ListTab from '../src/components/ListTab.jsx'
import ResultTab from '../src/components/ResultTab.jsx'
import { LOCALES, DEFAULT_MODE } from '../src/i18n.js'
import './App.css'

export default function App() {
  const [activeTab, setActiveTab] = useState('room')
  const [modeId, setModeId] = useState(DEFAULT_MODE)
  const [locale, setLocale] = useState('ko')

  useEffect(() => {
    chrome.storage.local.get(['appMode', 'locale'], (data) => {
      if (data.appMode && LOCALES.ko.modes[data.appMode]) setModeId(data.appMode)
      if (data.locale && LOCALES[data.locale]) setLocale(data.locale)
    })
  }, [])

  const handleModeToggle = () => {
    const next = modeId === 'interior' ? 'fashion' : 'interior'
    setModeId(next)
    chrome.storage.local.set({ appMode: next })
  }

  const handleLocaleToggle = () => {
    const next = locale === 'ko' ? 'en' : 'ko'
    setLocale(next)
    chrome.storage.local.set({ locale: next })
  }

  const l = LOCALES[locale]
  const mode = l.modes[modeId]
  const t = { ...l.common, ...l.errors }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-top">
          <div>
            <h1 className="app-title">{mode.title}</h1>
            <p className="app-subtitle">{mode.subtitle}</p>
          </div>
          <div className="header-controls">
            <button className="lang-toggle" onClick={handleLocaleToggle} title={locale === 'ko' ? 'English' : '한국어'}>
              {locale === 'ko' ? '🇰🇷' : '🇺🇸'}
            </button>
            <button className="mode-toggle" onClick={handleModeToggle} title={t.modeSwitch}>
              {modeId === 'interior' ? '🏠→👤' : '👤→🏠'}
            </button>
          </div>
        </div>
      </header>

      <nav className="tab-nav">
        {mode.tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      <main className="tab-content">
        <div style={{ display: activeTab === 'room' ? 'block' : 'none' }}>
          <RoomTab onNext={() => setActiveTab('list')} mode={mode} />
        </div>
        <div style={{ display: activeTab === 'list' ? 'block' : 'none' }}>
          <ListTab mode={mode} t={t} />
        </div>
        <div style={{ display: activeTab === 'result' ? 'block' : 'none' }}>
          <ResultTab mode={mode} t={t} />
        </div>
      </main>
    </div>
  )
}
