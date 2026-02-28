// Side Panel을 action 클릭으로 열기
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(console.error)

// 우클릭 컨텍스트 메뉴 등록
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'add-image-to-list',
    title: '🏠 이미지를 수집목록에 추가',
    contexts: ['image'],
  })
})

// 컨텍스트 메뉴 클릭 핸들러
chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== 'add-image-to-list') return

  const imageUrl = info.srcUrl
  if (!imageUrl) return

  try {
    let imageData = imageUrl
    if (!imageUrl.startsWith('data:')) {
      imageData = await imageUrlToBase64(imageUrl)
    }

    const { appMode = 'interior' } = await chrome.storage.local.get('appMode')
    const name = appMode === 'fashion' ? '옷 이미지' : '가구 이미지'

    const product = {
      id: `product_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      image: imageData,
      price: null,
      source: 'context-menu',
      url: info.pageUrl || '',
      addedAt: Date.now(),
    }

    const { products = [] } = await chrome.storage.local.get('products')
    products.push(product)
    await chrome.storage.local.set({ products })
  } catch (err) {
    console.error('Context menu add failed:', err)
  }
})

// 이미지 URL을 base64로 변환
async function imageUrlToBase64(url) {
  try {
    const response = await fetch(url)
    const blob = await response.blob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return url // 변환 실패 시 원본 URL 반환
  }
}

// 메시지 리스너
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ADD_PRODUCT') {
    handleAddProduct(message.product).then(sendResponse)
    return true // 비동기 응답을 위해 true 반환
  }

  if (message.type === 'SIMULATE') {
    handleSimulate(message.data).then(sendResponse)
    return true
  }
})

async function handleAddProduct(product) {
  try {
    // 이미지 URL을 base64로 변환
    if (product.image && !product.image.startsWith('data:')) {
      product.image = await imageUrlToBase64(product.image)
    }

    // 기존 목록 가져오기
    const { products = [] } = await chrome.storage.local.get('products')

    // 중복 체크 (URL 기준)
    const isDuplicate = products.some(p => p.url === product.url)
    if (isDuplicate) {
      return { success: false, error: '이미 추가된 상품입니다' }
    }

    // 저장
    products.push(product)
    await chrome.storage.local.set({ products })
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

const API_BASE = 'http://localhost:3000'

// data:image/jpeg;base64,xxx → { data: 'xxx', mimeType: 'image/jpeg' }
function parseDataUrl(dataUrl) {
  const match = dataUrl.match(/^data:(.+?);base64,(.+)$/)
  if (!match) return null
  return { mimeType: match[1], data: match[2] }
}

async function handleSimulate({ roomImage, products, hint, furnitureName, model, mode }) {
  try {
    const room = parseDataUrl(roomImage)
    if (!room) return { success: false, error: '방 사진 형식이 올바르지 않습니다' }

    if (!products?.length) return { success: false, error: '가구가 없습니다' }

    // 모든 상품의 이미지를 base64로 변환
    const furnitureItems = []
    for (const product of products) {
      if (!product.image) continue

      let image
      if (product.image.startsWith('data:')) {
        image = parseDataUrl(product.image)
      } else {
        const proxyRes = await fetch(`${API_BASE}/api/proxy-image?url=${encodeURIComponent(product.image)}`)
        const proxyData = await proxyRes.json()
        if (!proxyRes.ok || !proxyData.data) continue
        image = { data: proxyData.data, mimeType: proxyData.mimeType }
      }

      if (image) {
        furnitureItems.push({
          name: product.name,
          hint: product.hint || '',
          image,
        })
      }
    }

    if (!furnitureItems.length) return { success: false, error: '가구 이미지를 처리할 수 없습니다' }

    const response = await fetch(`${API_BASE}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roomImage: room,
        furnitureItems,
        generalHint: hint || '',
        model: model || '',
        mode: mode || 'interior',
      }),
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      return { success: false, error: result.error || result.detail || '서버 오류' }
    }

    // 결과 이미지를 data URL로 변환 후 storage에 저장
    if (result.image) {
      const resultDataUrl = `data:${result.image.mimeType};base64,${result.image.data}`

      // 히스토리에 추가
      const { simulationHistory = [] } = await chrome.storage.local.get('simulationHistory')
      simulationHistory.push({
        id: Date.now().toString(),
        furnitureName: furnitureName || products[0]?.name || '가구',
        image: resultDataUrl,
        timestamp: Date.now(),
      })

      await chrome.storage.local.set({
        simulationHistory,
        currentRoomImage: resultDataUrl,
        lastResult: resultDataUrl,
      })
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}
