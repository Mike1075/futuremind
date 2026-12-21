import { Metadata } from 'next'

export const metadata: Metadata = {
  title: '赛斯365 · 每日一牌｜2027 日历壁纸与客户端下载',
  description: '翻开今日一牌，预览十二月令牌背，按日期保存中英文壁纸，下载安卓、iOS、Windows 和 macOS 客户端。'
}

export default function Seth365Layout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  )
}
