'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Smartphone, Monitor, Apple, Laptop, Download, ChevronLeft, ChevronRight,
  AlertCircle, Copy, Check, CloudDownload, RotateCw, ArrowUpRight } from 'lucide-react'
import { getLatestUnlockedDate, getWallpaperUrl } from '@/lib/seth365/wallpaper'
import { useOpeningCard } from './useOpeningCard'
import { playFlipSound } from '@/lib/seth365/sound'
import Image from 'next/image'

// 检测是否在微信浏览器中
const isWeChatBrowser = () => {
  if (typeof window === 'undefined') return false
  const ua = navigator.userAgent.toLowerCase()
  return ua.includes('micromessenger')
}

type Platform = 'android' | 'windows' | 'ios' | 'macos'

interface DownloadData {
  platform: string
  version: string
  download_url: string | null
  release_notes: string | null
  updated_at: string
}

const platforms = {
  android: { label: '安卓', icon: Smartphone, format: 'APK', tip: '支持定时更换桌面与锁屏壁纸，具体功能取决于机型。' },
  ios: { label: 'iOS', icon: Apple, format: 'App Store', tip: '适用于 iPhone 和 iPad，可用「快捷指令」自动换壁纸。' },
  windows: { label: 'Windows', icon: Monitor, format: 'ZIP', tip: '解压后运行 Seth365.exe，可设置桌面壁纸切换时间。' },
  macos: { label: 'macOS', icon: Laptop, format: 'DMG', tip: '可手动设为桌面，支持菜单栏控制和后台定时切换。' },
}

const themes = ['象牙棉纸','胡桃黄铜','宋瓷天青','暖玉陶脂','晨曦贝母','祖母绿绒',
  '盛夏炽金','暗夜星穹','青岚云影','秘境琉璃','玉翠鎏金','黑曜流金']

function DeckPreview() {
  const [index, setIndex] = useState(11)
  const [face, setFace] = useState('')
  const [open, setOpen] = useState(false)
  const opening = useOpeningCard(face, setOpen)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let day = ''
    const refresh = () => {
      const date = getLatestUnlockedDate()
      if (!date || day === date.toDateString()) return
      day = date.toDateString()
      setOpen(false)
      setFailed(false)
      setIndex(date.getMonth())
      setFace(getWallpaperUrl({date, language:'C', orientation:'S', index:1}))
    }
    refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  function change(step: number) {
    setOpen(false)
    setFailed(false)
    setIndex(i => (i + step + 12) % 12)
  }
  return (
    <section {...opening} className="sd-stage" aria-label="十二月令牌背预览">
      <div className="sd-fan">
        <div className="sd-orbit" aria-hidden="true"><i>✧</i><i>✦</i><i>✧</i></div>
        {[-1,1,0].map(offset => {
          const month = (index + offset + 12) % 12
          const title = (month+1) + '月 · ' + themes[month]
          return (
            <button className={'sd-card sd-pos'+(offset+1)} key={offset}
              aria-label={offset ? '查看'+title : open ? '查看牌背' : '翻开今日壁纸'}
              onClick={() => { if (offset) { change(offset) } else { playFlipSound(); setOpen(!open) } }}>
              <span className={offset === 0 && open ? 'sd-turn' : ''}>
                <Image src={'/seth365/backs/month_'+String(month+1).padStart(2,'0')+'.webp'}
                  alt={title} width={941} height={1672} unoptimized priority={offset===0}/>
                {offset===0 && face && !failed && <Image className="sd-face" src={face}
                  alt="今日中文竖版壁纸" width={941} height={1672} unoptimized onError={()=>setFailed(true)}/>}
                {offset===0 && failed && <b className="sd-face">今日壁纸暂未加载<br/>点击返回</b>}
              </span>
            </button>
          )
        })}
      </div>
      <div className="sd-control">
        <button aria-label="上一款牌背" onClick={()=>change(-1)}><ChevronLeft size={18}/></button>
        <div aria-live="polite">{open ? '今日壁纸' : (index+1)+'月 · '+themes[index]}</div>
        <button aria-label="下一款牌背" onClick={()=>change(1)}><ChevronRight size={18}/></button>
      </div>
      <button className="sd-flip" onClick={() => { playFlipSound(); setOpen(!open) }}><RotateCw size={14}/>{open?'翻回牌背':'翻开今日一牌'}</button>
    </section>
  )
}

