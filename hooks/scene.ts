// 冬景色の背景。使用量の段階（0〜10）ごとに雪の量が変わる。
// 各段階のSVGは一度だけ組み立てて使い回す。

const W = 1600
const H = 1000

// 決まった並びの乱数（毎回同じ景色になるように）
function random(seed: number): () => number {
  let a = seed >>> 0

  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (n: number) => Math.round(n * 10) / 10

// 雪をかぶった針葉樹
function pine(x: number, base: number, size: number): string {
  const tiers = [0, 1, 2].map(i => {
    const top = base - size * (0.55 + i * 0.32)
    const width = size * (0.42 - i * 0.1)
    const bottom = top + size * 0.5

    return `M${round(x)} ${round(top)}L${round(x + width)} ${round(bottom)}L${round(x - width)} ${round(bottom)}Z`
  })
  const capTop = base - size * 1.19
  const cap = `M${round(x)} ${round(capTop)}L${round(x + size * 0.09)} ${round(capTop + size * 0.13)}L${round(x - size * 0.09)} ${round(capTop + size * 0.13)}Z`
  const trunk = `M${round(x - size * 0.04)} ${round(base - size * 0.08)}h${round(size * 0.08)}v${round(size * 0.1)}h${round(-size * 0.08)}Z`

  return `<path class="t" d="${tiers.join('')}${trunk}"/><path class="ts" d="${cap}"/>`
}

const TREES = [
  pine(70, 880, 190),
  pine(180, 900, 250),
  pine(300, 885, 170),
  pine(1310, 880, 175),
  pine(1430, 900, 260),
  pine(1545, 885, 200),
].join('')

const LANDSCAPE = [
  '<rect width="1600" height="1000" fill="url(#sky)"/>',
  '<circle cx="1330" cy="170" r="130" fill="url(#halo)"/>',
  '<circle class="sun" cx="1330" cy="170" r="44"/>',
  '<path class="m1" d="M0 640L170 525L320 600L520 450L700 585L880 480L1060 595L1250 470L1430 565L1600 505V1000H0Z"/>',
  '<path class="m2" d="M0 760Q300 680 640 750T1280 730T1600 720V1000H0Z"/>',
  '<path class="g" d="M0 860Q400 815 800 850T1600 840V1000H0Z"/>',
  TREES,
].join('')

const STYLE = `
.sky0{stop-color:#c9d4de}.sky1{stop-color:#eceeec}
.m1{fill:#b7c4cf}.m2{fill:#d8dfe4}.g{fill:#f4f3ef}
.t{fill:#6f8379}.ts{fill:#f5f5f2}
.sun{fill:#f7f0e1}.halo{stop-color:#fbf6ea}
.f{fill:#ffffff;stroke:#8fa2b3;stroke-width:1}
@media (prefers-color-scheme: dark){
.sky0{stop-color:#111722}.sky1{stop-color:#28313d}
.m1{fill:#29333f}.m2{fill:#333e4b}.g{fill:#454f5c}
.t{fill:#1a231f}.ts{fill:#8d99a5}
.sun{fill:#ebe4d1}.halo{stop-color:#ebe4d1}
.f{fill:#e5ebf1;stroke:none;opacity:.85}
}
@keyframes fall{from{transform:translateY(0)}to{transform:translateY(1000px)}}
@keyframes sway{from{transform:translateX(-12px)}to{transform:translateX(12px)}}
.w1{animation:sway 9s ease-in-out infinite alternate}
.w2{animation:sway 7s ease-in-out infinite alternate}
.w3{animation:sway 5s ease-in-out infinite alternate}
`

// 遠く（小さくゆっくり）・中くらい・近く（大きく速め）の3層
const LAYERS = [
  { share: 0.45, radius: [2.0, 3.0], seconds: 38 },
  { share: 0.35, radius: [3.2, 4.6], seconds: 26 },
  { share: 0.2, radius: [5.2, 7.2], seconds: 17 },
] as const

/** 使用量（%）を雪の段階 0〜10 にする */
export const snowLevel = (percent: number) => Math.max(0, Math.min(10, Math.floor(percent / 10)))

/** 段階ごとの雪の粒の数 */
export const flakeCount = (level: number) => 10 + level * 20

const cache = new Map<number, string>()

export function winterScene(level: number): string {
  const cached = cache.get(level)

  if (cached !== undefined) {
    return cached
  }
  const rand = random(7)
  const total = flakeCount(level)
  // 使用量が多いほど、雪が少し速く降る
  const speed = 1 + level * 0.04
  let flakes = ''
  let fallCss = ''

  LAYERS.forEach((layer, i) => {
    const count = Math.round(total * layer.share)
    let dots = ''

    for (let n = 0; n < count; n += 1) {
      const x = round(rand() * W)
      const y = round(rand() * H)
      const r = round(layer.radius[0] + rand() * (layer.radius[1] - layer.radius[0]))
      // 同じ粒を1画面上にもう一つ置き、途切れずに降り続けるようにする
      dots += `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${round(y - H)}" r="${r}"/>`
    }
    fallCss += `.f${i + 1}{animation:fall ${round(layer.seconds / speed)}s linear infinite}`
    flakes += `<g class="w${i + 1}"><g class="f f${i + 1}">${dots}</g></g>`
  })

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${STYLE}${fallCss}</style>` +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop class="sky0" offset="0"/><stop class="sky1" offset="1"/></linearGradient><radialGradient id="halo"><stop class="halo" offset="0" stop-opacity=".5"/><stop class="halo" offset="1" stop-opacity="0"/></radialGradient></defs>' +
    LANDSCAPE +
    flakes +
    '</svg>'

  cache.set(level, svg)

  return svg
}
