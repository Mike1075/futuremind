/**
 * 2027 年公益陪伴课：赛斯《个人实相的本质》12 个月度冥想课程的统一配置。
 *
 * 12 门课共用一个视图组件（Seth2027CourseView）和同一套日期解锁规则：
 * system_key = seth2027_01 … seth2027_12，第 N 天 = 2027 年该月 N 日。
 * 新增/调整月份只改这里，不用再像 2026 年那样每月复制一个组件。
 */

export const SETH2027_YEAR = 2027
export const SETH2027_PREFIX = 'seth2027_'

export interface Seth2027Course {
  month: number // 1-12
  /** 月主题（短），如「实相的画布」 */
  theme: string
  /** 月主题副句，如「你创造了你的世界」 */
  tagline: string
  /** 标题渐变（Tailwind 类） */
  titleGradient: string
  /** 门户卡片渐变 + 边框（Tailwind 类） */
  cardGradient: string
  /** 门户卡片炫彩边框色 */
  borderColor: string
}

const MONTH_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']

const COURSES: Seth2027Course[] = [
  { month: 1, theme: '实相的画布', tagline: '你创造了你的世界', titleGradient: 'from-amber-300 via-orange-400 to-rose-400', cardGradient: 'from-amber-500/20 to-rose-500/20 border-amber-400/30', borderColor: 'rgba(251, 191, 36, 0.4)' },
  { month: 2, theme: '信念的家具', tagline: '拆穿隐形假设', titleGradient: 'from-sky-300 via-indigo-400 to-violet-400', cardGradient: 'from-sky-500/20 to-violet-500/20 border-sky-400/30', borderColor: 'rgba(56, 189, 248, 0.4)' },
  { month: 3, theme: '情绪的真相', tagline: '停止和感受打仗', titleGradient: 'from-teal-300 via-cyan-400 to-blue-400', cardGradient: 'from-teal-500/20 to-blue-500/20 border-teal-400/30', borderColor: 'rgba(45, 212, 191, 0.4)' },
  { month: 4, theme: '活生生的血肉', tagline: '你的身体是活雕塑', titleGradient: 'from-lime-300 via-emerald-400 to-teal-400', cardGradient: 'from-lime-500/20 to-emerald-500/20 border-emerald-400/30', borderColor: 'rgba(52, 211, 153, 0.4)' },
  { month: 5, theme: '恩宠与无罪', tagline: '卸下人为罪恶感', titleGradient: 'from-pink-300 via-rose-300 to-amber-300', cardGradient: 'from-pink-500/20 to-amber-500/20 border-pink-400/30', borderColor: 'rgba(244, 114, 182, 0.4)' },
  { month: 6, theme: '信念的气候', tagline: '走出集体催眠', titleGradient: 'from-cyan-300 via-sky-400 to-indigo-400', cardGradient: 'from-cyan-500/20 to-indigo-500/20 border-cyan-400/30', borderColor: 'rgba(34, 211, 238, 0.4)' },
  { month: 7, theme: '当下是威力之点', tagline: '此刻改写过去与未来', titleGradient: 'from-yellow-300 via-amber-400 to-red-400', cardGradient: 'from-yellow-500/20 to-red-500/20 border-yellow-400/30', borderColor: 'rgba(250, 204, 21, 0.4)' },
  { month: 8, theme: '自然催眠术', tagline: '成为自己的催眠师', titleGradient: 'from-violet-300 via-purple-400 to-fuchsia-400', cardGradient: 'from-violet-500/20 to-fuchsia-500/20 border-violet-400/30', borderColor: 'rgba(167, 139, 250, 0.4)' },
  { month: 9, theme: '内在风暴与外在天气', tagline: '身心与大地的共振', titleGradient: 'from-orange-300 via-amber-400 to-lime-400', cardGradient: 'from-orange-500/20 to-lime-500/20 border-orange-400/30', borderColor: 'rgba(251, 146, 60, 0.4)' },
  { month: 10, theme: '梦境实验室', tagline: '打通清醒与睡眠的边界', titleGradient: 'from-indigo-300 via-blue-400 to-purple-400', cardGradient: 'from-indigo-500/20 to-purple-500/20 border-indigo-400/30', borderColor: 'rgba(129, 140, 248, 0.4)' },
  { month: 11, theme: '可能的你与同时性', tagline: '开启无限分叉路', titleGradient: 'from-fuchsia-300 via-pink-400 to-orange-300', cardGradient: 'from-fuchsia-500/20 to-orange-500/20 border-fuchsia-400/30', borderColor: 'rgba(232, 121, 249, 0.4)' },
  { month: 12, theme: '彻底的肯定', tagline: '我的人生属于我，由我塑造', titleGradient: 'from-yellow-200 via-amber-300 to-emerald-300', cardGradient: 'from-yellow-500/20 to-emerald-500/20 border-yellow-400/30', borderColor: 'rgba(253, 224, 71, 0.4)' },
]

export function seth2027Key(month: number): string {
  return `${SETH2027_PREFIX}${String(month).padStart(2, '0')}`
}

/** 全部 12 个 system_key */
export const SETH2027_KEYS: string[] = COURSES.map(c => seth2027Key(c.month))

/** 是 2027 赛斯月度课就返回配置，否则 null */
export function getSeth2027Course(systemKey: string | null | undefined): Seth2027Course | null {
  if (!systemKey || !systemKey.startsWith(SETH2027_PREFIX)) return null
  const m = /^seth2027_(0[1-9]|1[0-2])$/.exec(systemKey)
  if (!m) return null
  return COURSES[parseInt(m[1], 10) - 1]
}

export function isSeth2027Course(systemKey: string | null | undefined): boolean {
  return getSeth2027Course(systemKey) !== null
}

/** 日历页副标题 */
export function seth2027Subtitle(course: Seth2027Course): string {
  return `赛斯《个人实相的本质》${MONTH_CN[course.month - 1]}月主题：${course.theme}——${course.tagline}`
}

/** 第 N 天对应的日历日期（本地时区的 0 点） */
export function seth2027CourseDate(course: Seth2027Course, sequenceNumber: number): Date {
  return new Date(SETH2027_YEAR, course.month - 1, sequenceNumber)
}