const androidInstructions = {
  title: 'Android 安装使用说明',
  sections: [
    {
      title: '1. 下载安装',
      steps: [
        '点击上方"下载"按钮下载 APK 文件',
        '下载完成后，点击通知栏中的下载完成提示',
        '如果提示"不允许安装未知应用"，请点击"设置"并开启权限',
        '返回后继续安装即可',
        '老用户直接覆盖安装即可，无需卸载旧版（2.0 新版统一从 2026 年 12 月起收录，如有喜欢的 2026 年 1–11 月壁纸请先保存至相册）'
      ]
    },
    {
      title: '2. 授予权限',
      steps: [
        '首次打开应用时，需要授予"设置壁纸"权限',
        '如果开启自动切换，可能需要授予"后台运行"权限',
        '部分手机需要在设置中关闭"省电模式"以保证后台运行'
      ]
    },
    {
      title: '3. 检查更新',
      steps: [
        '打开应用后，点击底部「设置」页签',
        '点击「检查更新」',
        '如有新版本会提示下载更新'
      ]
    },
    {
      title: '4. 不同手机品牌特殊设置',
      brands: [
        {
          name: '小米/Redmi (MIUI)',
          steps: [
            '设置 → 应用设置 → 应用管理 → 找到 Seth365',
            '开启"自启动"权限',
            '省电策略选择"无限制"',
            '锁定后台：在多任务界面下拉应用卡片锁定'
          ]
        },
        {
          name: '华为/荣耀 (EMUI/HarmonyOS)',
          steps: [
            '设置 → 应用和服务 → 应用启动管理',
            '找到 Seth365，关闭"自动管理"，手动开启全部权限',
            '设置 → 电池 → 启动管理，允许后台运行'
          ]
        },
        {
          name: 'OPPO/realme (ColorOS)',
          steps: [
            '设置 → 应用管理 → 找到 Seth365',
            '开启"允许自启动"和"允许后台运行"',
            '电池 → 更多设置 → 优化电池使用，取消 Seth365'
          ]
        },
        {
          name: 'vivo (OriginOS/FuntouchOS)',
          steps: [
            '设置 → 电池 → 后台耗电管理',
            '找到 Seth365，选择"允许后台运行"',
            '设置 → 应用与权限 → 权限管理 → 自启动，开启 Seth365'
          ]
        },
        {
          name: '三星 (One UI)',
          steps: [
            '设置 → 应用程序 → 找到 Seth365',
            '电池 → 选择"不受限制"',
            '一般无需额外设置'
          ]
        }
      ]
    }
  ]
}

const windowsInstructions = {
  title: 'Windows 安装使用说明',
  sections: [
    {
      title: '1. 下载与解压',
      steps: [
        '点击上方"下载"按钮，下载 ZIP 压缩包',
        '右键点击 ZIP 文件 → 选择"解压到当前文件夹"（或"全部解压缩"）',
        '只需运行 Seth365.exe。2.0.2 起后台切换组件已内置。',
        '如果浏览器提示下载风险，请先核对文件来源和版本。'
      ]
    },
    {
      title: '2. 运行程序',
      steps: [
        '双击 Seth365.exe 启动。2.0.2 起首次启动自动创建桌面快捷方式，删除后可在设置里恢复',
        '首次运行若弹出蓝色「Windows 已保护你的电脑」提示，因本软件免费且未购买商业代码签名证书，属正常现象。确认从本官网或官方网盘下载后，点击「更多信息」→「仍要运行」即可启动',
        '运行后，应用会在系统托盘显示图标',
        '点击托盘图标打开主界面'
      ]
    },
    {
      title: '3. 基本使用',
      steps: [
        '点击主牌翻开当日智慧牌，点击「抽一张」可随机重温已解锁牌面，也可在「牌册」按月浏览并设为桌面',
        '开启自动切换后，会按设定间隔自动更换壁纸',
        '更多使用方法请查看解压后的「使用说明.txt」'
      ]
    },
    {
      title: '4. 显示模式说明',
      modes: [
        { name: '模糊背景（推荐）', desc: '完整显示壁纸，空白区域用模糊效果填充' },
        { name: '裁切填充', desc: '放大壁纸填满屏幕，超出部分裁切' },
        { name: '裁切顶部对齐', desc: '裁切填充，但保留顶部内容（适合锁屏）' },
        { name: '拉伸填充', desc: '拉伸壁纸填满屏幕，可能变形' },
        { name: '适配黑边', desc: '完整显示壁纸，空白区域用黑色填充' },
        { name: '适配白边', desc: '完整显示壁纸，空白区域用白色填充' }
      ]
    }
  ]
}

