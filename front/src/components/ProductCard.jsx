import './ProductCard.css'

function formatPrice(price, t) {
  if (price == null) return t.noPrice
  return price.toLocaleString(t.localeCode) + t.currency
}

function getSourceLabel(source) {
  const labels = {
    'ohou.se': '오늘의집',
    'coupang.com': '쿠팡',
    'ikea.com': 'IKEA',
  }
  return labels[source] || source
}

export default function ProductCard({ product, onDelete, onHintChange, onApply, applyingId, mode, t }) {
  const isThisApplying = applyingId === product.id
  const isOtherApplying = applyingId != null && applyingId !== product.id

  return (
    <div className="product-card">
      <div className="product-card-top">
        <div className="product-thumb">
          <img src={product.image} alt={product.name} />
        </div>
        <div className="product-info">
          <p className="product-name">{product.name}</p>
          <p className="product-price">{formatPrice(product.price, t)}</p>
          <span className="product-source">{getSourceLabel(product.source)}</span>
        </div>
        <button
          className="product-delete"
          onClick={() => onDelete(product.id)}
          title={t.delete}
        >
          ✕
        </button>
      </div>
      <div className="product-hint-row">
        <input
          className="product-hint-input"
          type="text"
          placeholder={mode?.product?.hintPlaceholder || ''}
          defaultValue={product.hint || ''}
          onBlur={(e) => onHintChange(product.id, e.target.value)}
        />
        <button
          className="product-apply-btn"
          onClick={() => onApply(product)}
          disabled={isThisApplying || isOtherApplying || product.applied}
        >
          {isThisApplying ? (
            <span className="apply-spinner" />
          ) : product.applied ? (
            '✓'
          ) : (
            t.apply
          )}
        </button>
      </div>
    </div>
  )
}
