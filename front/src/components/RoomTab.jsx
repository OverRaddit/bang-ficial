import { useState, useEffect } from 'react'
import ImageUpload from './ImageUpload.jsx'
import './RoomTab.css'

export default function RoomTab({ onNext, mode }) {
  const [roomImage, setRoomImage] = useState(null)

  useEffect(() => {
    chrome.storage.local.get('roomImage', (data) => {
      if (data.roomImage) setRoomImage(data.roomImage)
    })
  }, [])

  const handleImageSelect = (base64) => {
    setRoomImage(base64)
    chrome.storage.local.set({ roomImage: base64 })
  }

  const handleRemove = () => {
    setRoomImage(null)
    chrome.storage.local.remove('roomImage')
  }

  const c = mode.room

  return (
    <div className="room-tab">
      {roomImage ? (
        <div className="room-preview">
          <img src={roomImage} alt={c.alt} className="room-image" />
          <div className="room-actions">
            <button className="btn btn-outline" onClick={handleRemove}>
              {c.changeBtn}
            </button>
            <button className="btn btn-primary" onClick={onNext}>
              {c.nextBtn}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="room-guide">
            <h2>{c.step}</h2>
            <p>{c.guide}</p>
          </div>
          <ImageUpload
            onImageSelect={handleImageSelect}
            icon={c.uploadIcon}
            text={c.uploadText}
          />
        </>
      )}
    </div>
  )
}