const macosInstructions = {
  title: 'macOS 安装使用说明',
  sections: [
    {
      title: '1. 下载安装',
      steps: [
        '点击上方"下载"按钮下载 DMG 文件',
        '双击 DMG 文件打开',
        '将 Seth365 拖入"应用程序"文件夹'
      ]
    },
    {
      title: '2. 首次打开（已通过苹果官方公证）',
      steps: [
        '2.0 新版已通过苹果公证，拖入「应用程序」后双击打开',
        '如系统提示无法验证来源，请暂停安装，核对下载地址和版本。'
      ]
    },
    {
      title: '3. 使用方法',
      steps: [
        '2.0.2 起可在设置中选定时切换和显示模式，也能在菜单栏立即换一张。新版请从「应用程序」打开并允许后台活动，退出后也可自动切换。',
        '也可以手动选择壁纸并设为桌面'
      ]
    },
    {
      title: '4. 显示模式说明（2.0.2 起）',
      modes: [
        { name: '模糊背景（推荐）', desc: '完整显示壁纸，空白区域用模糊效果填充' },
        { name: '裁切填充', desc: '放大壁纸填满屏幕，超出部分裁切' },
        { name: '裁切顶部对齐', desc: '裁切填充，但保留顶部内容' },
        { name: '拉伸填充', desc: '拉伸壁纸填满屏幕，可能变形' },
        { name: '适配黑边', desc: '完整显示壁纸，空白区域用黑色填充' },
        { name: '适配白边', desc: '完整显示壁纸，空白区域用白色填充' }
      ]
    },
    {
      title: '5. 已知限制',
      steps: [
        '使用普通窗口模式时，「显示桌面」状态下壁纸切换会导致其他窗口恢复到桌面',
        '解决方法：点击桌面右上角切换到「台前调度」模式即可避免此问题',
        '或者：将切换间隔设置为 30 分钟或更长，减少打扰'
      ]
    }
  ]
}

