import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'washi-theme',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'winter', plugin: 'washi-theme', glass: { blur: 14, opacity: 0.72 } },
} as const

// 雪の粒だけを数える（1粒につき上下2つの円）
const circlesIn = (source: unknown) => (String(source).match(/<circle cx="[\d.]+" cy="-?[\d.]+" r=/g) ?? []).length

test('枠の使用量が多いほど、冬景色の雪が増える', async ($, on) => {
  let stored = [{ label: '5時間の枠', percent: 5 }]
  on('state.get', (_, e) =>
    (e as { key?: string }).key === 'preview' ? { value: { value: null, version: 1 } } : { value: { value: stored, version: 1 } },
  )

  const few = await $.ui.mount(BACKDROP)
  const fewSnow = circlesIn((await few.find({ type: 'Svg' }))?.props.source)
  await few.unmount()

  stored = [
    { label: '会話の容量', percent: 10 },
    { label: '5時間の枠', percent: 30 },
    { label: '週の枠', percent: 95 },
  ]
  const many = await $.ui.mount(BACKDROP)
  const manySnow = circlesIn((await many.find({ type: 'Svg' }))?.props.source)
  await many.unmount()

  expect(fewSnow).toBeGreaterThan(0)
  expect(manySnow).toBeGreaterThan(fewSnow * 5)
})

test('80%を超えた枠を一度だけ通知する', async ($, on) => {
  const toasts: unknown[] = []
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 't' } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('command.register', () => ({ value: { command: 'washi-check' } }))
  on('ui.toast', (_, e) => {
    toasts.push(e)
    return { value: undefined }
  })
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 1, percent: 42 }, rateLimits: [{ kind: 'seven_day', percentUsed: 88, resetsAt: 'x' }] },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })

  // 適用の通知1回 + 週の枠の通知1回（2回目のturnでは繰り返さない）
  expect(toasts.length).toBe(2)
})

test('/washi-snow 100 で吹雪になる', async ($, on) => {
  on('state.get', (_, e) => {
    const key = (e as { key?: string }).key
    if (key === 'preview') return { value: { value: 100, version: 1 } }
    return { value: { value: [{ label: '5時間の枠', percent: 5 }], version: 1 } }
  })
  const ui = await $.ui.mount(BACKDROP)
  const snow = circlesIn((await ui.find({ type: 'Svg' }))?.props.source)
  await ui.unmount()

  expect(snow).toBeGreaterThan(400)
})
