// @ts-nocheck
'use client'

import { CourseSystem, CourseContent } from '@/lib/supabase/database.types'
import { MeditationCalendarView } from './MeditationCalendarView'
import { SETH2027_YEAR, getSeth2027Course, seth2027Subtitle } from '@/lib/courses/seth2027'

interface Seth2027CourseViewProps {
  courseSystem: CourseSystem
  contents: CourseContent[]
  completionMap: Map<string, boolean>
  scoreMap: Map<string, number>
  bypassScoreCheck?: boolean
  systemKey: string
}

// HSL → Hex 转换
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

// 七脉轮彩虹渐变（红→橙→黄→绿→蓝→紫→品红），与 2026 年各月日历风格一致
const RAINBOW_COLORS = Array.from({ length: 31 }, (_, i) => {
  const hue = (i / 30) * 330
  const lFrom = (hue > 45 && hue < 85) ? 43 : 50
  return {
    from: hslToHex(hue, 100, lFrom),
    to: hslToHex(hue, 100, lFrom + 17)
  }
})

/**
 * 2027 年赛斯《个人实相的本质》月度冥想课程 —— 12 个月共用的日历视图。
 * 月份、主题、配色都来自 lib/courses/seth2027.ts。
 */
export function Seth2027CourseView({
  courseSystem,
  contents,
  completionMap,
  scoreMap,
  bypassScoreCheck = false,
  systemKey
}: Seth2027CourseViewProps) {
  const course = getSeth2027Course(systemKey)
  if (!course) return null

  const monthlyMessage = courseSystem?.structure_config?.monthly_message

  return (
    <MeditationCalendarView
      courseSystem={courseSystem}
      contents={contents}
      completionMap={completionMap}
      scoreMap={scoreMap}
      bypassDateCheck={bypassScoreCheck}
      year={SETH2027_YEAR}
      month={course.month}
      systemKey={systemKey}
      colors={RAINBOW_COLORS}
      titleGradient={course.titleGradient}
      subtitle={seth2027Subtitle(course)}
      headerExtra={monthlyMessage ? (
        <details className="mt-5 max-w-2xl mx-auto text-left bg-white/5 backdrop-blur-xl border border-white/20 rounded-2xl">
          <summary className="cursor-pointer select-none px-5 py-3 text-sm text-amber-300/90 font-medium">
            Mike 老师的月度寄语
          </summary>
          <div className="px-5 pb-5 text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
            {monthlyMessage}
          </div>
        </details>
      ) : null}
    />
  )
}
