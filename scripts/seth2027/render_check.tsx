import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'fs'
import { formatCourseText } from '../../lib/utils/text-formatter'
import { getSeth2027Source } from '../../lib/courses/seth2027-source'
import { getSeth2027Course, seth2027CourseDate, SETH2027_KEYS, seth2027Key } from '../../lib/courses/seth2027'
const months = JSON.parse(fs.readFileSync(new URL('./out/days.json', import.meta.url), 'utf8'))
let bad = 0, n = 0, noSrc = 0
const strip = (h: string) => h.replace(/<[^>]+>/g, '')
for (const mo of months) for (const d of mo.days) {
  n++
  for (const f of ['original_text', 'deep_interpretation', 'meditation_guide', 'life_practice']) {
    const html = renderToStaticMarkup(<>{formatCourseText(d[f], f === 'deep_interpretation' ? { addBorderToAll: true } : {})}</>)
    const text = strip(html)
    const issues = []
    if (text.includes('**')) issues.push('残留**')
    if (/(^|\s)&gt;\s/.test(text)) issues.push('残留>')
    if (/^\s*[*#]\s/m.test(text)) issues.push('残留*或#')
    if (text.replace(/\s/g, '').length < d[f].replace(/[\s*>#-]/g, '').length * 0.95) issues.push('丢字')
    if (issues.length) { bad++; if (bad <= 12) console.log(d.date, f, issues.join(','), '|', (text.match(/.{0,25}(\*\*|&gt;).{0,25}/) || [''])[0]) }
  }
  const key = seth2027Key(d.month)
  const src = getSeth2027Source(key, d.day)
  if (!src || !src.links.length || src.text !== d.source_raw) noSrc++
  const cd = seth2027CourseDate(getSeth2027Course(key)!, d.day)
  const iso = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}-${String(cd.getDate()).padStart(2, '0')}`
  if (iso !== d.date) { bad++; console.log('日期不符', d.date, iso) }
}
console.log('天数', n, '排版问题', bad, '出处缺失', noSrc, 'keys', SETH2027_KEYS.length)
console.log('非法key', [getSeth2027Course('seth2027_13'), getSeth2027Course('seth2027_00'), getSeth2027Course('seth2027_1'), getSeth2027Course('energy_alchemy'), getSeth2027Source('energy_alchemy', 1)])
const d = months[0].days[0]
console.log(strip(renderToStaticMarkup(<>{formatCourseText(d.deep_interpretation)}</>)).slice(0, 200))
console.log(renderToStaticMarkup(<>{formatCourseText(months[0].days[30].deep_interpretation)}</>).slice(0, 400))
