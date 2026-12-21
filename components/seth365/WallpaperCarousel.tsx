'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  Maximize2,
  X,
} from 'lucide-react'
import {
  Wallpaper,
  getWallpapersForDate,
  getWallpaperUrl,
  getDisplayName,
  filterWallpapers,
  Language,
  Orientation,
  formatDate,
  downloadWallpaperAsJpeg
} from '@/lib/seth365/wallpaper'
import { useOpeningCard } from './useOpeningCard'
import { playFlipSound } from '@/lib/seth365/sound'

interface WallpaperCarouselProps {
  date: Date
  onOpenBatchDownload: () => void
}

type FilterType = 'all' | 'chinese' | 'english' | 'portrait' | 'landscape'

export function WallpaperCarousel({ date, onOpenBatchDownload }: WallpaperCarouselProps) {
  const allWallpapers = getWallpapersForDate(date)
  const [filter, setFilter] = useState<FilterType>('all')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [imageError, setImageError] = useState<Record<string, boolean>>({})
  // 当前这张牌是否已翻开；false 时主图和缩略图都显示当月牌背
  const [isRevealed, setIsRevealed] = useState(false)
  const [backError, setBackError] = useState(false)

  // 根据筛选条件获取壁纸列表
  const getFilteredWallpapers = useCallback(() => {
    let language: Language | undefined
    let orientation: Orientation | undefined

    switch (filter) {
      case 'chinese':
        language = 'C'
        break
      case 'english':
        language = 'E'
        break
      case 'portrait':
        orientation = 'S'
        break
      case 'landscape':
        orientation = 'H'
        break
    }

    return filterWallpapers(allWallpapers, language, orientation)
  }, [allWallpapers, filter])

  const wallpapers = getFilteredWallpapers()
  const currentWallpaper = wallpapers[currentIndex]
  const opening = useOpeningCard(currentWallpaper ? getWallpaperUrl(currentWallpaper) : "", setIsRevealed)
  // 没翻开的牌一律显示当月牌背
  const backUrl = `/seth365/backs/month_${String(date.getMonth() + 1).padStart(2, '0')}.webp`
  const backAlt = `${date.getMonth() + 1}月牌背`

  // 切换时重置索引，并清掉上一批筛选留下的加载失败标记
  useEffect(() => {
    setCurrentIndex(0)
    setIsRevealed(false)
    setIsPlaying(false)
    setIsFullscreen(false)
    setImageError({})
    setBackError(false)
  }, [filter, date])

  // 自动轮播
  useEffect(() => {
    if (!isPlaying || wallpapers.length <= 1) return

    const timer = setInterval(() => {
      setIsRevealed(true)
      setCurrentIndex((prev) => (prev + 1) % wallpapers.length)
    }, 5000) // 5秒切换

    return () => clearInterval(timer)
  }, [isPlaying, wallpapers.length])

  const goToPrev = () => {
    playFlipSound()
    setIsRevealed(true)
    setCurrentIndex((prev) => (prev - 1 + wallpapers.length) % wallpapers.length)
  }

  const goToNext = () => {
    playFlipSound()
    setIsRevealed(true)
    setCurrentIndex((prev) => (prev + 1) % wallpapers.length)
  }

  const handleDownload = async (wallpaper: Wallpaper) => {
    const baseFileName = `赛斯365_${formatDate(wallpaper.date)}_${getDisplayName(wallpaper)}`
    await downloadWallpaperAsJpeg(wallpaper, baseFileName)
  }

  const handleDownloadAll = async () => {
    for (const wallpaper of wallpapers) {
      await handleDownload(wallpaper)
      // 延迟避免浏览器阻止
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'chinese', label: '中文' },
    { key: 'english', label: '英文' },
    { key: 'portrait', label: '竖版' },
    { key: 'landscape', label: '横版' }
  ]

  if (!currentWallpaper) {
    return (
      <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 p-8 text-center">
        <p className="text-gray-400">暂无壁纸</p>
      </div>
    )
  }

  return (
    <>
      <motion.div {...opening}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 overflow-hidden"
      >
        {/* 日期标题 */}
        <div className="p-4 border-b border-white/10">
          <h3 className="text-xl font-bold text-white text-center">
            {formatDate(date)} 的壁纸
          </h3>
        </div>

        {/* 筛选标签 */}
        <div className="flex flex-wrap justify-center gap-2 p-4 border-b border-white/10">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full text-sm transition-all ${
                filter === f.key
                  ? 'bg-purple-600 text-white'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 轮播主体 */}
        <div className="relative">
          {/* 图片容器 */}
          <div className="relative aspect-[3/4] md:aspect-video bg-black/50 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${filter}-${isRevealed ? 'front' : 'back'}-${currentIndex}`}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                {!isRevealed ? (
                  // 主图停在牌背时，点一下就翻开当前这张
                  <button
                    type="button"
                    onClick={() => { playFlipSound(); setIsRevealed(true) }}
                    aria-label={`翻开${getDisplayName(currentWallpaper)}`}
                    className="relative h-full w-full flex items-center justify-center"
                  >
                    {backError ? (
                      <span className="text-sm text-gray-400">牌背加载失败，点击翻开当前壁纸</span>
                    ) : (
                      <Image
                        unoptimized
                        src={backUrl}
                        alt={backAlt}
                        fill
                        className="object-contain"
                        onError={() => setBackError(true)}
                        priority
                      />
                    )}
                  </button>
                ) : imageError[getWallpaperUrl(currentWallpaper)] ? (
                  <div className="text-center text-gray-400">
                    <p>图片加载失败</p>
                    <p className="text-sm mt-2">请稍后重试，或点下方小牌切换</p>
                  </div>
                ) : (
                  <button type="button" aria-label="收回当前壁纸" className="relative h-full w-full"
                    onClick={() => { playFlipSound(); setIsPlaying(false); setIsRevealed(false) }}>
                  <Image
                    unoptimized
                    src={getWallpaperUrl(currentWallpaper)}
                    alt={getDisplayName(currentWallpaper)}
                    fill
                    className="object-contain"
                    onError={() => setImageError((prev) => ({ ...prev, [getWallpaperUrl(currentWallpaper)]: true }))}
                    priority
                  />
                  </button>
                )}
              </motion.div>
            </AnimatePresence>

            {/* 左右切换按钮 */}
            {wallpapers.length > 1 && (
              <>
                <button
                  onClick={goToPrev}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-6 h-6 text-white" />
                </button>
                <button
                  onClick={goToNext}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-6 h-6 text-white" />
                </button>
              </>
            )}

            {/* 全屏按钮 */}
            <button
              disabled={!isRevealed} hidden={!isRevealed}
              onClick={() => setIsFullscreen(true)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center transition-colors"
            >
              <Maximize2 className="w-5 h-5 text-white" />
            </button>

            {/* 播放/暂停按钮 */}
            {wallpapers.length > 1 && (
              <button
                onClick={() => { setIsRevealed(true); setIsPlaying(!isPlaying) }}
                className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 text-white" />
                ) : (
                  <Play className="w-5 h-5 text-white" />
                )}
              </button>
            )}

            {/* 图片信息 */}
            <div className="absolute bottom-4 left-4 bg-black/50 rounded-lg px-3 py-1.5">
              <span className="text-white text-sm">
                {isRevealed ? getDisplayName(currentWallpaper) : '点击翻开'} ({currentIndex + 1}/{wallpapers.length})
              </span>
            </div>
          </div>
        </div>

        {/* 缩略图导航 */}
        <div className="flex gap-2 p-4 overflow-x-auto">
          {wallpapers.map((wallpaper, index) => {
            // 只有当前这张翻开时显示牌面，其余永远是当月牌背
            const isOpen = index === currentIndex && isRevealed
            return (
              <button
                key={`${wallpaper.language}${wallpaper.orientation}${wallpaper.index}`}
                aria-pressed={isOpen}
                aria-label={isOpen ? `收回${getDisplayName(wallpaper)}` : `翻开${getDisplayName(wallpaper)}`}
                onClick={() => {
                  playFlipSound()
                  setIsPlaying(false)
                  if (index === currentIndex) {
                    // 选中的牌再点一次收回成牌背；牌背再点一次重新翻开
                    setIsRevealed((prev) => !prev)
                  } else {
                    setCurrentIndex(index)
                    setIsRevealed(true)
                  }
                }}
                className={`relative flex-shrink-0 w-16 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                  index === currentIndex
                    ? 'border-purple-500 scale-105'
                    : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <Image
                  key={isOpen ? 'front' : 'back'}
                  unoptimized
                  src={isOpen ? getWallpaperUrl(wallpaper) : backUrl}
                  alt={isOpen ? getDisplayName(wallpaper) : backAlt}
                  fill
                  className="object-cover"
                />
              </button>
            )
          })}
        </div>

        {/* 操作按钮 */}
        <div className="flex flex-wrap justify-center gap-3 p-4 border-t border-white/10">
          <button
            disabled={!isRevealed} style={{ opacity: isRevealed ? 1 : 0.45 }}
            onClick={() => handleDownload(currentWallpaper)}
            className="btn-stardust px-6 py-2 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            下载当前
          </button>
          <button
            onClick={onOpenBatchDownload}
            className="btn-stardust px-6 py-2 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            批量下载
          </button>
        </div>
      </motion.div>

      {/* 全屏预览 */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex items-center justify-center"
            onClick={() => setIsFullscreen(false)}
          >
            <button
              onClick={() => setIsFullscreen(false)}
              className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-10"
            >
              <X className="w-6 h-6 text-white" />
            </button>

            <Image
              unoptimized
              src={isRevealed ? getWallpaperUrl(currentWallpaper) : backUrl}
              alt={isRevealed ? getDisplayName(currentWallpaper) : backAlt}
              fill
              className="object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            {/* 全屏模式下的切换按钮 */}
            {wallpapers.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    goToPrev()
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-8 h-8 text-white" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    goToNext()
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-8 h-8 text-white" />
                </button>
              </>
            )}

            {/* 图片信息 */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/50 rounded-lg px-4 py-2">
              <span className="text-white">
                {formatDate(currentWallpaper.date)} - {isRevealed ? getDisplayName(currentWallpaper) : '点击翻开'} ({currentIndex + 1}/{wallpapers.length})
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
