import { useState, useEffect, useCallback } from 'react'
import ProductCard from './ProductCard.jsx'
import ImageUpload from './ImageUpload.jsx'
import './ListTab.css'

const MODELS = [
  { id: 'gemini-2.5-flash-image', label: 'Nano Banana (2.5 Flash)' },
  { id: 'gemini-3.1-flash-image-preview', label: 'Nano Banana 2 (3.1 Flash)' },
  { id: 'gemini-3-pro-image-preview', label: 'Nano Banana Pro (3 Pro)' },
]

export default function ListTab({ mode, t }) {
  const [products, setProducts] = useState([])
  const [hint, setHint] = useState('')
  const [applyingId, setApplyingId] = useState(null)
  const [model, setModel] = useState(MODELS[0].id)

  useEffect(() => {
    chrome.storage.local.get(['products', 'selectedModel'], (data) => {
      setProducts(data.products || [])
      if (data.selectedModel) setModel(data.selectedModel)
    })

    const listener = (changes) => {
      if (changes.products) {
        setProducts(changes.products.newValue || [])
      }
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  const handleDelete = (id) => {
    const updated = products.filter(p => p.id !== id)
    setProducts(updated)
    chrome.storage.local.set({ products: updated })
  }

  const handleHintChange = (id, hint) => {
    const updated = products.map(p =>
      p.id === id ? { ...p, hint } : p
    )
    setProducts(updated)
    chrome.storage.local.set({ products: updated })
  }

  const handleApply = async (product) => {
    setApplyingId(product.id)

    try {
      const { currentRoomImage, roomImage } =
        await chrome.storage.local.get(['currentRoomImage', 'roomImage'])

      const baseImage = currentRoomImage || roomImage

      if (!baseImage) {
        alert(mode.room.errorNoBase)
        setApplyingId(null)
        return
      }

      const response = await chrome.runtime.sendMessage({
        type: 'SIMULATE',
        data: {
          roomImage: baseImage,
          products: [product],
          hint,
          furnitureName: product.name,
          model,
          mode: mode.id,
        },
      })

      if (response?.success) {
        const updated = products.map(p =>
          p.id === product.id ? { ...p, applied: true } : p
        )
        setProducts(updated)
        chrome.storage.local.set({ products: updated })
      } else {
        alert(response?.error || t.simulationFailed)
      }
    } catch (err) {
      alert(err.message || t.unknownError)
    } finally {
      setApplyingId(null)
    }
  }

  const handleImageUpload = useCallback((base64) => {
    const newProduct = {
      id: `product_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: mode.list.uploadName,
      image: base64,
      price: null,
      source: 'upload',
      url: '',
      addedAt: Date.now(),
    }
    setProducts(prev => {
      const updated = [...prev, newProduct]
      chrome.storage.local.set({ products: updated })
      return updated
    })
  }, [mode])

  const totalPrice = products
    .filter(p => p.price != null)
    .reduce((sum, p) => sum + p.price, 0)

  const c = mode.list

  return (
    <div className="list-tab">
      <div className="list-header">
        <h2>{c.header}</h2>
        <span className="list-count">{products.length}{t.countSuffix}</span>
      </div>

      <ImageUpload
        onImageSelect={handleImageUpload}
        icon={c.uploadIcon}
        text={c.uploadText}
        hint={t.clickOrDrag}
      />

      {products.length === 0 ? (
        <div className="list-empty">
          <div className="empty-icon">{c.emptyIcon}</div>
          <p>{c.emptyText}</p>
          <p className="empty-hint">
            {c.emptyHint.split('\n').map((line, i) => (
              <span key={i}>{line}{i === 0 && <br />}</span>
            ))}
          </p>
        </div>
      ) : (
        <>
          <div className="product-list">
            {products.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onDelete={handleDelete}
                onHintChange={handleHintChange}
                onApply={handleApply}
                applyingId={applyingId}
                mode={mode}
                t={t}
              />
            ))}
          </div>

          {totalPrice > 0 && (
            <div className="total-price">
              <span>{t.totalPrice}</span>
              <strong>{totalPrice.toLocaleString(t.localeCode)}{t.currency}</strong>
            </div>
          )}

          <div className="hint-section">
            <label className="hint-label" htmlFor="hint-input">
              {c.hintLabel}
            </label>
            <input
              id="hint-input"
              className="hint-input"
              type="text"
              placeholder={c.hintPlaceholder}
              value={hint}
              onChange={(e) => setHint(e.target.value)}
            />
          </div>

          <div className="hint-section">
            <label className="hint-label" htmlFor="model-select">
              {t.aiModel}
            </label>
            <select
              id="model-select"
              className="model-select"
              value={model}
              onChange={(e) => {
                setModel(e.target.value)
                chrome.storage.local.set({ selectedModel: e.target.value })
              }}
            >
              {MODELS.map(m => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
        </>
      )}
    </div>
  )
}
