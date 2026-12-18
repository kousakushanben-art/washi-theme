import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Meter } from '../types'
import { makeColors } from './make-colors.js'
import { snowLevel, winterScene } from './scene'

// ── 配色「和紙」：生成りの紙に墨の文字、夜は灯りの下の紙 ──────────────
const { theme, problems } = makeColors({
  label: '和紙',
  roles: { accent: '#3d6a8a', danger: '#b0443a', success: '#5a7d3e', warning: '#a8731a', pro: '#7a5a94' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#ece4d4',
        'surface-1': '#f2ebde',
        'surface-2': '#f7f2e7',
        'text-primary': '#2b2620',
        'text-secondary': '#4f473c',
        'text-muted': '#62584b',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1e1b17',
        'surface-1': '#26221d',
        'surface-2': '#2e2a24',
        'surface-3': '#36312a',
        'text-primary': '#ece3d3',
        'text-secondary': '#cbc0ae',
        'text-muted': '#a89c89',
      },
    },
  },
})

// 背景は冬景色。パネルは少しすりガラス風にして文字を読みやすく保つ
const BASE: ThemeSetArgs = { colors: theme, backdrop: { scene: 'winter', glass: { blur: 14, opacity: 0.72 } } }

// 文字を少し大きく、行間を広めに（日本語の長文が読みやすい）
const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    Text: { fontSize: 16, lineHeight: 28, letterSpacing: 0.2 },
    Heading: { fontWeight: 'semibold' },
    // 背景の上でも文字がくっきり読めるよう、吹き出しには不透明な紙色を敷く
    UserMessage: { backgroundColor: 'surface-2', radius: 12, paddingX: 14, paddingY: 10 },
    AssistantMessage: { backgroundColor: 'surface-1', radius: 12, paddingX: 16, paddingY: 12 },
    ToolUse: { backgroundColor: 'surface-1', radius: 8, paddingX: 8 },
  },
}

// ── 使用量 ────────────────────────────────────────────────────────
const meters = atom({ plugin: 'washi-theme', key: 'meters' } as const, [])
const warned = atom({ plugin: 'washi-theme', key: 'warned' } as const, [])
// /washi-snow で試しに降らせる雪の量（%）。null なら実際の使用量
const preview = atom({ plugin: 'washi-theme', key: 'preview' } as const, null)

const PREVIEW_MS = 60_000

const LABELS: Record<string, string> = {
  five_hour: '5時間の枠',
  seven_day: '週の枠',
  spend_limit: '利用額の枠',
}

const WARN_AT = 80

/** 雪の量を決める使用量：5時間・週の枠のうち多いほう（まだ届いていなければ会話の容量） */
export const snowPercent = (list: readonly Meter[]) => {
  const limits = list.filter(m => m.label !== '会話の容量')
  const source = limits.length > 0 ? limits : list

  return source.reduce((most, m) => Math.max(most, m.percent), 0)
}

async function refresh($: EngineInterface) {
  const usage = await $.session.usage()
  const next: Meter[] = []

  if (usage.context.percent !== undefined) {
    next.push({ label: '会話の容量', percent: usage.context.percent })
  }
  for (const limit of usage.rateLimits) {
    next.push({ label: LABELS[limit.kind] ?? limit.kind, percent: limit.percentUsed, resetsAt: limit.resetsAt })
  }
  await update($, meters, () => next)

  // 80%を超えたら、その枠ごとに一度だけ知らせる
  const already = await read($, warned)
  const fresh = next.filter(m => m.percent >= WARN_AT && !already.includes(`${m.label}|${m.resetsAt ?? ''}`))

  for (const m of fresh) {
    $.ui.toast(`${m.label}が${Math.round(m.percent)}%になりました`)
  }
  if (fresh.length > 0) {
    await update($, warned, list => [...list, ...fresh.map(m => `${m.label}|${m.resetsAt ?? ''}`)].slice(-20))
  }
}

// テーマを当てて、結果を文章で返す（/washi-check でも使う）
async function applyTheme($: EngineInterface, from: string): Promise<string> {
  let result: unknown
  let styleError: string | undefined

  try {
    result = await $.theme.set(LOOK)
  } catch (error) {
    // 文字スタイルに対応していない古いアプリでは、色だけ適用する
    styleError = String(error)
    $.ui.log(styleError)
    result = await $.theme.set(BASE)
  }
  const surfaces = await $.session.surfaces()
  const r = result as { isDrawn?: boolean; reason?: string }

  if (r.isDrawn && from === 'session.start') {
    $.ui.toast('和紙テーマを適用しました')
  }

  return r.isDrawn
    ? `和紙テーマを適用しました（表示先: ${surfaces.join(', ') || 'なし'}）`
    : `和紙テーマは表示されていません。理由: ${r.reason ?? '不明'}（表示先: ${surfaces.join(', ') || 'なし'}）`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.log(unpainted)
    }
    await applyTheme($, 'session.start')
    await $.command.register({ name: 'washi-check', description: '和紙テーマが反映されているか確かめる' })
    await $.command.register({ name: 'washi-snow', description: '雪の量を1分間だけ試す（例: /washi-snow 100 で吹雪、0 で元に戻す）' })
    await update($, preview, () => null)
    await refresh($)

    return next(e)
  })

  on('command.run', { command: 'washi-check' }, async $ => ({ text: await applyTheme($, '/washi-check') }))

  on('command.run', { command: 'washi-snow' }, async ($, e) => {
    const asked = e.args.trim() === '' ? 100 : Number(e.args.trim().replace('%', ''))

    if (!Number.isFinite(asked)) {
      return { text: '使い方: /washi-snow 100（吹雪）、/washi-snow 50（半分）、/washi-snow 0（元に戻す）' }
    }
    const percent = Math.max(0, Math.min(100, Math.round(asked)))

    if (percent === 0) {
      await update($, preview, () => null)

      return { text: '雪を実際の使用量に戻しました。' }
    }
    await update($, preview, () => percent)
    $.clock.after(PREVIEW_MS, () => {
      void update($, preview, value => (value === percent ? null : value))
    })

    return { text: `使用量${percent}%のときの雪を1分間表示します。` }
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($)

    return result
  })

  // 冬景色。使用量の記録が変わるたびに描き直され、雪の量が変わる
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const isApp = e.surface === 'desktop' || e.surface === 'mobile'

    if (!isApp || e.props.plugin !== 'washi-theme' || e.props.scene !== 'winter') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const trial = await read($, preview)
    const level = snowLevel(trial ?? snowPercent(await read($, meters)))

    return <Svg source={winterScene(level)} alt="雪の降る冬の山と森" isInteractive />
  })
}
