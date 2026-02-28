import { useRef, useState, useCallback } from 'react'

export default function ImageUpload({ onImageSelect, icon = '📷', text = '방 사진을 업로드하세요', hint = '클릭 또는 드래그 앤 드롭' }) {
  const fileInputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => onImageSelect(e.target.result)
    reader.readAsDataURL(file)
  }, [onImageSelect])

  const handleImageUrl = useCallback((url) => {
    if (!url) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      canvas.getContext('2d').drawImage(img, 0, 0)
      try {
        const base64 = canvas.toDataURL('image/png')
        onImageSelect(base64)
      } catch {
        // CORS 실패 시 프록시로 시도
        fetch(`http://localhost:3000/api/proxy-image?url=${encodeURIComponent(url)}`)
          .then(r => r.json())
          .then(data => {
            if (data.data) {
              onImageSelect(`data:${data.mimeType};base64,${data.data}`)
            }
          })
          .catch(() => {})
      }
    }
    img.onerror = () => {
      // 직접 로드 실패 시 프록시로 시도
      fetch(`http://localhost:3000/api/proxy-image?url=${encodeURIComponent(url)}`)
        .then(r => r.json())
        .then(data => {
          if (data.data) {
            onImageSelect(`data:${data.mimeType};base64,${data.data}`)
          }
        })
        .catch(() => {})
    }
    img.src = url
  }, [onImageSelect])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)

    // 1. 파일 드롭 (Finder 등)
    if (e.dataTransfer.files?.length > 0) {
      handleFile(e.dataTransfer.files[0])
      return
    }

    // 2. 웹 브라우저 이미지 드래그 — HTML에서 src 추출
    const html = e.dataTransfer.getData('text/html')
    if (html) {
      const match = html.match(/<img[^>]+src="([^"]+)"/)
      if (match?.[1]) {
        handleImageUrl(match[1])
        return
      }
    }

    // 3. URL 텍스트 드롭
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
    if (url && /^https?:\/\/.+/i.test(url)) {
      handleImageUrl(url)
    }
  }, [handleFile, handleImageUrl])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  return (
    <div
      className={`upload-zone ${isDragging ? 'dragging' : ''}`}
      onClick={() => fileInputRef.current?.click()}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div className="upload-icon">{icon}</div>
      <p className="upload-text">{text}</p>
      <p className="upload-hint">{hint}</p>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => handleFile(e.target.files[0])}
        hidden
      />
    </div>
  )
}
