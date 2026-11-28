/**
 * 2027 赛斯月度课每天的「出处」：对应《个人实相的本质》哪一章/哪一节，
 * 以及跳到赛斯网站（www.seth.org.cn）Mike 老师解读页的链接。
 *
 * 数据由 scripts/seth2027/parse.py 从课程文稿每天的「对应……」那一行生成，
 * 不要手改 seth2027-sources.json —— 改文稿后重跑脚本。
 * 只在服务端组件里用（JSON 约 60KB，别打进客户端包）。
 */
import sources from './seth2027-sources.json'
import { getSeth2027Course } from './seth2027'

export interface SethSourceLink {
  label: string
  url: string
}

export interface SethSource {
  /** 文稿原话，如「《个人实相的本质》第一章 · 第610节」 */
  text: string
  links: SethSourceLink[]
}

export function getSeth2027Source(systemKey: string, sequenceNumber: number): SethSource | null {
  const course = getSeth2027Course(systemKey)
  if (!course) return null
  const key = `${String(course.month).padStart(2, '0')}-${String(sequenceNumber).padStart(2, '0')}`
  return (sources as Record<string, SethSource>)[key] ?? null
}
