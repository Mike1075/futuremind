'use client'

import { useEffect, useState } from 'react'
import './daily.css'
import { AnimatePresence } from 'framer-motion'
import { ArrowLeft, Calendar, ChevronDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { CalendarView } from '@/components/seth365/CalendarView'
import { WallpaperCarousel } from '@/components/seth365/WallpaperCarousel'
import { DownloadSection } from '@/components/seth365/DownloadSection'
import { BatchDownloadModal } from '@/components/seth365/BatchDownloadModal'
import { LockedDateModal } from '@/components/seth365/LockedDateModal'
import { isDateUnlocked, getLatestUnlockedDate } from '@/lib/seth365/wallpaper'

export default function Seth365Page() {
  const router = useRouter()
  // 浏览器本地日期决定解锁日，避免静态生成时固定在构建日期。
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  useEffect(() => {
    let latest = getLatestUnlockedDate()
    setSelectedDate(latest)
    const refresh = () => {
      const next = getLatestUnlockedDate()
      const previous = latest?.toDateString()
      if (previous !== next?.toDateString()) {
        latest = next
        setSelectedDate(current => current?.toDateString() === previous ? next : current)
      }
    }
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  const [showCalendar, setShowCalendar] = useState(false)
  const [showBatchDownload, setShowBatchDownload] = useState(false)
  const [lockedDateInfo, setLockedDateInfo] = useState<{ date: Date; daysUntil: number } | null>(null)

  const today = new Date()

  // 处理日期选择
  const handleSelectDate = (date: Date) => {
    if (isDateUnlocked(date)) {
      setSelectedDate(date)
      setShowCalendar(false)
    } else {
      // 计算还要等多少天
      const checkDate = new Date(date)
      checkDate.setHours(0, 0, 0, 0)
      const todayNorm = new Date()
      todayNorm.setHours(0, 0, 0, 0)
      const daysUntil = Math.ceil((checkDate.getTime() - todayNorm.getTime()) / (1000 * 60 * 60 * 24))
      setLockedDateInfo({ date, daysUntil })
    }
  }

  return (
    <div className="seth-day">
      <nav className="sd-nav">
        <button onClick={() => router.push('/')}><ArrowLeft size={17}/>返回首页</button>
        <strong>赛斯<span>365</span></strong>
        <a href="#wallpapers">壁纸日历 <ChevronDown size={16}/></a>
      </nav>
      <DownloadSection />
      {selectedDate && <section className="sd-library" id="wallpapers">
        <div className="sd-library-head">
          <div><small>每日八张 · 中英双语</small><h2>壁纸日历</h2></div>
          <button aria-expanded={showCalendar} onClick={() => setShowCalendar(!showCalendar)}>
            <Calendar size={18}/>
            {selectedDate.toDateString() === today.toDateString() && '今天 · '}
            {selectedDate.getFullYear()} 年 {selectedDate.getMonth()+1} 月 {selectedDate.getDate()} 日
            <ChevronDown size={16}/>
          </button>
        </div>
        <p>点击日期回看往日壁纸。点一下牌背，翻开想看的那张。</p>
        {showCalendar && <CalendarView selectedDate={selectedDate} onSelectDate={handleSelectDate}/>}
        {isDateUnlocked(selectedDate) && (
          <WallpaperCarousel key={selectedDate.toDateString()} date={selectedDate}
            onOpenBatchDownload={() => setShowBatchDownload(true)} />
        )}
      </section>}

      {/* 批量下载弹窗 */}
      <AnimatePresence>
        {showBatchDownload && (
          <BatchDownloadModal onClose={() => setShowBatchDownload(false)} />
        )}
      </AnimatePresence>

      {/* 日期锁定提示弹窗 */}
      <AnimatePresence>
        {lockedDateInfo && (
          <LockedDateModal
            date={lockedDateInfo.date}
            daysUntil={lockedDateInfo.daysUntil}
            onClose={() => setLockedDateInfo(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
