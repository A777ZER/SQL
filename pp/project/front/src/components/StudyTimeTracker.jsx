
import { useEffect, useRef } from 'react'
import { useAuth } from '../AuthContext'
import { studyTimeAPI } from '../services/api'

function StudyTimeTracker() {
  const { user, loading } = useAuth()
  const secondsRef = useRef(0)
  const sendingRef = useRef(false)

  useEffect(() => {
    if (loading || !user) return

    let active = true

    async function sendTime() {
      if (!active || sendingRef.current || secondsRef.current === 0) {
        return
      }

      sendingRef.current = true
      const amount = Math.min(secondsRef.current, 60)

      try {
        await studyTimeAPI.add(amount)
        secondsRef.current -= amount
      } catch (error) {
        console.error('Ошибка сохранения времени:', error)
      } finally {
        sendingRef.current = false
      }
    }

    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return

      secondsRef.current += 1

      if (secondsRef.current >= 60) {
        sendTime()
      }
    }, 1000)

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        sendTime()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      active = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [user, loading])

  return null
}

export default StudyTimeTracker
