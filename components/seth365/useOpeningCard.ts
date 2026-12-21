'use client'

import { useEffect, useRef } from 'react'
import { playFlipSound } from '@/lib/seth365/sound'

// Wait for the face and the visible deck. A click always takes priority.
export function useOpeningCard(url: string, setOpen: (open: boolean) => void) {
  const deck = useRef<HTMLDivElement>(null)
  const handled = useRef(false)
  useEffect(() => {
    const el = deck.current
    if (!el || !url || handled.current) return
    let timer: number | undefined
    let visible = false
    let ready = false
    let disposed = false
    const schedule = () => {
      window.clearTimeout(timer)
      if (disposed || handled.current || !ready || !visible || document.hidden) return
      timer = window.setTimeout(() => {
        if (handled.current || disposed || document.hidden) return
        handled.current = true
        setOpen(true)
        playFlipSound()
      }, 450)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    observer.observe(el)
    document.addEventListener('visibilitychange', schedule)
    const image = new Image()
    image.onload = () => { ready = true; schedule() }
    image.src = url
    return () => {
      disposed = true
      image.onload = null
      observer.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      window.clearTimeout(timer)
    }
  }, [url, setOpen])
  return { ref: deck, onClickCapture: () => { handled.current = true } }
}
