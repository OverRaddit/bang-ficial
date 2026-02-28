import './content-style.css'

// 사이트별 상품 정보 추출 셀렉터
const SITE_SELECTORS = {
  'ohou.se': {
    name: '[class*="product-name"], .production_item_title, h1',
    price: '[class*="price"] [class*="number"], .production_item_price .number',
    image: '[class*="product-image"] img, .production_item_image img',
  },
  'coupang.com': {
    name: '.prod-buy-header__title, h1.prod-buy-header__title',
    price: '.total-price strong, .prod-sale-price .total-price',
    image: '.prod-image__detail img, #repImageContainer img',
  },
  'ikea.com': {
    name: '.pip-header-section__title--big, [class*="productName"]',
    price: '.pip-price__integer, [class*="price"] span',
    image: '.pip-image img, [class*="productImage"] img',
  },
}

function getOGMeta(property) {
  const el = document.querySelector(`meta[property="og:${property}"], meta[name="og:${property}"]`)
  return el?.content || null
}

function detectSite() {
  const host = location.hostname
  for (const domain of Object.keys(SITE_SELECTORS)) {
    if (host.includes(domain)) return domain
  }
  return null
}

function extractPrice(text) {
  if (!text) return null
  const cleaned = text.replace(/[^0-9]/g, '')
  return cleaned ? parseInt(cleaned, 10) : null
}

function extractProduct() {
  const site = detectSite()

  // OG 메타태그 기본값
  let name = getOGMeta('title') || document.title
  let price = null
  let imageUrl = getOGMeta('image')
  const url = location.href

  // 사이트별 셀렉터로 보강
  if (site && SITE_SELECTORS[site]) {
    const selectors = SITE_SELECTORS[site]

    const nameEl = document.querySelector(selectors.name)
    if (nameEl) name = nameEl.textContent.trim()

    // 가격 추출 비활성화 — 사이트 DOM 변경으로 정확도 낮음
    // const priceEl = document.querySelector(selectors.price)
    // if (priceEl) price = extractPrice(priceEl.textContent)

    if (!imageUrl) {
      const imgEl = document.querySelector(selectors.image)
      if (imgEl) imageUrl = imgEl.src
    }
  }

  if (!imageUrl) return null

  return {
    id: `product_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name?.slice(0, 80) || '상품명 없음',
    price,
    image: imageUrl, // URL 그대로 저장 (시뮬레이션 시 백엔드 프록시로 변환)
    url,
    source: site || location.hostname,
    addedAt: Date.now(),
  }
}

// 플로팅 버튼 생성
function createFloatingButton() {
  if (document.getElementById('bangpisyel-fab')) return

  const btn = document.createElement('button')
  btn.id = 'bangpisyel-fab'
  btn.textContent = '🏠 내방에 추가'
  btn.addEventListener('click', handleAddProduct)
  document.body.appendChild(btn)
}

// 토스트 알림
function showToast(message, isError = false) {
  const existing = document.getElementById('bangpisyel-toast')
  if (existing) existing.remove()

  const toast = document.createElement('div')
  toast.id = 'bangpisyel-toast'
  toast.textContent = message
  if (isError) toast.classList.add('error')
  document.body.appendChild(toast)

  requestAnimationFrame(() => toast.classList.add('show'))
  setTimeout(() => {
    toast.classList.remove('show')
    setTimeout(() => toast.remove(), 300)
  }, 2500)
}

// 상품 추가 핸들러
async function handleAddProduct() {
  const product = extractProduct()
  if (!product) {
    showToast('상품 정보를 찾을 수 없습니다', true)
    return
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'ADD_PRODUCT',
      product,
    })

    if (response?.success) {
      showToast(`"${product.name}" 추가 완료!`)
    } else {
      showToast(response?.error || '추가 실패', true)
    }
  } catch (err) {
    console.error('[방피셜] sendMessage error:', err)
    showToast(`오류: ${err.message || '확장 프로그램을 새로고침 해주세요'}`, true)
  }
}

// 페이지 로드 후 버튼 생성
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createFloatingButton)
} else {
  createFloatingButton()
}
