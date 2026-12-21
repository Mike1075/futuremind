let audio: HTMLAudioElement | null = null

export function playFlipSound() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return
  try {
    if (!audio) {
      audio = new Audio('/seth365/sounds/flip_card.wav')
      audio.preload = 'auto'
      audio.volume = 0.7
    }
    audio.currentTime = 0
    void audio.play().catch(() => {})
  } catch {
    // 浏览器限制自动播放或设备静音时忽略错误
  }
}