export function DownloadSection() {
  const [downloads, setDownloads] = useState<Record<string, DownloadData>>({})
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [platform, select] = useState<Platform>('android')
  const [copyFailed, setCopyFailed] = useState(false)
  const [showInstructions, setShowInstructions] = useState<'android' | 'windows' | 'macos' | null>(null)
  const [isWeChat, setIsWeChat] = useState(false)
  const [copiedPlatform, setCopiedPlatform] = useState<Platform | null>(null)
  const [showWeChatTip, setShowWeChatTip] = useState(false)

  // 检测微信浏览器
  useEffect(() => {
    setIsWeChat(isWeChatBrowser())
    const ua = navigator.userAgent
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) select('ios')
    else if (/Windows/.test(ua)) select('windows')
    else if (/Macintosh/.test(ua)) select('macos')
  }, [])

  // 复制下载链接
  const copyDownloadUrl = async (platform: Platform, url: string) => {
    try {
      setCopyFailed(false)
      await navigator.clipboard.writeText(url)
      setCopiedPlatform(platform)
      setTimeout(() => setCopiedPlatform(null), 2000)
    } catch (err) {
      setCopyFailed(true)
    }
  }

  // 处理下载点击
  const handleDownloadClick = (e: React.MouseEvent, platform: Platform, url: string) => {
    if (isWeChat) {
      e.preventDefault()
      setShowWeChatTip(true)
      // 同时复制链接
      copyDownloadUrl(platform, new URL(url, location.href).href)
    }
  }

  // 从 API 获取下载信息
  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(()=>controller.abort(), 15000)
    let active = true
    setLoading(true)
    const fetchDownloads = async () => {
      try {
        const res = await fetch('/api/seth365/downloads', { signal: controller.signal })
        const data = await res.json()

        if (active && Array.isArray(data)) {
          const downloadsMap: Record<string, DownloadData> = {}
          data.forEach((item: DownloadData) => {
            downloadsMap[item.platform] = item
          })
          setDownloads(downloadsMap)
        }
      } catch (error) {
        if (active) console.error('Failed to fetch downloads:', error)
      } finally {
        clearTimeout(timeout)
        if (active) setLoading(false)
      }
    }

    fetchDownloads()
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [attempt])

  const item = platforms[platform]
  const data = downloads[platform]
  const raw = data?.download_url?.trim()
  const url = platform === 'ios' && raw?.startsWith('appstore://')
    ? 'https://apps.apple.com/app/id6756804155'
    : raw && /^(https?:\/\/|\/(?!\/))/i.test(raw) ? raw : null
  const version = data?.version?.replace(/^v/i, '')
  const legacy = platform !== 'ios' && version && /^1[.]/.test(version)
  const partial = platform === 'ios' && (!version || /^1[.]/.test(version) || version === '2.0.0')
  return (
    <>
      <div className="sd-hero">
        <div className="sd-copy">
          <div className="sd-kicker">SETH 365   /   2027</div>
          <h1>每日一牌</h1>
          <p>每天翻开一张牌，读一句赛斯金句，<br/>给自己留一个小小的练习。</p>
          <div className="sd-edition">十二月令 · 12 款牌背随月更换，也能固定你喜欢的一款。</div>
        </div>
        <DeckPreview/>
        <section className="sd-download" aria-label="客户端下载">
          <div className="sd-tabs" role="group" aria-label="选择设备">
            {(Object.keys(platforms) as Platform[]).map(key=>{
              const {label,icon: Icon}=platforms[key]
              return <button key={key} aria-pressed={platform===key}
                onClick={()=>{select(key);setCopyFailed(false)}}><Icon size={21}/>{label}</button>
            })}
          </div>
          <div className="sd-actions">
            {url ? <>
              <a href={url} onClick={e=>handleDownloadClick(e,platform,url)} target="_blank" rel="noopener noreferrer">
                {platform==='ios'?<ArrowUpRight size={19}/>:<Download size={18}/>}
                {platform==='ios'?'前往 App Store':'下载 '+item.label+' 版 · '+item.format}
              </a>
              <button onClick={()=>copyDownloadUrl(platform,new URL(url,location.href).href)}>
                {copiedPlatform===platform?<><Check size={16}/>已复制</>:<><Copy size={16}/>复制链接</>}
              </button>
            </> : loading ? <span role="status">正在获取下载地址…</span> : <button onClick={()=>setAttempt(a=>a+1)}>暂未获取链接，点击重试</button>}
          </div>
          {copyFailed && url && <input aria-label="请手动复制下载链接" readOnly value={url} onFocus={e=>e.target.select()}/>}
          {url && (legacy || partial) && <p className="sd-notice" role="status">
            {legacy ? '当前链接为旧版，不含 2027 全年壁纸。' : 'iOS 2.0.0 收录 2027 年上半年壁纸，最新版本以 App Store 为准。'}
          </p>}
          <div className="sd-meta">
            <span>{platform !== 'ios' && version && 'v'+version+' · '}{item.tip}</span>
            {platform!=='ios' && <button onClick={()=>setShowInstructions(platform)}>安装说明</button>}
          </div>
          {!partial && data?.release_notes && <details><summary>版本说明</summary><p>{data.release_notes}</p></details>}
        </section>
      </div>
      <aside className="sd-baidu" aria-labelledby="baidu-title">
        <div>
          <h2 id="baidu-title"><CloudDownload size={24}/>备用下载通道 · 百度网盘</h2>
          <p>如果上方链接下载较慢或打不开，可扫码或直接前往百度网盘。请核对文件版本，iPhone 和 iPad 请使用 App Store。</p>
          <a href="https://pan.baidu.com/s/1137-Vo9SpJnYgRBRfTvpQw?pwd=ccic" target="_blank" rel="noopener noreferrer">
            打开百度网盘 <ArrowUpRight size={17}/>
          </a>
        </div>
        <ul aria-label="安装包格式">
          <li><Laptop size={18}/>苹果电脑 Mac <span>DMG</span></li>
          <li><Monitor size={18}/>Windows 电脑 <span>ZIP</span></li>
          <li><Smartphone size={18}/>安卓手机 <span>APK</span></li>
        </ul>
        <figure>
          <Image src="/seth365/baidu-pan-qr.png" width={148} height={148} unoptimized alt="百度网盘下载二维码"/>
          <figcaption>扫码下载 · 提取码 ccic</figcaption>
        </figure>
      </aside>
      <aside className="sd-year">
        <strong>2027 全年版</strong>
        <p>完整版内置 2,920 张壁纸，安装一次，离线按日解锁。安卓小包不含壁纸，首次安装请选择完整版。</p>
        <small>当前可下载的版本以各平台说明为准。</small>
      </aside>
      {/* 使用说明弹窗 */}
      <AnimatePresence>
        {showInstructions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
            onClick={() => setShowInstructions(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-white/20 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-zinc-900 border-b border-white/10 p-4 flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">
                  {showInstructions === 'android'
                    ? androidInstructions.title
                    : showInstructions === 'windows'
                      ? windowsInstructions.title
                      : macosInstructions.title}
                </h3>
                <button
                  onClick={() => setShowInstructions(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <span className="text-white">×</span>
                </button>
              </div>

              <div className="p-6 space-y-6">
                {showInstructions === 'android' ? (
                  // Android 说明
                  androidInstructions.sections.map((section, index) => (
                    <div key={index}>
                      <h4 className="text-lg font-semibold text-amber-300 mb-3">
                        {section.title}
                      </h4>
                      {section.steps && (
                        <ol className="list-decimal list-inside space-y-2 text-gray-300">
                          {section.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      )}
                      {section.brands && (
                        <div className="space-y-4">
                          {section.brands.map((brand, i) => (
                            <div key={i} className="bg-white/5 rounded-lg p-4">
                              <h5 className="font-medium text-white mb-2">
                                {brand.name}
                              </h5>
                              <ol className="list-decimal list-inside space-y-1 text-sm text-gray-400">
                                {brand.steps.map((step, j) => (
                                  <li key={j}>{step}</li>
                                ))}
                              </ol>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : showInstructions === 'windows' ? (
                  // Windows 说明
                  windowsInstructions.sections.map((section, index) => (
                    <div key={index}>
                      <h4 className="text-lg font-semibold text-amber-300 mb-3">
                        {section.title}
                      </h4>
                      {section.steps && (
                        <ol className="list-decimal list-inside space-y-2 text-gray-300">
                          {section.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      )}
                      {section.modes && (
                        <div className="space-y-2">
                          {section.modes.map((mode, i) => (
                            <div key={i} className="flex gap-2 text-sm">
                              <span className="text-amber-300 font-medium">
                                {mode.name}：
                              </span>
                              <span className="text-gray-400">{mode.desc}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  // macOS 说明
                  macosInstructions.sections.map((section, index) => (
                    <div key={index}>
                      <h4 className="text-lg font-semibold text-amber-300 mb-3">
                        {section.title}
                      </h4>
                      {section.steps && (
                        <ol className="list-decimal list-inside space-y-2 text-gray-300">
                          {section.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      )}
                      {section.modes && (
                        <div className="space-y-2">
                          {section.modes.map((mode, i) => (
                            <div key={i} className="flex gap-2 text-sm">
                              <span className="text-amber-300 font-medium">
                                {mode.name}：
                              </span>
                              <span className="text-gray-400">{mode.desc}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 微信浏览器提示弹窗 */}
      <AnimatePresence>
        {showWeChatTip && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
            onClick={() => setShowWeChatTip(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-white/20 p-6 max-w-sm w-full text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-amber-400" />
              </div>

              <h3 className="text-xl font-bold text-white mb-2">
                请在浏览器中打开
              </h3>

              <p className="text-gray-400 text-sm mb-4">
                {copyFailed ? '请返回并长按下载链接复制，或用系统浏览器打开。' : '微信内无法直接下载文件，请使用系统浏览器打开。'}
              </p>

              <div className="bg-white/5 rounded-lg p-3 mb-4">
                <p className="text-sm text-gray-300">
                  请点击右上角 <span className="text-amber-400">···</span> 按钮
                  <br />
                  选择 <span className="text-amber-400">"在浏览器中打开"</span>
                </p>
              </div>

              <button
                onClick={() => setShowWeChatTip(false)}
                className="w-full btn-stardust py-3"
              >
                我知道了
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
