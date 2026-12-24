// 星星晚安：小兔的家。沒有圖檔和音檔，畫面用方塊畫、聲音即時合成。
{
const $ = id => document.getElementById(id)
const cv = $('game'), g = cv.getContext('2d', { alpha: false })
const W = 480, H = 430                      // 屋外和屋內都是同樣大小的世界
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const hash = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s) }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = matchMedia('(pointer: coarse)').matches
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
// 所有東西都對齊整數像素，圖才不會裂開
let skin = null                              // 目前的色系：把原木色對照成別的顏色
// 把太鮮豔的顏色收成柔和、帶一點暖的顏色，明暗不變。cap 越小越淡：大面積的牆和布最淡，屋頂小物和樹葉留多一點顏色
let mute = 0
const softened = {}
const soft = (hex, cap = 60) => softened[hex + cap] ||= (() => {
  if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex)) return hex
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex, v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), L = v[0] * .3 + v[1] * .59 + v[2] * .11
  const vivid = Math.max(...v) - Math.min(...v), keep = vivid > cap ? (cap + (vivid - cap) * .36) / vivid : 1, warm = [1.1, .99, .84]
  return '#' + v.map((n, i) => Math.max(0, Math.min(255, Math.round((L + (n - L) * keep) * .88 + L * warm[i] * .12))).toString(16).padStart(2, '0')).join('')
})()
const r = (c, x, y, w, h, col) => { c.fillStyle = skin && skin[col] || (mute ? soft(col, mute) : col); c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
const plain = r
const disc = (c, x, y, rad, col, flat = 1) => { const n = Math.round(rad * flat); for (let i = -n; i <= n; i++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - (i / (n + .5)) ** 2)) * rad); r(c, x - w, y + i, w * 2 + 1, 1, col) } }

// ── 家具 ── x、y 是底部中央。where：out 屋外、in 屋內、any 都可以
const WOOD = '#a9704e', WOOD2 = '#7d4d3f', WOOD3 = '#c98f62', GLOW = '#ffe59a', HOT = '#fff7d4'
const legs = (c, x, y, w, h) => { r(c, x - w / 2, y - h, 2, h, WOOD2); r(c, x + w / 2 - 2, y - h, 2, h, WOOD2) }
const ITEMS = {
  chair: { name: '木頭椅', where: 'any', cost: 2, w: 22, h: 27, act: 'sit', seat: 9, draw(c, x, y) {
    r(c, x - 10, y - 26, 3, 26, WOOD2); r(c, x + 8, y - 26, 3, 26, WOOD2); r(c, x - 9, y - 25, 19, 4, WOOD3); r(c, x - 7, y - 19, 15, 3, WOOD); r(c, x - 7, y - 14, 15, 2, WOOD)
    r(c, x - 11, y - 10, 23, 4, WOOD3); r(c, x - 11, y - 6, 23, 2, WOOD2); r(c, x - 8, y - 11, 17, 3, '#d96f5a'); r(c, x - 11, y - 4, 3, 4, WOOD2); r(c, x + 9, y - 4, 3, 4, WOOD2) } },
  stool: { name: '小圓凳', where: 'any', cost: 1, w: 18, h: 11, act: 'sit', seat: 9, draw(c, x, y) {
    legs(c, x, y, 14, 8); r(c, x - 8, y - 10, 17, 4, WOOD3); r(c, x - 7, y - 6, 15, 1, WOOD2); r(c, x - 6, y - 11, 13, 1, '#e0ab78') } },
  bench: { name: '長椅', where: 'out', cost: 3, w: 46, h: 25, act: 'sit', seat: 9, draw(c, x, y) {
    legs(c, x, y, 40, 24); r(c, x - 22, y - 24, 45, 4, WOOD3); r(c, x - 22, y - 18, 45, 4, WOOD); r(c, x - 23, y - 10, 47, 4, WOOD3); r(c, x - 23, y - 6, 47, 2, WOOD2); r(c, x - 19, y - 16, 9, 7, '#7fa3a0'); r(c, x - 18, y - 15, 3, 3, '#a8c7bf') } },
  table: { name: '熱可可小桌', where: 'any', cost: 2, w: 24, h: 24, act: 'cocoa', draw(c, x, y, on, t) {
    r(c, x - 1, y - 12, 3, 11, WOOD2); r(c, x - 6, y - 2, 13, 2, WOOD2); r(c, x - 11, y - 15, 23, 4, WOOD3); r(c, x - 10, y - 11, 21, 1, WOOD2)
    r(c, x - 7, y - 21, 7, 6, '#f2e2d0'); r(c, x, y - 20, 2, 3, '#f2e2d0'); r(c, x - 6, y - 21, 5, 1, '#6d4350'); r(c, x + 4, y - 17, 6, 2, '#e0ab78'); r(c, x + 5, y - 18, 4, 1, '#c98f62')
    for (let i = 0; i < 2; i++) r(c, x - 5 + i * 2 + Math.sin(t * 2 + i * 2), y - 24 - (t * 3 + i * 2) % 5, 1, 2, 'rgba(255,240,219,.55)') } },
  lantern: { name: '星星燈籠', where: 'any', cost: 1, w: 14, h: 19, act: 'lamp', light: [0, -8, 58], draw(c, x, y, on) {
    r(c, x - 2, y - 18, 5, 1, WOOD2); r(c, x - 3, y - 17, 1, 3, WOOD2); r(c, x + 3, y - 17, 1, 3, WOOD2); r(c, x - 5, y - 14, 11, 2, WOOD2); r(c, x - 5, y - 2, 11, 2, WOOD2); r(c, x - 4, y - 12, 9, 10, on ? '#ffd37a' : '#5c5566')
    r(c, x - 5, y - 12, 1, 10, WOOD2); r(c, x + 5, y - 12, 1, 10, WOOD2); if (on) { r(c, x - 2, y - 7, 5, 2, HOT); r(c, x - 1, y - 9, 3, 5, HOT) } } },
  mush: { name: '蘑菇燈', where: 'any', cost: 2, w: 20, h: 20, act: 'lamp', light: [0, -10, 52, '#ffa07a'], draw(c, x, y, on) {
    r(c, x - 3, y - 9, 7, 9, on ? '#fff0db' : '#a99a9a'); r(c, x - 9, y - 13, 19, 5, on ? '#ff8f6b' : '#8c4a50'); r(c, x - 7, y - 16, 15, 3, on ? '#ff8f6b' : '#8c4a50'); r(c, x - 4, y - 18, 9, 2, on ? '#ffa884' : '#8c4a50')
    const d = on ? HOT : '#b99a94'; r(c, x - 6, y - 13, 3, 2, d); r(c, x + 3, y - 15, 3, 2, d); r(c, x + 6, y - 11, 2, 2, d); r(c, x - 1, y - 11, 2, 2, d) } },
  post: { name: '門前燈柱', where: 'out', cost: 3, w: 18, h: 46, act: 'lamp', light: [5, -33, 84], draw(c, x, y, on, t, f = 1) {
    r(c, x - 1, y - 45, 3, 45, WOOD2); r(c, x - 3, y - 2, 7, 2, WOOD2); r(c, f > 0 ? x : x - 7, y - 43, 9, 2, WOOD2); const a = x + 6 * f; r(c, a, y - 41, 1, 3, WOOD2); r(c, a - 3, y - 38, 7, 2, WOOD); r(c, a - 3, y - 36, 7, 8, on ? '#ffd37a' : '#5c5566'); r(c, a - 1, y - 34, 3, 4, on ? HOT : '#77707f'); r(c, a - 3, y - 28, 7, 1, WOOD) } },
  books: { name: '小書箱', where: 'any', cost: 2, w: 26, h: 40, act: 'read', light: [0, -22, 46, '#ffd08a'], draw(c, x, y) {
    r(c, x - 2, y - 14, 5, 14, WOOD2); r(c, x - 6, y - 2, 13, 2, WOOD2); r(c, x - 11, y - 32, 23, 19, WOOD); r(c, x - 9, y - 30, 19, 15, '#ffd37a')
    let a = x - 8; for (let i = 0; i < 5; i++) { const w = 2 + i % 3 % 2 * 2, h = 9 + i * 5 % 4; r(c, a, y - 15 - h, w, h, ['#c9665a', '#5f7fa6', '#8fae72', '#d9896a', '#526a9c'][i]); a += w + 1 }
    r(c, x - 11, y - 15, 23, 2, WOOD3); for (let i = 0; i < 4; i++) r(c, x - 14 + i * 3, y - 34 - i * 2, 29 - i * 6, 2, i % 2 ? '#c9665a' : '#b9574e') } },
  jar: { name: '螢火蟲罐', where: 'any', cost: 2, w: 14, h: 17, act: 'lamp', light: [0, -7, 46, '#d6e88a'], draw(c, x, y, on, t) {
    r(c, x - 4, y - 16, 9, 3, WOOD3); r(c, x - 5, y - 13, 11, 13, '#6f8f98'); r(c, x - 4, y - 12, 9, 11, '#4d6a72'); r(c, x - 3, y - 11, 1, 6, '#a9c8c6')
    if (on) for (let i = 0; i < 4; i++) r(c, x + Math.round(Math.sin(t * 1.3 + i * 2) * 3), y - 6 + Math.round(Math.cos(t * 1.1 + i * 1.7) * 4), 2, 2, i % 2 ? '#f4ffb0' : GLOW) } },
  pot: { name: '小花盆', where: 'any', cost: 1, w: 16, h: 20, act: 'smell', draw(c, x, y) {
    r(c, x - 5, y - 8, 11, 2, '#d9805e'); r(c, x - 4, y - 6, 9, 6, '#b9634d'); r(c, x - 5, y - 13, 11, 5, '#6d9a62'); r(c, x, y - 16, 1, 5, '#6d9a62')
    for (const [a, b, k] of [[-6, -16, '#ffb3a0'], [-1, -20, '#ffe59a'], [4, -15, '#ffb3a0']]) { r(c, x + a, y + b, 4, 4, k); r(c, x + a + 1, y + b + 1, 2, 2, '#fff7e8') } } },
  tent: { name: '小帳篷', where: 'out', cost: 5, w: 56, h: 41, act: 'sit', seat: 2, light: [0, -12, 48], draw(c, x, y) {
    for (let i = 0; i < 38; i++) { const w = 3 + i * .68; r(c, x - w, y - 38 + i, w * 2 + 1, 1, i % 12 > 9 ? '#f0c9a0' : '#e2a878') }
    for (let i = 0; i < 29; i++) { const w = i * .5; r(c, x - w, y - 29 + i, w * 2 + 1, 1, '#6d4350') }
    for (let i = 14; i < 29; i++) { const w = i * .5; r(c, x - w, y - 29 + i, w * 2 + 1, 1, '#a8644f') }
    r(c, x - 13, y - 3, 27, 3, '#f0d9b5'); r(c, x, y - 41, 1, 4, WOOD2); r(c, x + 1, y - 41, 6, 3, '#d96f5a') } },
  bed: { name: '床', where: 'in', cost: 0, keep: true, w: 52, h: 36, act: 'sleep', draw(c, x, y) {
    r(c, x - 26, y - 35, 5, 35, WOOD2); r(c, x - 25, y - 34, 3, 28, WOOD); r(c, x + 22, y - 22, 4, 22, WOOD2); r(c, x - 21, y - 18, 43, 14, WOOD); r(c, x - 21, y - 21, 43, 9, '#fff0db'); r(c, x - 20, y - 26, 14, 8, '#fff7e8'); r(c, x - 19, y - 20, 12, 1, '#e2cdb8')
    r(c, x - 5, y - 23, 27, 17, '#5f7fa6'); r(c, x - 5, y - 23, 27, 3, '#8fb0c9'); for (const [a, b] of [[0, -16], [8, -11], [15, -17], [3, -9]]) { r(c, x + a, y + b + 1, 3, 1, GLOW); r(c, x + a + 1, y + b, 1, 3, GLOW) } } },
  rug: { name: '圓地毯', where: 'any', cost: 2, w: 74, h: 28, flat: true, draw(c, x, y) {
    disc(c, x, y - 13, 36, '#8c3f46', .36); disc(c, x, y - 13, 32, '#e2a878', .34); disc(c, x, y - 13, 27, '#b9574e', .33); disc(c, x, y - 13, 15, '#e2a878', .34); disc(c, x, y - 13, 11, '#8c3f46', .34) } },
  rug2: { name: '星星地毯', where: 'any', cost: 3, w: 72, h: 30, flat: true, draw(c, x, y) {
    r(c, x - 35, y - 28, 71, 28, '#3c4f7c'); r(c, x - 33, y - 26, 67, 24, '#526a9c'); for (let i = 0; i < 12; i++) { r(c, x - 34 + i * 6, y, 2, 2, '#e8d2a8'); r(c, x - 34 + i * 6, y - 30, 2, 2, '#e8d2a8') }
    for (const [a, b] of [[-24, -20], [-9, -10], [2, -21], [17, -12], [26, -21], [-27, -8]]) { r(c, x + a - 1, y + b + 1, 5, 1, GLOW); r(c, x + a + 1, y + b - 1, 1, 5, GLOW) } } },
  sofa: { name: '單人沙發', where: 'in', cost: 3, w: 34, h: 29, act: 'sit', seat: 10, draw(c, x, y) {
    r(c, x - 13, y - 28, 27, 24, '#b9574e'); r(c, x - 12, y - 27, 25, 3, '#d67a66'); r(c, x - 10, y - 13, 21, 5, '#e08e76'); r(c, x - 10, y - 8, 21, 6, '#a54a47'); r(c, x - 16, y - 17, 7, 15, '#c9665a'); r(c, x + 10, y - 17, 7, 15, '#c9665a'); r(c, x - 16, y - 17, 7, 2, '#e08e76'); r(c, x + 10, y - 17, 7, 2, '#e08e76'); r(c, x - 14, y - 2, 3, 2, WOOD2); r(c, x + 12, y - 2, 3, 2, WOOD2) } },
  shelf: { name: '書櫃', where: 'in', cost: 3, w: 36, h: 50, act: 'read', draw(c, x, y) {
    r(c, x - 18, y - 49, 37, 49, WOOD2); for (let j = 0; j < 3; j++) { const b = y - 46 + j * 15; r(c, x - 16, b, 33, 12, '#4d2f35'); let a = x - 15; for (let i = 0; a < x + 11; i++) { const w = 2 + Math.floor(hash(i + j * 9) * 3), h = 7 + Math.floor(hash(i + j * 9 + 50) * 4); r(c, a, b + 12 - h, w, h, ['#d96f5a', '#e2b974', '#7fa3a0', '#5f7fa6', '#f0d9b5', '#8fae72'][(i * 5 + j * 2) % 6]); a += w + 1 } r(c, x - 17, b + 12, 35, 2, WOOD) } } },
  desk: { name: '寫程式的桌子', where: 'in', cost: 5, w: 44, h: 37, act: 'code', light: [1, -27, 36, '#8fd3e0'], draw(c, x, y, on, t) {
    legs(c, x, y, 40, 14); r(c, x + 8, y - 13, 12, 9, WOOD); r(c, x + 13, y - 10, 2, 2, GLOW); r(c, x - 21, y - 17, 43, 4, WOOD3); r(c, x - 9, y - 36, 21, 15, '#33304a'); r(c, x - 7, y - 34, 17, 11, '#2f5a70'); r(c, x, y - 21, 3, 4, '#33304a'); r(c, x - 6, y - 18, 14, 1, '#e8e0d0')
    for (let i = 0; i < 4; i++) r(c, x - 5 + (i % 2) * 2, y - 33 + i * 2 + i % 1, 4 + hash(i + Math.floor(t * .5)) * 7, 1, ['#a8e0ea', '#ffe59a', '#ffb3a0', '#a8e0ea'][i]); r(c, x + 15, y - 21, 4, 4, '#d96f5a') } },
  lamp: { name: '立燈', where: 'in', cost: 2, w: 18, h: 47, act: 'lamp', light: [0, -36, 78], draw(c, x, y, on) {
    r(c, x, y - 34, 1, 33, WOOD2); r(c, x - 4, y - 2, 9, 2, WOOD2); const a = on ? '#ffd9a0' : '#8a7478'; r(c, x - 5, y - 46, 11, 4, a); r(c, x - 7, y - 42, 15, 4, a); r(c, x - 8, y - 38, 17, 4, a); if (on) r(c, x - 6, y - 36, 13, 2, HOT) } },
  radio: { name: '收音機', where: 'in', cost: 2, w: 22, h: 26, act: 'radio', draw(c, x, y) {
    legs(c, x, y, 16, 9); r(c, x - 9, y - 11, 19, 2, WOOD3); r(c, x - 9, y - 22, 19, 11, '#8c3f46'); r(c, x - 8, y - 21, 17, 1, '#c9665a'); r(c, x - 7, y - 19, 8, 7, '#e2b974'); for (let i = 0; i < 3; i++) r(c, x - 6, y - 18 + i * 2, 6, 1, '#8c5a45'); r(c, x + 3, y - 19, 5, 3, HOT); r(c, x + 3, y - 14, 2, 2, GLOW); r(c, x + 6, y - 14, 2, 2, GLOW); r(c, x + 6, y - 26, 1, 4, '#d9bda8') } },
  plant: { name: '大盆栽', where: 'any', cost: 2, w: 28, h: 40, act: 'smell', draw(c, x, y) {
    r(c, x - 6, y - 11, 13, 3, '#e8d2b8'); r(c, x - 5, y - 8, 11, 8, '#c9ac92'); r(c, x, y - 26, 1, 15, '#4f7a55')
    for (const [a, b, w] of [[-13, -30, 12], [2, -34, 12], [-9, -39, 10], [-12, -21, 11], [3, -24, 11], [-4, -29, 9]]) { r(c, x + a + 1, y + b, w - 2, 6, '#5f9a62'); r(c, x + a, y + b + 1, w, 4, '#5f9a62'); r(c, x + a + 2, y + b + 1, w - 5, 1, '#8fc07c') } } },
  frame: { name: '月亮山的畫', where: 'wall', cost: 2, w: 26, h: 22, draw(c, x, y) {
    r(c, x - 13, y - 22, 27, 22, WOOD2); r(c, x - 11, y - 20, 23, 18, '#5f7fa6'); disc(c, x + 5, y - 15, 3, GLOW); for (let i = 0; i < 9; i++) r(c, x - 5 - i * .7, y - 14 + i, 1 + i * 1.4, 1, i < 2 ? '#fff0db' : '#4d6b86'); for (let i = 0; i < 6; i++) r(c, x + 4 - i, y - 10 + i, 1 + i * 2, 1, '#6d8fa0'); r(c, x - 11, y - 6, 23, 4, '#8fae72') } },
  string: { name: '牆上小燈串', where: 'wall', cost: 2, w: 62, h: 18, light: [0, -7, 48], draw(c, x, y, on, t) {
    for (let i = -30; i <= 30; i++) r(c, x + i, y - 15 + 7 * (1 - (i / 30) ** 2), 1, 1, '#5c3843'); for (let i = -2; i <= 2; i++) { const a = x + i * 12, b = y - 14 + 7 * (1 - (i * 12 / 30) ** 2); bulb(c, a, b, i, t) } } },
}
// 朋友送的紀念品，不能買，每種一個
Object.assign(ITEMS, {
  acorn: { name: '橡果夜燈', where: 'any', gift: true, w: 16, h: 18, act: 'lamp', light: [0, -8, 50], draw(c, x, y, on) { r(c, x, y - 18, 2, 4, WOOD2); r(c, x - 7, y - 14, 15, 5, '#8a5a40'); r(c, x - 5, y - 16, 11, 2, WOOD); r(c, x - 6, y - 9, 13, 5, on ? '#ffd37a' : '#b98a5e'); r(c, x - 4, y - 4, 9, 3, on ? '#ffc05e' : '#a37750'); r(c, x - 1, y - 1, 3, 1, '#8a5a40'); if (on) r(c, x - 3, y - 8, 4, 3, HOT) } },
  cushion: { name: '貓掌坐墊', where: 'any', gift: true, w: 26, h: 12, act: 'sit', seat: 6, draw(c, x, y) { r(c, x - 12, y - 8, 25, 7, '#d98a5a'); r(c, x - 10, y - 10, 21, 10, '#eda06a'); r(c, x - 3, y - 6, 7, 4, '#fff0db'); for (const a of [-6, -1, 4]) r(c, x + a, y - 9, 3, 2, '#fff0db') } },
  scope: { name: '望遠鏡', where: 'any', gift: true, w: 30, h: 36, act: 'look', draw(c, x, y) { r(c, x, y - 20, 2, 18, WOOD2); for (let i = 0; i < 9; i++) { r(c, x - i, y - 18 + i * 2, 2, 2, WOOD2); r(c, x + i, y - 18 + i * 2, 2, 2, WOOD2) } for (let i = 0; i < 11; i++) r(c, x - 11 + i * 2, y - 20 - i * 1.1, 4, 6, i > 8 ? GLOW : i === 3 ? GLOW : '#5f7fa6'); r(c, x - 13, y - 19, 3, 3, '#33304a') } },
  wheel: { name: '楓葉風車', where: 'out', gift: true, w: 22, h: 38, draw(c, x, y, on, t) { r(c, x, y - 27, 2, 27, WOOD2); for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * Math.PI / 2; for (let d = 2; d < 10; d += 2) r(c, x + Math.cos(a) * d - 1, y - 28 + Math.sin(a) * d - 1, 4, 4, i % 2 ? '#e8764a' : '#ffb066') } r(c, x, y - 28, 2, 2, HOT) } },
  honey: { name: '蜂蜜燈', where: 'any', gift: true, w: 18, h: 19, act: 'lamp', light: [0, -8, 56, '#ffc04a'], draw(c, x, y, on) { r(c, x - 6, y - 18, 13, 4, '#f0d9b5'); r(c, x - 7, y - 14, 15, 14, on ? '#ffbe45' : '#a87a3c'); r(c, x - 5, y - 12, 2, 8, on ? HOT : '#c9a066'); r(c, x - 1, y - 14, 3, 7, on ? '#ffe08a' : '#c39a55'); r(c, x - 3, y - 6, 8, 4, '#fff0db') } },
  moon: { name: '月亮燈', where: 'any', gift: true, w: 28, h: 34, act: 'lamp', light: [0, -20, 104, '#e6dcff'], draw(c, x, y, on) { r(c, x - 7, y - 3, 15, 3, WOOD2); r(c, x, y - 8, 2, 6, WOOD2); disc(c, x, y - 20, 12, on ? '#fff0bd' : '#8d89a8'); const k = on ? '#ecd394' : '#77738f'; r(c, x - 6, y - 25, 4, 3, k); r(c, x + 3, y - 17, 5, 4, k); r(c, x + 1, y - 27, 3, 2, k); r(c, x - 5, y - 15, 3, 2, k) } },
})
// 掛在樹上的東西；鞦韆綁在右邊的樹枝上，可以坐
Object.assign(ITEMS, {
  tstar: { name: '樹上星星', where: 'tree', cost: 1, w: 13, h: 19, light: [0, -6, 34, '#ffd98a'], draw(c, x, y) { r(c, x, y - 19, 1, 9, '#d9bda8'); r(c, x - 1, y - 12, 3, 11, GLOW); r(c, x - 5, y - 8, 11, 3, GLOW); r(c, x - 3, y - 10, 7, 7, GLOW); r(c, x - 1, y - 8, 3, 3, '#fffdf0') } },
  ball: { name: '彩球', where: 'tree', cost: 1, w: 11, h: 14, draw(c, x, y) { r(c, x - 1, y - 13, 3, 3, GLOW); disc(c, x, y - 5, 5, '#d96f5a'); r(c, x - 3, y - 8, 2, 3, '#fff0db'); r(c, x - 5, y - 5, 11, 2, '#7fa3a0') } },
  tlight: { name: '樹上燈串', where: 'tree', cost: 2, w: 64, h: 18, light: [0, -7, 48], draw(c, x, y, on, t) { for (let i = -30; i <= 30; i++) r(c, x + i, y - 15 + 7 * (1 - (i / 30) ** 2), 1, 1, '#5c3843'); for (let i = -2; i <= 2; i++) bulb(c, x + i * 12, y - 14 + 7 * (1 - (i * 12 / 30) ** 2), i, t) } },
  tlamp: { name: '小吊燈', where: 'tree', cost: 1, w: 13, h: 22, light: [0, -6, 44], draw(c, x, y) { r(c, x, y - 22, 1, 9, WOOD2); r(c, x - 4, y - 13, 9, 2, WOOD2); r(c, x - 5, y - 11, 11, 9, '#d96f5a'); r(c, x - 3, y - 10, 7, 7, '#ffd37a'); r(c, x - 1, y - 8, 3, 4, HOT); r(c, x - 4, y - 2, 9, 1, WOOD2) } },
  nest: { name: '小鳥屋', where: 'tree', cost: 2, w: 21, h: 25, draw(c, x, y) { for (let i = 0; i < 5; i++) r(c, x - 2 - i * 2, y - 24 + i * 2, 5 + i * 4, 2, '#b9574e'); r(c, x - 7, y - 14, 15, 13, WOOD3); r(c, x - 7, y - 3, 15, 2, WOOD2); disc(c, x, y - 9, 3, '#3a2430'); r(c, x - 1, y - 5, 3, 1, WOOD2); r(c, x - 2, y - 10, 4, 3, '#ffe06a'); r(c, x + 1, y - 10, 1, 1, '#45364c'); r(c, x + 2, y - 9, 2, 1, '#ff9f5a') } },
  swing: { name: '鞦韆', where: 'tree', cost: 4, w: 24, h: 52, act: 'sit', seat: 9, draw(c, x, y) { r(c, x - 9, y - 52, 1, 43, '#d9bda8'); r(c, x + 9, y - 52, 1, 43, '#d9bda8'); r(c, x - 12, y - 9, 25, 3, WOOD3); r(c, x - 12, y - 6, 25, 1, WOOD2); r(c, x - 8, y - 10, 17, 2, '#d96f5a') } },
})
const BULBS = ['#ffd37a', '#ff9f7a', '#ffe9b0']
const bulb = (c, x, y, i, t) => { r(c, x - 1, y, 3, 1, WOOD2); r(c, x - 1, y + 1, 3, 4, BULBS[Math.abs(i) % 3]); r(c, x, y + 2, 1, 2, HOT); if (Math.sin(t * 1.5 + i * 2) > .7) r(c, x - 2, y + 2, 5, 2, BULBS[Math.abs(i) % 3]) }

// ── 色系 ── 每套給木頭、布料、點綴三組顏色，由深到淺
const FROM = {
  wood: ['#4d2f35', '#7d4d3f', '#a9704e', '#c98f62', '#e0ab78'],
  cloth: ['#8c3f46', '#a54a47', '#b9574e', '#c9665a', '#d96f5a', '#d67a66', '#e08e76'],
  trim: ['#3c4f7c', '#526a9c', '#5f7fa6', '#7fa3a0', '#8fb0c9', '#a8c7bf'],
  tent: ['#6d4350', '#a8644f', '#e2a878', '#f0c9a0'], pot: ['#b9634d', '#d9805e', '#c9ac92', '#e8d2b8'], cap: ['#8c4a50', '#ff8f6b', '#ffa884'], shade: ['#ffd9a0'],
  wall: ['#8c5548', '#a86a55', '#b87a60', '#c98768', '#d99a78', '#e3ab88'], drape: ['#d3765a', '#e88f6e'],
}
const SERIES = {
  oak: { name: '原木', show: ['#c98f62', '#b9574e', '#5f7fa6'] },
  sea: { name: '海鹽', show: ['#eef3f1', '#4a8bbd', '#f0c95c'], wood: ['#5c7486', '#8fa3b0', '#cbd8dc', '#eef3f1', '#ffffff'], cloth: ['#2f5f8a', '#3b75a3', '#4a8bbd', '#5a9dcc', '#5a9dcc', '#7db8dc', '#a5d2ea'], trim: ['#d0a040', '#e6bd5a', '#f0c95c', '#f0c95c', '#f8e09a', '#fff0c0'], tent: ['#34587a', '#5a86a8', '#8cc0dc', '#f7f3e6'], pot: ['#3b75a3', '#5a9dcc', '#a5d2ea', '#e8f3f5'], cap: ['#3f5a78', '#6cb4e0', '#9ad2f0'], shade: ['#e6f2f0'], wall: ['#5c7f96', '#c5d8dc', '#dfeaea', '#8fb8cc', '#a9cedd', '#d5e8ec'], drape: ['#e6bd5a', '#f8dc8c'] },
  berry: { name: '莓果', show: ['#f7dcd4', '#d4638b', '#ab97d0'], wood: ['#8a5a6a', '#b5838d', '#e5b9b9', '#f7dcd4', '#fff0ea'], cloth: ['#a83f66', '#c04f78', '#d4638b', '#e57a9d', '#e57a9d', '#f096b1', '#f8b8c8'], trim: ['#7d6aa8', '#9b86c4', '#ab97d0', '#b9a5dc', '#c9b9e6', '#e2d8f4'], tent: ['#7d3f5c', '#b5688a', '#f0a5bb', '#fff0ea'], pot: ['#c04f78', '#e57a9d', '#e8b4c4', '#fbe0e4'], cap: ['#7d4a66', '#ff85a8', '#ffa8c0'], shade: ['#ffd0d8'], wall: ['#9c5f74', '#f0cfcf', '#f7dfdc', '#dc98a8', '#ecb0bb', '#f8d0d4'], drape: ['#9b86c4', '#c0aee4'] },
  forest: { name: '森林', show: ['#e0cf9a', '#4c946c', '#e0a94e'], wood: ['#5a5a3c', '#8f7f55', '#c4b078', '#e0cf9a', '#f0e4b8'], cloth: ['#2f6b4f', '#3c7d5c', '#4c946c', '#62aa7e', '#62aa7e', '#82c096', '#a9d6b0'], trim: ['#b57a2c', '#d4963c', '#e0a94e', '#e8b95a', '#f0c878', '#f8e0a8'], tent: ['#2f5540', '#4c805f', '#7ab88a', '#e8e0b8'], pot: ['#d4963c', '#f0b85a', '#e0cf9a', '#f5ecc8'], cap: ['#3f6048', '#7cc47e', '#a4dc9c'], shade: ['#f0e8a8'], wall: ['#56784f', '#dccf9e', '#ebe0b8', '#87ab80', '#9dbf92', '#c4dab2'], drape: ['#d4963c', '#f0c878'] },
  night: { name: '星夜', show: ['#7f86ba', '#7460b4', '#f0c45e'], wood: ['#282b4a', '#434a78', '#666da2', '#8d94c6', '#b4baea'], cloth: ['#4a3a80', '#5d4a9a', '#7460b4', '#8b78ca', '#8b78ca', '#a797dd', '#c6baf0'], trim: ['#2f3a78', '#4654a0', '#f0c45e', '#f5d070', '#ffe08a', '#fff0b8'], tent: ['#2f2a5c', '#5a4e96', '#7f74c0', '#ffe08a'], pot: ['#5d4a9a', '#8b78ca', '#8d94c6', '#c8ccf0'], cap: ['#4a4470', '#a58cf0', '#c4b0ff'], shade: ['#dcd0ff'], wall: ['#3a3f70', '#5a6094', '#7078ac', '#6a70a8', '#7f86bc', '#ffe9a8'], drape: ['#d9a840', '#f5d070'] },
  sesame: { name: '黑芝麻', show: ['#2c2d36', '#6a6b77', '#f0e8d6'], wood: ['#17171d', '#2a2b34', '#454651', '#62636f', '#8d8e99'], cloth: ['#23242c', '#30313b', '#3f404b', '#565763', '#565763', '#73747f', '#a3a4ad'], trim: ['#c9bfab', '#e0d6c2', '#f0e8d6', '#f0e8d6', '#faf5e8', '#fffdf5'], tent: ['#17171d', '#30313b', '#4a4b57', '#f0e8d6'], pot: ['#23242c', '#454651', '#62636f', '#8d8e99'], cap: ['#2a2b34', '#565763', '#8d8e99'], shade: ['#f0e8d6'], wall: ['#17171d', '#2f303a', '#454651', '#4c4d59', '#5c5d69', '#d8cfbd'], drape: ['#c9bfab', '#f0e8d6'] },
  soda: { name: '橘子汽水', show: ['#a8e0d2', '#f7844a', '#ffd84f'], wood: ['#2f6f70', '#3f9a94', '#74c8bc', '#a8e0d2', '#d8f5ea'], cloth: ['#d9582f', '#ea6d3c', '#f7844a', '#ff9a5c', '#ff9a5c', '#ffb37a', '#ffd0a0'], trim: ['#e0a020', '#f5bc30', '#ffd84f', '#ffd84f', '#ffe680', '#fff2b0'], tent: ['#c04a28', '#e87840', '#ffb060', '#fff2d8'], pot: ['#3f9a94', '#74c8bc', '#ffc890', '#fff0d8'], cap: ['#a05030', '#ff9a4a', '#ffc070'], shade: ['#ffe9a0'], wall: ['#d07848', '#a8dccf', '#c8ece0', '#f0b088', '#f8c49c', '#ffe0c0'], drape: ['#3f9a94', '#74c8bc'] },
}
// 房子和房間分成幾個部分，每個部分可以各選一個色系
Object.assign(FROM, { roof: ['#7d3d48', '#8c454e', '#a4545a', '#bb6a66'], brick: ['#9a7468', '#b38c7c', '#c98d6e', '#e3ab84'], door: ['#6d4350', '#7d4d3f', '#824a52', '#9a5b5f', '#e88f6e'], fence: ['#9a7560', '#b98f70', '#c9a27e'], floor: ['#96604a', '#b87a58', '#c68a66'] })
const FLOOR = { sea: ['#8fa9b5', '#b9ccd2', '#d3e1e4'], berry: ['#b98a90', '#dcb3b0', '#ecccc6'], forest: ['#a08a58', '#c9b27c', '#dcc898'], night: ['#343a66', '#4b5286', '#626a9e'], soda: ['#c98a58', '#eab27c', '#f5cb9c'], sesame: ['#26262e', '#3a3b45', '#50515c'] }
for (const [id, v] of Object.entries(SERIES)) if (id !== 'oak') { const { wood: w, cloth: c, trim: t } = v; Object.assign(v, { roof: [c[0], c[1], c[2], c[3]], brick: [w[1], w[2], w[2], w[3]], door: [w[1], w[1], t[0], t[2], v.drape[1]], fence: [w[1], w[2], w[3]], floor: FLOOR[id] }) }
const HOUSE = { roof: '屋頂', brick: '外牆', door: '門和窗', fence: '籬笆' }, ROOM = { wall: '牆壁', drape: '窗簾', floor: '地板' }
const dyeParts = (look, f) => { skin = {}; for (const [part, id] of Object.entries(look)) if (SERIES[id]?.wood && FROM[part]) for (const k of part === 'wall' ? ['wall', 'wood', 'tent'] : [part]) FROM[k].forEach((c, i) => { skin[c] = SERIES[id][k][i] }); if (SERIES[look.wall]?.wood) { skin['#824a52'] = SERIES[look.wall].door[2]; skin['#9a5b5f'] = SERIES[look.wall].door[3] } f(); skin = null }
for (const v of Object.values(SERIES)) for (const key in v) if (Array.isArray(v[key]) && v !== SERIES.oak) v[key] = v[key].map(c => soft(c, key === 'cloth' || key === 'cap' ? 74 : 58))
const SKIN = Object.fromEntries(Object.entries(SERIES).map(([id, v]) => [id, id === 'oak' ? null : Object.fromEntries(Object.keys(FROM).flatMap(k => FROM[k].map((c, i) => [c, v[k][i]])))]))
const dyed = (id, f) => { skin = SKIN[id] || null; f(); skin = null }
// 成套組合：[家具, 左右, 前後]，一次買齊便宜 2 顆星
const SETS = [
  { name: '午茶組', s: 'out', items: [['rug', 0, 8], ['chair', -32, 0], ['table', 0, -4], ['chair', 32, 0]] },
  { name: '露營組', s: 'out', items: [['tent', 0, 0], ['mush', -42, 6], ['stool', 40, 8], ['lantern', 58, 4]] },
  { name: '花園組', s: 'out', items: [['bench', 0, 0], ['pot', -36, 2], ['pot', 36, 2], ['post', 54, 0]] },
  { name: '閱讀角', s: 'in', items: [['rug2', 0, 24], ['shelf', -36, -14], ['sofa', 4, 0], ['lamp', 34, -2]] },
  { name: '工作角', s: 'in', items: [['desk', 0, 0], ['stool', -6, 14], ['plant', 40, 0], ['lamp', -36, 0]] },
  { name: '音樂角', s: 'in', items: [['rug', 0, 20], ['radio', -26, -4], ['stool', 6, 6], ['plant', 36, -4]] },
]
// 組合折掉的 2 顆星記在貴的家具上，收起來時付多少就退多少
const paid = i => i.p ?? (ITEMS[i.k].cost || 0)
const setCost = t => t.items.reduce((n, [k]) => n + ITEMS[k].cost, 0) - 2

// ── 存檔 ──
const KEY = 'star-home-1'
const START = () => ({ night: 1, stars: 2, left: 5, carrots: 3, seen: false, friends: [], talk: {}, tree: 'oak', house: { roof: 'oak', brick: 'oak', door: 'oak', fence: 'oak' }, room: { wall: 'oak', drape: 'oak', floor: 'oak' }, met: 0, best: 0, gave: 2, tried: {}, items: starter() })
// 每個人一開始就有的：門口能看書，屋裡能寫程式（送的，收起來不退星星）
const GIVEN = [{ k: 'books', s: 'out', x: 384, y: 270, c: 'berry', p: 0 }, { k: 'desk', s: 'in', x: 162, y: 252, c: 'oak', p: 0 }]
const starter = () => [
  { k: 'table', s: 'out', x: 250, y: 274, c: 'sea' }, { k: 'chair', s: 'out', x: 220, y: 277, c: 'sea' }, { k: 'chair', s: 'out', x: 281, y: 277, c: 'sea' }, { k: 'lantern', s: 'out', x: 300, y: 247 }, { k: 'lantern', s: 'out', x: 361, y: 247 }, { k: 'jar', s: 'out', x: 197, y: 288, c: 'sea' }, { k: 'pot', s: 'out', x: 418, y: 248, c: 'sea' }, { ...GIVEN[0] },
  { k: 'bed', s: 'in', x: 366, y: 256, c: 'sea' }, { k: 'rug', s: 'in', x: 243, y: 290, c: 'berry' }, { k: 'stool', s: 'in', x: 210, y: 276, c: 'forest' }, { k: 'lantern', s: 'in', x: 325, y: 244 }, { ...GIVEN[1] }]
let save = START()
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.items)) { save = { ...START(), ...s }; if (s.wall && !s.room) save.room = { wall: s.wall, drape: s.wall, floor: 'oak' }; delete save.wall; save.items = save.items.filter(i => ITEMS[i.k]) } } catch {}
let dirty = true                              // 家具或燈有變動時，才重新算一次燈光
// 以前就在玩的人也補送一次，找空位放，不壓到原本的家具
if (save.items.length && !JSON.parse(localStorage.getItem(KEY) || '{"gave":true}').gave) {
  for (const [n, spots] of [[0, [[384, 270], [384, 300], [430, 290], [340, 320], [110, 285], [420, 335], [60, 340]]], [1, [[162, 252], [300, 300], [150, 310], [230, 262], [380, 310], [260, 325]]]]) {
    const v = GIVEN[n], d = ITEMS[v.k]; if (save.items.some(i => i.s === v.s && ITEMS[i.k].act === d.act)) continue
    const free = ([x, y]) => !save.items.some(i => i.s === v.s && !ITEMS[i.k].flat && !['wall', 'tree'].includes(ITEMS[i.k].where) && Math.abs(i.x - x) < (ITEMS[i.k].w + d.w) / 2 + 2 && Math.abs(i.y - y) < 34), [x, y] = spots.find(free) || spots[0]
    save.items.push({ ...v, x, y })
  }
  save.gave = 1
}
// 預設不再放蘑菇燈：還擺在原位、沒動過的才收走，星星照退
if (save.gave !== 2) { const n = save.items.findIndex(i => i.k === 'mush' && i.s === 'out' && i.x === 152 && i.y === 268); if (n >= 0) save.stars += paid(save.items.splice(n, 1)[0]); save.gave = 2 }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)) } catch {} }
const store = () => { dirty = true; note(); keep() }

// ── 聲音 ──
const sound = (() => {
  const Ctx = window.AudioContext || window.webkitAudioContext
  let ctx, tune, bus, amb, home = false, fxOn = true, on = true, next = 0, bar = 0, chirp = 0
  try { fxOn = localStorage.getItem('star-fx') !== 'off'; on = localStorage.getItem('star-music') !== 'off' } catch {}
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  // 屋裡屋外是同一首曲子。屋裡放慢、低八度，再濾掉高音，像隔著毯子聽
  const newBus = () => { bus = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = home ? 1100 : 9000; bus.connect(f).connect(tune) }
  const place = inside => { if (inside === home) return; home = inside; if (!ctx) return; const old = bus; old.gain.setTargetAtTime(0, ctx.currentTime, .25); setTimeout(() => old.disconnect(), 5000); newBus(); bus.gain.setValueAtTime(0, ctx.currentTime); bus.gain.setTargetAtTime(1, ctx.currentTime + .3, .4); next = ctx.currentTime + .5; bar -= bar % 4 }
  const start = () => { if (!Ctx) return false; if (!ctx) { ctx = new Ctx(); tune = ctx.createGain(); tune.gain.value = on ? .5 : 0; tune.connect(ctx.destination); newBus(); amb = ctx.createGain(); amb.gain.value = .5; amb.connect(ctx.destination) } if (ctx.state === 'suspended') ctx.resume(); return true }
  const note = (to, at, f, len, vol, type = 'triangle', slide = f) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(slide, at + len); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(vol, at + .012); v.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(v).connect(to); o.start(at); o.stop(at + len + .02) }
  const FX = {
    step: t => note(amb, t, 180, .05, .05, 'triangle', 110), hop: t => note(amb, t, 290, .15, .1, 'triangle', 600),
    star: t => [76, 81, 88].forEach((n, i) => note(amb, t + i * .08, hz(n), .4, .12)), fall: t => note(amb, t, 1500, .7, .035, 'sine', 700),
    door: t => { note(amb, t, 230, .2, .08, 'square', 480); note(amb, t + .22, 170, .2, .2, 'triangle', 70) }, sit: t => note(amb, t, 240, .16, .14, 'triangle', 130),
    click: t => note(amb, t, 620, .06, .1, 'triangle', 420), put: t => { note(amb, t, 200, .1, .2, 'triangle', 90); note(amb, t + .06, hz(79), .2, .07) }, no: t => note(amb, t, 220, .18, .12, 'triangle', 170),
    catch: (t, i = 0) => note(amb, t, hz(PENTA[Math.min(i, 5)] + (i > 5 ? 12 : 0)), .28, .13), bell: t => [88, 93].forEach((n, i) => note(amb, t + i * .16, hz(n), 1.4, .1, 'sine')), gift: t => [72, 76, 79, 84, 88].forEach((n, i) => note(amb, t + i * .1, hz(n), .6, .12)),
    voice: (t, i = 70) => [0, 3, -2, 2].forEach((d, n) => note(amb, t + n * .085, hz(i + d), .08, .07, 'triangle', hz(i + d + 1))),
    munch: t => [0, .12, .24].forEach(d => note(amb, t + d, 300, .06, .12, 'square', 160)), sleep: t => [84, 79, 76, 72].forEach((n, i) => note(amb, t + i * .28, hz(n), .9, .1)),
  }
  // 音樂：慢慢的四個和弦，上面隨機放幾個音，像音樂盒
  const CH = [[48, 55, 64], [45, 52, 60], [41, 57, 60], [43, 50, 59]], PENTA = [72, 74, 76, 79, 81, 84]
  const tick = inside => {
    if (!ctx || document.hidden) return
    const now = ctx.currentTime
    place(inside)
    if (on) {
      const beat = home ? .56 : .34, low = home ? 12 : 0, long = home ? 1.7 : 1
      next = Math.max(next, now + .05)
      while (next < now + 1) {
        CH[bar % 4].forEach((n, i) => note(bus, next + i * beat, hz(n), 2.6 * long, .16))
        for (let i = 1; i < 8; i++) if (hash(bar * 8 + i) > .5) note(bus, next + i * beat, hz(PENTA[Math.floor(hash(bar * 13 + i) * 6)] - low), 1.5 * long, home ? .13 : .1, 'sine')
        next += beat * 8; bar++
      }
    }
    if (fxOn && now > chirp) { if (inside) { note(amb, now, 900 + Math.random() * 1400, .025, .035, 'square', 300); chirp = now + .1 + Math.random() * .7 } else { for (let i = 0; i < 3; i++) note(amb, now + i * .07, 3900, .045, .009, 'sine'); chirp = now + 1.6 + Math.random() * 3 } }
  }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume() })
  const label = () => { $('music').textContent = on ? '開' : '關'; $('music').setAttribute('aria-pressed', on); $('fx').textContent = fxOn ? '開' : '關'; $('fx').setAttribute('aria-pressed', fxOn) }
  const music = () => { if (!start()) return; on = !on; try { localStorage.setItem('star-music', on ? 'on' : 'off') } catch {} tune.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, .15); label() }
  label()
  return { fx: (k, i) => { if (fxOn && ctx) FX[k](ctx.currentTime + .01, i) }, start, tick, music, get on() { return on }, toggle() { fxOn = !fxOn; try { localStorage.setItem('star-fx', fxOn ? 'on' : 'off') } catch {} start(); label() } }
})()

// ── 背景 ──
const DOOR = { x: 330, y: 240 }, EXIT = { x: 103, y: 222 }, FIRE = { x: 243, y: 222 }
const PATCH = [92, 108, 124].map(x => ({ x, y: 322 }))
function paintOut() {
  const cvs = canvas(W, H), c = cvs.getContext('2d')
  const sky = ['#2c3a6e', '#33437a', '#3d4c85', '#4c588f', '#625f94', '#7f6a96', '#a37c93']
  sky.forEach((k, i) => { const y = i * 29; r(c, 0, y, W, 31, k); if (i) for (let x = 0; x < W; x += 4) { r(c, x, y - 2, 2, 1, k); r(c, x + 2, y - 4, 1, 1, k) } })
  for (let i = 0; i < 130; i++) { const big = hash(i + 7) > .88 ? 2 : 1; r(c, hash(i) * W, hash(i + 99) * 165, big, big, i % 3 ? '#b7c3e6' : '#fff0bd') }
  disc(c, 196, 134, 21, '#4a5890'); disc(c, 196, 134, 16, '#6a71a0'); disc(c, 196, 134, 12, '#ffe9b0'); r(c, 190, 129, 4, 3, '#eccb8c'); r(c, 198, 137, 5, 3, '#eccb8c'); r(c, 199, 127, 2, 2, '#eccb8c')
  const hill = (base, amp, step, seed, col) => { for (let x = 0; x < W; x += 2) { const y = base - amp * (.5 + .32 * Math.sin(x / step + seed) + .18 * Math.sin(x / (step * .37) + seed * 3)); r(c, x, y, 2, H - y, col) } }
  hill(200, 40, 40, 1, '#5d6b98'); hill(208, 26, 26, 4, '#4d6b86')
  for (let i = 0; i < 34; i++) { const x = i * 15 + hash(i + 3) * 10, n = 6 + Math.floor(hash(i + 40) * 5); r(c, x - 1, 208, 3, 8, '#5a4a55'); for (let j = 0; j < n; j++) { const w = 4 + j * 2; r(c, x - w / 2, 210 - (n - j) * 4, w, 4, j % 3 === 2 ? '#4d7d7c' : '#406d70') } }
  // 草地
  r(c, 0, 208, W, H, '#6d9a6c'); r(c, 0, 262, W, H, '#77a56e'); r(c, 0, 336, W, H, '#669464'); r(c, 0, 372, W, H, '#557f5c')
  for (const [y, k] of [[208, '#6d9a6c'], [262, '#77a56e'], [336, '#6d9a6c'], [372, '#669464']]) for (let x = 0; x < W; x += 3) if (hash(x + y) > .45) r(c, x, y - 1 - (hash(x) > .7), 2, 2, y === 336 ? '#669464' : y === 372 ? '#557f5c' : k)
  // 籬笆
  const F = FENCES[save.house.fence]
  if (F?.draw) { mute = 74; for (let x = 0; x < W; x += F.step) if (x <= 262 - F.step + 13 || x >= 412) F.draw(c, x); mute = 0 }
  else dyeParts({ fence: save.house.fence }, () => { for (let x = 0; x < W; x += 13) { if (x > 262 && x < 412) continue; r(c, x + 3, 212, 5, 19, '#c9a27e'); r(c, x + 4, 210, 3, 2, '#c9a27e'); r(c, x + 7, 213, 1, 18, '#9a7560'); r(c, x, 217, 13, 3, '#b98f70'); r(c, x, 225, 13, 2, '#b98f70') } })
  // 從門口彎出去的小路
  for (let i = 0; i <= 130; i++) { const y = 240 + i, x = 330 - Math.sin(i / 130 * 1.7) * 62 - i * .3, w = 13 + i * .11; r(c, x - w, y, w * 2, 1, '#c4a37e'); r(c, x - w, y, 2, 1, '#a5866a'); r(c, x + w - 2, y, 2, 1, '#a5866a') }
  for (let i = 0; i < 26; i++) { const a = i * 5, x = 330 - Math.sin(a / 130 * 1.7) * 62 - a * .3; r(c, x - 9 + hash(i) * 14, 242 + a, 5, 2, i % 2 ? '#d9bb94' : '#b0906f') }
  for (let i = 0; i < 90; i++) { const x = hash(i + 300) * W, y = 238 + hash(i + 500) * 180, a = y - 240, px = 330 - Math.sin(Math.min(a, 130) / 130 * 1.7) * 62 - a * .3; if (Math.abs(x - px) < 32 || (x > 74 && x < 142 && y > 304 && y < 332)) continue; r(c, x, y, 5, 2, '#5b8a5f'); r(c, x + 1, y - 2, 1, 2, '#5b8a5f'); r(c, x + 3, y - 1, 1, 1, '#5b8a5f'); if (i % 3 === 0) { r(c, x + 2, y - 4, 3, 3, i % 2 ? '#ffd9b0' : '#ffab94'); r(c, x + 3, y - 3, 1, 1, '#fff7d4') } }
  // 菜圃
  r(c, 78, 310, 62, 18, '#7a5148'); r(c, 80, 312, 58, 14, '#8f6152'); for (let i = 0; i < 9; i++) r(c, 83 + i * 6, 315 + i % 3 * 3, 3, 1, '#7a5148')
  bigTree(c)
  dyeParts({ ...save.house, fence: 'oak' }, () => house(c)); dressHouse(c)
  return cvs
}
// ── 大樹 ── 每種樹有自己的樹形、枝幹和葉子。右邊都留一根粗枝，鞦韆和燈串綁在上面
const LEAF = {
  round: (c, x, y, k) => { r(c, x - 1, y, 4, 2, k); r(c, x, y - 1, 2, 1, k) },
  petal: (c, x, y, k, i) => { r(c, x - 1, y, 3, 1, k); r(c, x, y - 1, 1, 3, k); if (i % 5 === 0) { r(c, x - 2, y - 1, 5, 3, k); r(c, x - 1, y - 2, 3, 5, k); r(c, x, y, 1, 1, '#d8577f') } },
  maple: (c, x, y, k, i) => { r(c, x, y - 2, 1, 5, k); r(c, x - 2, y, 5, 1, k); r(c, x - 1, y + 1, 3, 1, k); if (i % 3) { r(c, x - 2, y - 1, 1, 1, k); r(c, x + 2, y - 1, 1, 1, k); r(c, x - 1, y - 1, 3, 1, k) } },
  fan: (c, x, y, k) => { r(c, x - 2, y - 1, 5, 2, k); r(c, x - 1, y + 1, 3, 1, k); r(c, x, y + 2, 1, 2, k) },
}
// 一團葉子：先鋪暗底，再由暗到亮疊上一片片葉子，左上角受光
function puff(c, x, y, rx, ry, pal, leaf, seed = 0, thick = .3) {
  for (let j = -ry; j <= ry; j++) { const w = Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) * rx * (.86 + hash(j + seed) * .12); r(c, x - w, y + j, w * 2, 1, pal[0]) }
  const all = Array.from({ length: Math.round(rx * ry * thick) }, (_, i) => { const a = hash(i + seed) * 6.283, d = Math.sqrt(hash(i + seed + 400)) * 1.04, u = Math.cos(a) * d, v = Math.sin(a) * d; return { i, x: x + u * rx, y: y + v * ry, l: .46 - v * .42 - u * .22 + (hash(i + seed + 800) - .5) * .42 } })
  all.sort((a, b) => a.l - b.l).forEach(p => LEAF[leaf](c, Math.round(p.x), Math.round(p.y), pal[clamp(Math.floor(p.l * pal.length), 0, pal.length - 1)], p.i))
}
// 枝幹：從一點畫到另一點，由粗變細，右邊有陰影
function limb(c, x0, y0, x1, y1, w0, w1, col, dark, bend = 0) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let i = 0; i <= n; i++) { const t = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * t)), x = x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * bend, y = y0 + (y1 - y0) * t, flat = Math.abs(x1 - x0) > Math.abs(y1 - y0); if (flat) { r(c, x, y - w / 2, 1, w, col); r(c, x, y + w / 2 - 1, 1, 1, dark) } else { r(c, x - w / 2, y, w, 1, col); r(c, x + w / 2 - Math.max(1, w * .3), y, Math.max(1, w * .3), 1, dark) } } }
const roots = (c, x, w, col, dark) => { for (let i = 0; i < 6; i++) r(c, x - w / 2 - i, 237 + i, w + i * 2, 1, i > 3 ? dark : col) }
const litter = (c, cols, leaf, n, seed) => { for (let i = 0; i < n; i++) { const x = 4 + hash(i + seed) * 126, y = 243 + hash(i + seed + 50) * 24 * (1 - Math.abs(x - 60) / 110); leaf ? LEAF[leaf](c, Math.round(x), Math.round(y), cols[i % cols.length], i) : r(c, x, y, 2, 1, cols[i % cols.length]) } }
const TREES = {
  oak: { name: '大橡樹', note: '樹幹上有個小樹洞', draw(c) {
    const b = '#80594a', d = '#5f4039', p = ['#355f4c', '#447559', '#588d66', '#74a674', '#93bd83']
    roots(c, 59, 17, b, d); limb(c, 59, 240, 58, 176, 18, 15, b, d); limb(c, 62, 192, 101, 187, 7, 4, b, d); limb(c, 55, 190, 26, 166, 7, 4, b, d)
    for (let i = 0; i < 12; i++) r(c, 52 + hash(i) * 10, 196 + i * 3.6, 1, 4, d)
    r(c, 54, 206, 9, 11, d); r(c, 55, 205, 7, 13, d); r(c, 56, 207, 6, 9, '#2b1b22'); r(c, 57, 210, 1, 2, GLOW); r(c, 60, 210, 1, 2, GLOW)
    puff(c, 28, 165, 24, 17, p, 'round', 1); puff(c, 88, 166, 23, 16, p, 'round', 2); puff(c, 42, 140, 24, 18, p, 'round', 3); puff(c, 76, 141, 23, 18, p, 'round', 4); puff(c, 58, 160, 31, 20, p, 'round', 5); puff(c, 58, 128, 20, 13, p, 'round', 6)
    for (let i = 0; i < 11; i++) { const x = 14 + hash(i + 70) * 88, y = 146 + hash(i + 80) * 30; r(c, x, y, 3, 1, '#7a5040'); r(c, x, y + 1, 3, 2, '#d9a566') } } },
  sakura: { name: '櫻花樹', note: '滿開的花，花瓣會慢慢飄下來', fall: ['petal', ['#ffd0dc', '#fff0f4', '#f8b4c8']], draw(c) {
    const b = '#5d4149', d = '#3f2b36', p = ['#b86384', '#d983a0', '#f0a6bc', '#fbc9d6', '#fff0f4']
    litter(c, ['#f8c4d2', '#fff0f4', '#e9a0b6'], null, 60, 11); roots(c, 56, 11, b, d)
    limb(c, 56, 240, 62, 200, 12, 9, b, d, -4); limb(c, 62, 202, 40, 158, 8, 3, b, d, -3); limb(c, 62, 202, 78, 150, 7, 3, b, d, 5); limb(c, 63, 196, 102, 186, 6, 3, b, d); limb(c, 48, 178, 16, 168, 4, 2, b, d); limb(c, 74, 172, 104, 160, 4, 2, b, d); limb(c, 62, 200, 60, 132, 5, 2, b, d, 2)
    for (let i = 0; i < 9; i++) r(c, 53 + i % 3 * 2, 204 + i * 4, 4, 1, '#8a6a6e')
    puff(c, 18, 163, 18, 11, p, 'petal', 21, .42); puff(c, 40, 146, 20, 13, p, 'petal', 22, .42); puff(c, 62, 128, 22, 14, p, 'petal', 23, .42); puff(c, 84, 146, 20, 12, p, 'petal', 24, .42); puff(c, 102, 162, 16, 10, p, 'petal', 25, .42); puff(c, 62, 160, 14, 8, p, 'petal', 26, .42)
    for (let i = 0; i < 9; i++) { const x = 6 + i * 12.5, y = 168 + hash(i + 5) * 6; if (x > 46 && x < 74) continue; for (let j = 0; j < 4 + hash(i) * 3; j++) { r(c, x, y + j * 3, 1, 3, '#c98aa0'); LEAF.petal(c, Math.round(x + hash(i + j * 3) * 2 - 1), Math.round(y + j * 3), p[2 + (i + j) % 3], j) } } } },
  maple: { name: '楓樹', note: '一層一層的枝葉，紅黃交錯', fall: ['maple', ['#e8553a', '#ff9a45', '#ffc95e']], draw(c) {
    const b = '#6f4a44', d = '#4a3034', p = ['#7c2c30', '#a93a33', '#d2513a', '#f07a3c', '#ffb14f'], q = ['#8f3a2c', '#c25a2e', '#e8873a', '#ffb14f', '#ffd976']
    litter(c, ['#d2513a', '#f07a3c', '#ffb14f', '#a93a33'], 'maple', 34, 31); roots(c, 58, 14, b, d)
    limb(c, 55, 240, 44, 160, 9, 4, b, d, -5); limb(c, 60, 240, 74, 150, 9, 3, b, d, 5); limb(c, 57, 237, 60, 130, 7, 2, b, d); limb(c, 66, 194, 102, 186, 5, 3, b, d); limb(c, 48, 186, 14, 176, 4, 2, b, d)
    puff(c, 20, 173, 21, 7, p, 'maple', 41, .5); puff(c, 98, 170, 18, 7, q, 'maple', 42, .5); puff(c, 38, 156, 26, 8, q, 'maple', 43, .5); puff(c, 82, 153, 25, 8, p, 'maple', 44, .5); puff(c, 56, 138, 27, 9, p, 'maple', 45, .5); puff(c, 62, 121, 17, 8, q, 'maple', 46, .5); puff(c, 60, 168, 15, 6, p, 'maple', 47, .5) } },
  ginkgo: { name: '銀杏', note: '高高的一棵，地上鋪滿金黃小扇子', fall: ['fan', ['#ffe06a', '#f5c840', '#fff0a0']], draw(c) {
    const b = '#a08c78', d = '#6f5f56', p = ['#a2721f', '#cc9628', '#ecbd3a', '#ffdc5e', '#fff3a4']
    disc(c, 60, 252, 50, '#b98f34', .2); disc(c, 58, 251, 42, '#d9b144', .17); litter(c, ['#ffdc5e', '#ecbd3a', '#fff3a4'], 'fan', 58, 51); roots(c, 59, 12, b, d)
    limb(c, 59, 240, 59, 112, 13, 3, b, d); limb(c, 60, 196, 101, 187, 5, 3, b, d); limb(c, 58, 198, 30, 178, 4, 2, b, d); for (let i = 0; i < 14; i++) r(c, 54 + i % 3 * 3, 190 + i * 3.4, 1, 3, i % 2 ? d : '#c4b29c')
    puff(c, 34, 176, 17, 10, p, 'fan', 61, .42); puff(c, 84, 173, 18, 10, p, 'fan', 62, .42); puff(c, 59, 168, 24, 13, p, 'fan', 63, .42); puff(c, 44, 150, 17, 12, p, 'fan', 64, .42); puff(c, 75, 148, 16, 12, p, 'fan', 65, .42); puff(c, 59, 131, 16, 13, p, 'fan', 66, .42); puff(c, 59, 113, 9, 11, p, 'fan', 67, .5) } },
  pine: { name: '雪松', note: '枝條上積著厚厚的雪，還結了松果', fall: ['snow', ['#ffffff', '#dfe9fa']], draw(c) {
    const b = '#6b4d42', d = '#48332f', n = ['#1f4744', '#2c5d55', '#3d7667', '#56907a']
    disc(c, 60, 250, 46, '#c3d3e8', .18); disc(c, 57, 249, 40, '#eef5ff', .15); roots(c, 59, 12, b, d); limb(c, 59, 240, 59, 110, 13, 2, b, d); limb(c, 60, 193, 102, 187, 5, 3, b, d)
    for (let k = 6; k >= 0; k--) { // 一層層下垂的枝條，由下往上畫
      const y = 112 + k * 13, w = 9 + k * 6.6
      for (let x = -w; x <= w; x++) { const u = Math.abs(x) / w, top = y + u * u * 9 + (k ? 0 : u * 6), len = 9 + hash(x + k * 31) * 5; r(c, 59 + x, top - (1 - u) * 7, 1, len, n[Math.abs(Math.round(x)) % 3 === 0 ? 0 : 1]); if (hash(x + k * 17) > .45) r(c, 59 + x, top + len * .25, 1, len * .35, n[x < 0 ? 3 : 2]) }
      for (let x = -w; x <= w; x += 1) { const u = Math.abs(x) / w, top = y + u * u * 9 + (k ? 0 : u * 6) - (1 - u) * 7, lump = 1.6 + Math.abs(Math.sin(x * .42 + k)) * 2.6; if (Math.sin(x * .21 + k * 2) > -.55) { r(c, 59 + x, top - 1, 1, lump + 1, x < w * .3 ? '#f8fbff' : '#cfdcf0') } }
      if (k > 1) for (const s of [-1, 1]) { const x = 59 + s * w * (.45 + hash(k) * .2), t = y + 11; r(c, x - 1, t, 3, 5, '#8a5f48'); r(c, x - 1, t + 1, 3, 1, '#b5835f'); r(c, x - 1, t + 3, 3, 1, '#b5835f') }
    }
    r(c, 58, 97, 2, 9, n[2]); star(c, 59, 99, 1) } },
  moonleaf: { name: '月光樹', note: '銀白色的垂枝，掛著小月亮', fall: ['spark', ['#e4e0ff', '#fff0bd', '#b8b0ff']], draw(c) {
    const b = '#b9b6d8', d = '#77749f', p = ['#45458c', '#6160b0', '#8482d4', '#aeabf0', '#e2e0ff']
    roots(c, 56, 12, b, d); limb(c, 54, 240, 62, 160, 13, 7, b, d, -9); limb(c, 60, 176, 34, 134, 6, 3, b, d, -5); limb(c, 61, 172, 84, 134, 6, 3, b, d, 6); limb(c, 58, 196, 102, 187, 5, 3, b, d); for (let i = 0; i < 7; i++) r(c, 47 + i % 2 * 3, 194 + i * 6, 3, 1, '#dcdaf2')
    puff(c, 30, 142, 22, 12, p, 'round', 81); puff(c, 88, 142, 21, 12, p, 'round', 82); puff(c, 58, 126, 28, 14, p, 'round', 83)
    for (let i = 0; i < 25; i++) { const x = 8 + i * 4.2, len = 16 + hash(i + 7) * 26 + (Math.abs(x - 59) > 24 ? 10 : -6), y0 = 143 + hash(i) * 6; for (let j = 0; j < len; j += 2) { const q = x + Math.sin(j * .12 + i) * 1.5; r(c, q, y0 + j, 1, 2, p[1 + i % 3]); if (j % 4 === 0) r(c, q + (j % 8 ? 1 : -1), y0 + j, 1, 2, p[2 + (i + j) % 3]) } r(c, x + Math.sin(len * .12 + i) * 1.5 - 1, y0 + len, 2, 2, '#fff7d4') }
    for (const [x, y] of [[22, 160], [42, 151], [78, 152], [97, 164], [60, 140]]) { r(c, x, y - 4, 1, 4, '#d9d6f5'); r(c, x - 1, y, 4, 1, GLOW); r(c, x - 2, y + 1, 2, 4, GLOW); r(c, x - 1, y + 5, 4, 1, GLOW); r(c, x + 2, y + 1, 1, 1, GLOW); r(c, x + 2, y + 4, 1, 1, GLOW) } } },
}
const bigTree = (c, kind = save.tree) => { mute = 104; (TREES[kind] || TREES.oak).draw(c); mute = 0 }
// 飄落的東西也跟著樹種
function drift(k, col, spin) { if (k === 'petal') { r(g, 0, 0, spin ? 3 : 2, 2, col); if (spin) r(g, 1, -1, 1, 1, col) } else if (k === 'maple') LEAF.maple(g, 0, 0, col, spin ? 1 : 3); else if (k === 'fan') LEAF.fan(g, 0, 0, col); else if (k === 'snow') r(g, 0, 0, spin ? 2 : 1, spin ? 2 : 1, col); else { r(g, -1, 0, 3, 1, col); r(g, 0, -1, 1, 3, col) } }

// ── 房子的個性 ── 每個色系的屋頂、外牆、門窗、籬笆都有自己的材質和小物
const roofRow = i => [258 + i * 5, 174 - i * 4, 164 - i * 10]
const leafy = (c, x, y, i) => { const k = ['#3c7d5c', '#4c946c', '#6fb47f', '#94cc92'][i % 4]; r(c, x - 1, y, 4, 2, k); r(c, x, y - 1, 2, 4, k) }
const berryDot = (c, x, y) => { r(c, x, y, 5, 3, '#e8486f'); r(c, x + 1, y + 3, 3, 1, '#e8486f'); r(c, x + 2, y + 4, 1, 1, '#c93a5e'); r(c, x + 1, y - 1, 3, 1, '#6fb47f'); r(c, x + 1, y + 1, 1, 1, '#ffe0a0'); r(c, x + 3, y + 2, 1, 1, '#ffe0a0') }
const heart = (c, x, y, k) => { r(c, x, y, 2, 2, k); r(c, x + 3, y, 2, 2, k); r(c, x, y + 1, 5, 2, k); r(c, x + 1, y + 3, 3, 1, k); r(c, x + 2, y + 4, 1, 1, k) }
const slice = (c, x, y, rad) => { disc(c, x, y, rad, '#f07a2c'); disc(c, x, y, rad - 1, '#fff2d8'); disc(c, x, y, rad - 2, '#ffa648'); r(c, x - rad + 2, y, rad * 2 - 3, 1, '#fff2d8'); r(c, x, y - rad + 2, 1, rad * 2 - 3, '#fff2d8'); for (let i = 2; i < rad - 2; i++) for (const s of [-1, 1]) { r(c, x + i * s, y + i, 1, 1, '#fff2d8'); r(c, x + i * s, y - i, 1, 1, '#fff2d8') } }
const awning = (c, a, w, k1, k2) => { for (let i = 0; i < (w + 8) / 6; i++) { const q = Math.min(6, w + 8 - i * 6); r(c, a - 4 + i * 6, 192, q, 7, i % 2 ? k1 : k2); r(c, a - 3 + i * 6, 199, Math.max(1, q - 2), 2, i % 2 ? k1 : k2) } r(c, a - 4, 192, w + 8, 1, 'rgba(60,30,40,.25)') }
const WINS = [[276, 30], [357, 40]]
const ROOFS = {
  oak: { note: '木瓦屋頂', draw(c) { for (let i = 0; i < 12; i++) { const [x, y, w] = roofRow(i); for (let j = 3; j < w - 4; j += 9) if (hash(i * 40 + j) > .6) r(c, x + j, y + 1, 6, 1, '#cf8278') } } },
  sea: { note: '魚鱗瓦和海鷗', draw(c) {
    for (let i = 0; i < 12; i++) { const [x, y, w] = roofRow(i); for (let j = (i % 2) * 4; j < w - 6; j += 8) { r(c, x + j, y, 1, 3, '#2f5f8a'); r(c, x + j + 1, y + 3, 1, 1, '#2f5f8a'); r(c, x + j + 6, y + 3, 1, 1, '#2f5f8a'); r(c, x + j + 2, y + 4, 4, 1, '#2f5f8a'); r(c, x + j + 2, y + 1, 3, 1, '#7db8dc') } }
    r(c, 325, 112, 1, 14, '#e8f3f5'); r(c, 318, 114, 15, 1, '#e8f3f5'); r(c, 316, 113, 3, 3, '#f0c95c'); r(c, 319, 110, 11, 1, '#f0c95c')
    r(c, 349, 118, 11, 5, '#fff'); r(c, 346, 119, 4, 3, '#a9bccb'); r(c, 351, 117, 6, 4, '#c3d2dd'); r(c, 358, 113, 5, 6, '#fff'); r(c, 363, 115, 3, 2, '#f5b13c'); r(c, 360, 114, 1, 1, '#22303f'); r(c, 352, 123, 1, 3, '#f5b13c'); r(c, 356, 123, 1, 3, '#f5b13c') } },
  berry: { note: '鮮奶油屋簷和大草莓', draw(c) {
    for (let j = 0; j < 164; j++) { const h = 4 + Math.abs(Math.sin(j * .19)) * 5 + (Math.floor(j / 17) % 3) * 1.5; r(c, 258 + j, 173, 1, h, '#fff4ee'); r(c, 258 + j, 173 + h - 1, 1, 1, '#f2cfd0') } for (let i = 0; i < 26; i++) { const n = 1 + i % 10, [x, y, w] = roofRow(n); r(c, x + 8 + hash(i) * (w - 16), y + 1, i % 2 ? 3 : 1, i % 2 ? 1 : 3, ['#fff4ee', '#ffe08a', '#c9b9e6'][i % 3]) }
    r(c, 316, 122, 48, 4, '#fff4ee'); r(c, 322, 119, 36, 3, '#fff4ee'); for (let j = 0; j < 17; j++) { const w = j < 5 ? 5 + j * 1.2 : 11 - (j - 5) * .85; r(c, 340 - w, 102 + j, w * 2, 1, j > 11 ? '#c93a5e' : '#e8486f') } for (let i = 0; i < 9; i++) r(c, 332 + (i * 7) % 15, 105 + i % 4 * 3, 1, 2, '#ffe0a0'); r(c, 333, 100, 14, 3, '#6fb47f'); r(c, 331, 102, 4, 2, '#6fb47f'); r(c, 345, 102, 4, 2, '#6fb47f'); r(c, 339, 96, 2, 5, '#4c946c') } },
  forest: { note: '青苔茅草和小蘑菇', draw(c) {
    for (let i = 0; i < 12; i++) { const [x, y, w] = roofRow(i); for (let j = 0; j < w; j += 2) if (hash(i * 90 + j) > .5) r(c, x + j, y, 1, 4, hash(j + i) > .5 ? '#3c7d5c' : '#82c096') }
    for (let i = 0; i < 16; i++) { const n = Math.floor(hash(i + 3) * 10), [x, y, w] = roofRow(n), q = x + 6 + hash(i + 30) * (w - 20); r(c, q, y, 11, 3, '#8fc47a'); r(c, q + 2, y - 1, 6, 1, '#b5dd8e'); r(c, q + 3, y + 3, 3, 2, '#8fc47a') } for (let j = 0; j < 164; j += 5) r(c, 258 + j, 176, 3, 2 + hash(j) * 6, '#6fae6c')
    for (const [x, y, s] of [[322, 126, 1], [330, 126, 0], [286, 156, 0], [389, 162, 1]]) { r(c, x, y - 5 - s * 2, 3, 5 + s * 2, '#fff0db'); r(c, x - 3, y - 8 - s * 2, 9, 3, '#e8694f'); r(c, x - 1, y - 10 - s * 2, 5, 2, '#e8694f'); r(c, x - 1, y - 8 - s * 2, 2, 1, '#fff'); r(c, x + 3, y - 9 - s * 2, 1, 1, '#fff') } } },
  night: { note: '小小天文台和望遠鏡', draw(c) {
    for (let i = 0; i < 30; i++) { const n = Math.floor(hash(i + 9) * 11), [x, y, w] = roofRow(n), q = x + 5 + hash(i + 77) * (w - 10); r(c, q, y + 1, 1, 1, '#ffe9a8'); if (i % 4 === 0) { r(c, q - 1, y + 1, 3, 1, '#ffe9a8'); r(c, q, y, 1, 3, '#ffe9a8') } }
    r(c, 319, 116, 34, 11, '#666da2'); r(c, 319, 116, 34, 2, '#b4baea'); r(c, 347, 118, 6, 9, '#4f5688'); for (let j = 0; j < 16; j++) { const w = Math.sqrt(1 - ((15 - j) / 16) ** 2) * 16; r(c, 336 - w, 100 + j, w * 2, 1, '#8d94c6'); r(c, 336 + w * .45, 100 + j, w * .55, 1, '#6f76ac') }
    r(c, 332, 101, 8, 15, '#23264a'); r(c, 333, 109, 6, 7, '#ffe08a'); for (let i = 0; i < 16; i++) r(c, 335 - i, 110 - i * .8, 3, 5, i > 12 ? '#f0c45e' : i === 6 ? '#f0c45e' : '#e4e6fa'); r(c, 319, 95, 2, 6, '#a5d8ff') } },
  sesame: { note: '黑鐵屋頂和睡著的黑貓', draw(c) {
    for (let i = 0; i < 12; i++) { const [x, y, w] = roofRow(i); r(c, x, y, w, 4, '#383a45'); for (let j = 0; j < w; j++) if ((x + j) % 13 === 0) { r(c, x + j, y, 1, 4, '#5f616e'); r(c, x + j + 1, y, 1, 4, '#26272f') } } r(c, 311, 126, 58, 3, '#17171d')
    r(c, 322, 118, 20, 8, '#17171d'); r(c, 325, 116, 14, 3, '#17171d'); r(c, 337, 113, 10, 9, '#17171d'); r(c, 337, 110, 3, 4, '#17171d'); r(c, 344, 110, 3, 4, '#17171d'); r(c, 339, 117, 2, 1, '#ffe08a'); r(c, 343, 117, 2, 1, '#ffe08a'); r(c, 316, 122, 8, 3, '#17171d'); r(c, 314, 118, 3, 6, '#17171d'); r(c, 341, 119, 1, 1, '#d88f8c'); r(c, 325, 117, 12, 1, '#4a4b57') } },
  soda: { note: '橘子片招牌和大吸管', draw(c) {
    for (let i = 0; i < 12; i++) { const [x, y, w] = roofRow(i); if (i % 3 === 0) r(c, x, y, w, 4, '#ffd9a8'); for (let j = 4; j < w - 4; j += 12) r(c, x + j + i % 2 * 5, y + 1, 4, 1, i % 3 ? '#ffb37a' : '#fff2d8') } 
    r(c, 339, 118, 3, 9, '#3f9a94'); slice(c, 340, 109, 11); for (let j = 0; j < 40; j++) r(c, 383, 98 + j, 8, 1, Math.floor((j + 2) / 5) % 2 ? '#fff' : '#ff7a4a'); for (let j = 0; j < 14; j++) r(c, 385 + j, 95 - j * .3, 1, 7, Math.floor(j / 4) % 2 ? '#fff' : '#ff7a4a') } },
}
const WALLS = {
  oak: { note: '原木板牆', draw(c) { for (let y = 185; y < 233; y += 7) { r(c, 268, y, 144, 1, '#c08463'); for (let i = 0; i < 4; i++) r(c, 276 + hash(y + i) * 120, y + 3, 8, 1, '#d3976f') } } },
  sea: { note: '白色船板和救生圈', draw(c) { for (let y = 183; y < 233; y += 5) { r(c, 268, y, 144, 1, '#b9ccd6'); r(c, 268, y + 1, 144, 1, '#fff') } disc(c, 351, 186, 6, '#e8604f'); r(c, 349, 180, 4, 3, '#fff'); r(c, 349, 190, 4, 3, '#fff'); r(c, 345, 184, 3, 4, '#fff'); r(c, 355, 184, 3, 4, '#fff'); disc(c, 351, 186, 3, '#c5d8dc') } },
  berry: { note: '愛心壁板和草莓藤', draw(c) { [[272, 184], [288, 187], [304, 184], [356, 187], [372, 184], [388, 187], [274, 228], [290, 229], [306, 228], [354, 229], [370, 228], [386, 229]].forEach(([x, y], i) => heart(c, x, y, i % 2 ? '#f096b1' : '#fff')); for (let j = 0; j < 46; j++) r(c, 403 + Math.sin(j * .2) * 3, 233 - j, 1, 1, '#4c946c'); for (let i = 0; i < 7; i++) { leafy(c, 402 + Math.sin(i * 1.3) * 5, 231 - i * 7, i); if (i % 2) berryDot(c, 398 + i % 3 * 4, 228 - i * 7) } } },
  forest: { note: '石頭牆腳和爬藤', draw(c) {
    for (let i = 0; i < 22; i++) { const x = 269 + (i % 11) * 13, y = i < 11 ? 234 : 228; r(c, x + (i > 10 ? 5 : 0), y, 11, 5, ['#8f9a86', '#a3ad98', '#7d8878'][i % 3]); r(c, x + (i > 10 ? 6 : 1), y, 8, 1, '#c0c8b2') }
    }, over(c) {
    const vine = (x0, y0, x1, y1, n, s) => { for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + Math.sin(t * 9 + s) * 4, y = y0 + (y1 - y0) * t; r(c, x, y, 1, 2, '#5b6b3f'); if (i % 2 === 0) leafy(c, x + (hash(i + s) - .5) * 8, y + (hash(i + s + 9) - .5) * 5, Math.floor(hash(i + s + 20) * 4)); if (i % 9 === 4) { r(c, x - 1, y - 1, 3, 3, '#fff7e0'); r(c, x, y, 1, 1, '#f0b84a') } } }
    vine(408, 238, 402, 182, 60, 1); vine(405, 200, 352, 184, 50, 4); vine(271, 238, 270, 184, 56, 7); vine(270, 186, 311, 183, 36, 2); vine(311, 183, 314, 214, 26, 5); vine(410, 236, 396, 228, 14, 3) } },
  night: { note: '牆上的星座', draw(c) { for (const L of [[[272, 184], [283, 188], [293, 183], [305, 190], [312, 184]], [[350, 190], [360, 183], [372, 188], [385, 182], [396, 189], [406, 184]], [[274, 230], [288, 229], [300, 232], [311, 228]], [[350, 230], [366, 232], [384, 229], [404, 231]]]) L.forEach(([x, y], i) => { const n = L[i + 1]; if (n) for (let k = 2; k < 9; k += 2) r(c, x + (n[0] - x) * k / 10, y + (n[1] - y) * k / 10, 1, 1, '#c8ccf0'); r(c, x - 1, y, 3, 1, '#ffe08a'); r(c, x, y - 1, 1, 3, '#ffe08a') }) } },
  sesame: { note: '燒杉木板牆', draw(c) { r(c, 268, 178, 144, 56, '#3a3b45'); for (let x = 268; x < 412; x += 6) { r(c, x, 178, 1, 56, '#24252d'); r(c, x + 1, 178, 1, 56, '#50515d'); for (let i = 0; i < 3; i++) r(c, x + 3, 182 + hash(x + i) * 46, 1, 5, '#2b2c35') } r(c, 402, 178, 10, 56, 'rgba(15,15,22,.35)'); r(c, 268, 181, 144, 1, '#f0e8d6') } },
  soda: { note: '冒泡泡的牆和復古磁磚', draw(c) { for (let i = 0; i < 26; i++) { const x = 272 + hash(i + 4) * 134, y = 182 + hash(i + 44) * 40, s = 1 + i % 3; if (s === 3) { disc(c, x, y, 3, '#d8f5ea'); disc(c, x, y, 2, '#bfeadf'); r(c, x - 1, y - 1, 1, 1, '#fff') } else r(c, x, y, s, s, '#e8fbf4') } for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) r(c, 268 + i * 6, 228 + j * 6, 6, 6, (i + j) % 2 ? '#fff2d8' : '#ff9a5c') } },
}
const DOORS = {
  oak: { note: '木框窗和小花台', draw() {} },
  sea: { note: '條紋遮陽棚和貝殼', draw(c) { for (const [a, w] of WINS) { awning(c, a, w, '#fff', '#4a8bbd'); for (let i = 0; i < w / 10; i++) { r(c, a + i * 10, 218, 6, 3, i % 2 ? '#ffd9b8' : '#fff4e2'); r(c, a + 1 + i * 10, 217, 4, 1, '#ffd9b8'); r(c, a + 2 + i * 10, 219, 1, 2, '#e8a98a') } } r(c, 329, 218, 3, 1, '#3b75a3'); r(c, 330, 216, 1, 9, '#3b75a3'); r(c, 326, 221, 1, 3, '#3b75a3'); r(c, 334, 221, 1, 3, '#3b75a3'); r(c, 327, 224, 7, 1, '#3b75a3') } },
  berry: { note: '蕾絲窗簾和莓果花台', draw(c) { for (const [a, w] of WINS) { for (let j = 0; j < w; j++) r(c, a + j, 198, 1, 4 + Math.abs(Math.sin(j * .5)) * 3, '#fff4f4'); for (let i = 0; i < w / 8; i++) berryDot(c, a + i * 8, 217) } heart(c, 328, 218, '#fff0ea'); heart(c, 328, 206, '#e57a9d') } },
  forest: { note: '拱門和葉子花圈', draw(c) { for (let i = 0; i < 15; i++) { const a = Math.PI * (1 + i / 14); leafy(c, 330 + Math.cos(a) * 16, 200 + Math.sin(a) * 9, i); if (i % 4 === 2) r(c, 330 + Math.cos(a) * 16, 199 + Math.sin(a) * 9, 3, 3, '#fff7e0') } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; leafy(c, 330 + Math.cos(a) * 6, 212 + Math.sin(a) * 6, i) } r(c, 328, 217, 5, 2, '#d96f5a'); for (const [a, w] of WINS) for (let i = 0; i < w / 5; i++) { leafy(c, a + i * 5, 219 + i % 2 * 3, i); if (i % 3 === 0) r(c, a + i * 5, 217, 2, 2, '#ffe08a') } } },
  night: { note: '窗邊望遠鏡和月亮門', draw(c) {
    disc(c, 330, 211, 6, '#3a3568'); disc(c, 330, 211, 4, '#ffe08a'); disc(c, 332, 210, 3, '#3a3568'); for (const [a, w] of WINS) for (let i = 0; i < 3; i++) { const x = a + 5 + i * (w - 10) / 2; r(c, x, 198, 1, 3 + i % 2 * 3, '#c8ccf0'); r(c, x - 1, 202 + i % 2 * 3, 3, 1, '#f0a93c'); r(c, x, 201 + i % 2 * 3, 1, 3, '#f0a93c') }
    // 望遠鏡：深色外框才不會被窗光吃掉，鏡頭朝右上看星星
    for (let i = 0; i < 24; i++) r(c, 369 + i, 214 - i * .55, 2, i > 17 ? 9 : 7, '#282b4a')
    for (let i = 1; i < 23; i++) r(c, 369 + i, 215 - i * .55, 1, i > 17 ? 7 : 5, i > 19 || i === 7 || i === 8 ? '#f0c45e' : '#7460b4')
    for (let i = 1; i < 23; i++) r(c, 369 + i, 215 - i * .55, 1, 1, '#c8ccf0')
    r(c, 379, 215, 2, 5, '#282b4a'); r(c, 376, 219, 8, 2, '#282b4a') } },
  sesame: { note: '湯圓布簾和紙燈籠', draw(c) {
    r(c, 317, 197, 27, 2, '#8d8e99'); for (let i = 0; i < 3; i++) r(c, 318 + i * 9, 199, 8, 13, '#f0e8d6'); disc(c, 330, 205, 4, '#2c2d36'); disc(c, 330, 205, 2, '#fffdf5'); r(c, 330, 205, 1, 1, '#2c2d36'); for (const x of [311, 348]) { r(c, x + 1, 194, 1, 4, '#17171d'); r(c, x - 1, 198, 5, 1, '#17171d'); r(c, x - 2, 199, 7, 9, '#fff3cf'); r(c, x - 2, 202, 7, 1, '#e0cfa4'); r(c, x - 2, 205, 7, 1, '#e0cfa4'); r(c, x - 1, 208, 5, 1, '#17171d') }
    for (const [a, w] of WINS) { for (let j = 0; j < w; j += 6) r(c, a + j, 198, 1, 22, '#2a2b34'); r(c, a, 205, w, 1, '#2a2b34'); r(c, a, 213, w, 1, '#2a2b34'); for (let i = 0; i < 4; i++) { r(c, a + 2 + i * 6, 214, 1, 8, '#7fae72'); r(c, a + 3 + i * 6, 214 + i % 2 * 2, 3, 1, '#a4cf8c') } } } },
  soda: { note: '汽水店遮陽棚和圓窗門', draw(c) { for (const [a, w] of WINS) { awning(c, a, w, '#fff8ea', '#ff7a4a'); for (let i = 0; i < w / 12; i++) { const x = a + 1 + i * 12; r(c, x, 213, 5, 9, ['#ff9a5c', '#ffd84f', '#7fe0d0'][i % 3]); r(c, x, 212, 5, 2, '#fff'); r(c, x + 3, 208, 1, 5, '#e8486f') } } disc(c, 330, 211, 7, '#fff8ea'); disc(c, 330, 211, 5, '#9fe6ea'); r(c, 327, 208, 2, 2, '#fff'); r(c, 332, 213, 1, 1, '#fff'); r(c, 322, 226, 17, 2, '#ff7a4a'); r(c, 322, 230, 17, 2, '#ff7a4a') } },
}
const FENCES = {
  oak: { note: '木籬笆' }, sea: { note: '白木樁和麻繩', step: 26, draw(c, x) { r(c, x + 2, 209, 7, 22, '#eef3f1'); r(c, x + 7, 209, 2, 22, '#b9ccd6'); r(c, x + 1, 207, 9, 3, '#4a8bbd'); for (let i = 0; i < 19; i++) for (const y of [213, 221]) { const s = Math.sin(i / 18 * Math.PI) * 4; r(c, x + 9 + i, y + s, 1, 2, i % 3 ? '#e0c08c' : '#b8925c') } } },
  berry: { note: '愛心籬笆', step: 13, draw(c, x) { r(c, x, 217, 13, 3, '#fff0ea'); r(c, x, 225, 13, 2, '#fff0ea'); r(c, x + 3, 213, 5, 18, '#f7b6c8'); r(c, x + 7, 213, 1, 18, '#d98aa4'); heart(c, x + 3, 208, '#e8587f'); r(c, x + 2, 209, 7, 2, '#e8587f') } },
  forest: { note: '開小花的樹籬', step: 13, draw(c, x) { r(c, x, 214, 13, 17, '#3c7d5c'); for (let i = 0; i < 12; i++) leafy(c, x + hash(x + i) * 13, 211 + hash(x + i + 40) * 17, Math.floor(hash(x + i + 80) * 4)); if (x % 2) { r(c, x + 4, 215, 3, 3, '#fff7e0'); r(c, x + 5, 216, 1, 1, '#f0b84a') } else r(c, x + 8, 221, 3, 3, '#ffc0b0') } },
  night: { note: '星星鐵欄杆', step: 13, draw(c, x) { r(c, x, 217, 13, 1, '#8d94c6'); r(c, x, 227, 13, 2, '#666da2'); r(c, x + 5, 212, 2, 19, '#8d94c6'); r(c, x + 11, 217, 1, 11, '#666da2'); r(c, x + 3, 209, 6, 2, '#ffe08a'); r(c, x + 5, 207, 2, 6, '#ffe08a') } },
  sesame: { note: '橫條黑木和竹子', step: 26, draw(c, x) { for (let j = 0; j < 4; j++) { r(c, x, 212 + j * 5, 26, 3, '#3f404b'); r(c, x, 212 + j * 5, 26, 1, '#62636f') } r(c, x + 1, 209, 4, 22, '#f0e8d6'); r(c, x + 4, 209, 1, 22, '#c9bfab'); r(c, x + 15, 194, 2, 37, '#7fae72'); for (let j = 0; j < 4; j++) { r(c, x + 15, 200 + j * 8, 2, 1, '#cfe8a8'); r(c, x + (j % 2 ? 17 : 10), 197 + j * 7, 5, 1, '#94c47f') } } },
  soda: { note: '糖果棒籬笆', step: 13, draw(c, x) { r(c, x, 218, 13, 2, '#74c8bc'); r(c, x, 226, 13, 2, '#74c8bc'); for (let j = 0; j < 19; j++) r(c, x + 4, 212 + j, 4, 1, Math.floor(j / 3) % 2 ? '#fff8ea' : '#ff8a4c'); disc(c, x + 5, 209, 3, x % 2 ? '#ffd84f' : '#ff7a4a'); r(c, x + 4, 208, 1, 1, '#fff') } },
}
const STYLE = { roof: ROOFS, brick: WALLS, door: DOORS, fence: FENCES }
function dressHouse(c) { mute = 92; (DOORS[save.house.door] || DOORS.oak).draw(c); WALLS[save.house.brick]?.over?.(c); mute = 0 }
// 壁紙圖案
const PAPER = {
  sea: (c, x, y, i) => { if (i % 2) { r(c, x, y, 5, 2, '#5a9dcc'); r(c, x + 1, y - 1, 3, 4, '#5a9dcc'); r(c, x + 5, y - 1, 2, 4, '#5a9dcc'); r(c, x + 1, y, 1, 1, '#fff') } else { r(c, x + 1, y - 1, 3, 3, '#f0c95c'); r(c, x, y + 1, 5, 1, '#f0c95c') } },
  berry: (c, x, y, i) => i % 2 ? berryDot(c, x, y) : heart(c, x, y, '#fff0ea'), forest: (c, x, y, i) => { leafy(c, x, y, i); r(c, x + 2, y + 3, 1, 3, '#5b7f4f'); leafy(c, x + 3, y + 3, i + 1) },
  night: (c, x, y, i) => { if (i % 3) { r(c, x, y + 1, 3, 1, '#ffe08a'); r(c, x + 1, y, 1, 3, '#ffe08a') } else { disc(c, x + 2, y + 1, 3, '#ffe08a'); disc(c, x + 3, y, 2, '#7f86bc') } },
  sesame: (c, x, y, i) => { r(c, x, y, 1, 2, '#f0e8d6'); r(c, x + 4, y + 4, 2, 1, '#f0e8d6'); if (i % 2) r(c, x + 5, y - 3, 1, 2, '#f0e8d6') }, soda: (c, x, y, i) => { if (i % 2) slice(c, x + 2, y + 2, 5); else { r(c, x, y, 3, 3, '#fff8ea'); r(c, x + 4, y + 4, 2, 2, '#fff8ea'); r(c, x + 1, y - 4, 1, 1, '#fff8ea') } },
}
function house(c) {
  const x = 268, y = 240, wall = '#e3ab84', shade = '#c98d6e', roof = '#a4545a', roof2 = '#bb6a66'
  r(c, x + 112, y - 114, 14, 34, '#a87466'); r(c, x + 110, y - 117, 18, 5, '#8c5a55'); for (let i = 0; i < 5; i++) r(c, x + 114 + i % 2 * 5, y - 109 + i * 5, 5, 2, '#c08a78')
  r(c, x, y - 62, 144, 62, wall); r(c, x + 134, y - 62, 10, 62, shade); r(c, x, y - 6, 144, 6, '#9a7468'); for (let i = 0; i < 16; i++) r(c, x + 1 + i * 9, y - 5, 7, 2, '#b38c7c')
  const art = f => { const hold = skin; skin = null; mute = 92; f(c); mute = 0; skin = hold }, own = save.house
  if (own.brick === 'oak' || own.brick === 'forest') for (let i = 0; i < 24; i++) r(c, x + 4 + (i * 37) % 124, y - 54 + (i * 13) % 44, 7, 1, shade)
  art((WALLS[own.brick] || WALLS.oak).draw)
  for (let i = 0; i < 12; i++) { r(c, x - 10 + i * 5, y - 66 - i * 4, 164 - i * 10, 5, i % 2 ? roof2 : roof); for (let j = 0; j < 164 - i * 10; j += 12) r(c, x - 10 + i * 5 + j + (i % 2) * 6, y - 66 - i * 4, 1, 4, '#8c454e') }
  r(c, x - 10, y - 62, 164, 3, '#7d3d48'); r(c, x + 45, y - 112, 54, 3, '#8c454e')
  art((ROOFS[own.roof] || ROOFS.oak).draw)
  // 閣樓小圓窗
  disc(c, x + 72, y - 86, 9, '#7d3d48'); disc(c, x + 72, y - 86, 6, '#ffdc8e'); r(c, x + 72, y - 92, 1, 13, '#7d3d48'); r(c, x + 66, y - 86, 13, 1, '#7d3d48')
  // 門
  r(c, 317, y - 42, 27, 42, '#6d4350'); r(c, 320, y - 39, 21, 39, '#9a5b5f'); r(c, 326, y - 39, 1, 39, '#824a52'); r(c, 334, y - 39, 1, 39, '#824a52'); disc(c, 330, y - 29, 4, '#ffdc8e'); r(c, 330, y - 33, 1, 9, '#6d4350'); r(c, 337, y - 18, 2, 3, '#ffdc8e')
  r(c, 312, y - 1, 37, 4, '#b8988a'); r(c, 312, y + 2, 37, 1, '#8f7168'); r(c, 313, y - 47, 35, 4, '#8c454e')
  // 兩扇亮著的窗
  for (const [a, w] of [[276, 30], [357, 40]]) { r(c, a - 2, y - 44, w + 4, 27, '#6d4350'); r(c, a, y - 42, w, 22, '#ffdc8e'); r(c, a, y - 42, w, 6, '#fff0bd'); r(c, a, y - 42, 5, 22, '#e88f6e'); r(c, a + w - 5, y - 42, 5, 22, '#e88f6e'); r(c, a + w / 2, y - 42, 2, 22, '#6d4350'); r(c, a, y - 32, w, 1, '#6d4350'); r(c, a - 4, y - 18, w + 8, 5, '#7d4d3f'); for (let i = 0; i < w / 6; i++) { r(c, a - 1 + i * 6, y - 22, 4, 4, i % 2 ? '#ff9f8a' : '#ffe0a0'); r(c, a + 2 + i * 6, y - 19, 3, 2, '#6ea373') } }
}
function paintIn() {
  const cvs = canvas(W, H), c = cvs.getContext('2d')
  r(c, 0, 0, W, H, '#241722'); r(c, 52, 108, 376, 238, '#4d2f35'); r(c, 56, 112, 368, 230, '#6d4350')
  r(c, 62, 118, 356, 102, '#d99a78'); for (let x = 62; x < 418; x += 16) { r(c, x, 118, 1, 84, '#c98768'); if (!PAPER[save.room.wall]) for (let i = 0; i < 4; i++) r(c, x + 7, 128 + i * 19 + x % 3 * 3, 3, 3, '#e3ab88') }
  if (PAPER[save.room.wall]) { const hold = skin; skin = null; mute = 70; for (let n = 0; n < 22; n++) for (let j = 0; j < 4; j++) if ((n + j) % 2 === 0) PAPER[save.room.wall](c, 67 + n * 16, 128 + j * 19, (n + j * 3) / 2 | 0); mute = 0; skin = hold }
  r(c, 62, 200, 356, 20, '#a86a55'); r(c, 62, 199, 356, 3, '#c98f62'); for (let x = 66; x < 418; x += 18) r(c, x, 205, 13, 11, '#b87a60'); r(c, 62, 118, 356, 5, '#8c5548')
  r(c, 62, 220, 356, 116, '#b87a58'); for (let j = 0; j < 10; j++) { const y = 220 + j * 12; r(c, 62, y, 356, 1, '#96604a'); for (let i = 0; i < 6; i++) r(c, 62 + (i * 67 + j * 29) % 356, y, 1, 12, '#96604a'); for (let i = 0; i < 7; i++) r(c, 66 + hash(i + j * 7) * 330, y + 4 + hash(i) * 5, 12, 1, '#c68a66') }
  r(c, 62, 220, 356, 2, '#7d4d3f')
  for (const x of [418, 424]) r(c, x, 108, 6, 238, x < 420 ? '#6d4350' : '#4d2f35'); r(c, 430, 108, 50, 238, '#241722')
  r(c, 56, 336, 368, 6, '#6d4350'); r(c, 52, 342, 378, 88, '#241722'); r(c, 52, 342, 378, 4, '#4d2f35')
  // 門
  r(c, 88, 168, 31, 52, '#6d4350'); r(c, 91, 171, 25, 49, '#9a5b5f'); r(c, 99, 171, 1, 49, '#824a52'); r(c, 108, 171, 1, 49, '#824a52'); disc(c, 103, 184, 5, '#4c588f'); r(c, 103, 179, 1, 11, '#6d4350'); r(c, 111, 197, 2, 3, '#ffdc8e'); r(c, 85, 221, 37, 8, '#7a8f6e'); r(c, 87, 222, 33, 5, '#94a884')
  // 看得到星空的窗
  r(c, 140, 138, 52, 46, '#7d4d3f'); r(c, 143, 141, 46, 38, '#33437a'); r(c, 143, 164, 46, 15, '#4c588f'); for (let i = 0; i < 16; i++) r(c, 144 + hash(i) * 44, 142 + hash(i + 9) * 26, 1, 1, '#fff0bd'); disc(c, 178, 150, 5, '#ffe9b0'); for (let x = 143; x < 189; x += 2) r(c, x, 172 - Math.sin(x / 9) * 3, 2, 9, '#406d70'); r(c, 165, 141, 2, 38, '#7d4d3f'); r(c, 143, 159, 46, 2, '#7d4d3f'); r(c, 136, 180, 60, 5, '#c98f62')
  r(c, 138, 136, 9, 42, '#e88f6e'); r(c, 185, 136, 9, 42, '#e88f6e'); r(c, 134, 134, 64, 3, '#7d4d3f'); r(c, 141, 137, 2, 41, '#d3765a'); r(c, 189, 137, 2, 41, '#d3765a')
  // 壁爐：煙往煙囪走，屋裡屋外都不嗆
  r(c, 222, 123, 43, 40, '#a87466'); r(c, 210, 163, 67, 57, '#a87466'); for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) { const x = (j < 7 ? 223 : 211) + i * 12 + j % 2 * 5, y = 124 + j * 6; if (x + 9 < (j < 7 ? 265 : 277)) r(c, x, y, 9, 4, (i + j) % 3 ? '#b9836f' : '#c89680') }
  r(c, 204, 161, 79, 6, WOOD2); r(c, 204, 160, 79, 3, WOOD3); r(c, 222, 180, 43, 40, '#2e1a22'); r(c, 224, 178, 39, 2, '#2e1a22'); r(c, 227, 176, 33, 2, '#2e1a22'); r(c, 204, 218, 79, 5, '#8f7168'); r(c, 204, 217, 79, 2, '#b8988a')
  r(c, 211, 150, 5, 10, '#fff0db'); r(c, 213, 147, 1, 3, '#ffb066'); r(c, 229, 149, 13, 11, WOOD2); r(c, 231, 151, 9, 7, '#a9c8c6'); r(c, 234, 154, 4, 4, '#e2b974'); r(c, 265, 152, 6, 8, '#7fa3a0'); r(c, 263, 146, 4, 6, '#ffab94'); r(c, 268, 145, 4, 6, '#ffe59a')
  return cvs
}
const bg = {}
const paintRoom = () => dyeParts(save.room, () => { bg.in = paintIn() }), paintHouse = () => { bg.out = paintOut() }
paintRoom(); paintHouse()

// ── 遊戲狀態 ──
let scene = 'out', now = 0, vw = 0, vh = 0, k = 1, q = 1, slow = false, cam = { x: 0, y: 0 }
const me = { x: 330, y: 262, dir: 1, step: 0, up: 0, vy: 0, goal: null, on: null, sleep: false, fast: 0, still: 0, wake: 0 }
const held = {}, falling = [], bits = [], flies = Array.from({ length: 9 }, (_, i) => ({ x: hash(i) * W, y: 240 + hash(i + 20) * 90, a: i }))
let fresh = 3, pits = [1, 1, 1], nextStar = 1.2, meteor = null, nextMeteor = 14, flare = 0, iris = null, editing = false, picked = null, drag = null, focus = null, sayT = 0
const area = s => s === 'out' ? [12, 242, W - 12, 352] : [72, 230, 408, 330]
const say = (text, long) => { $('say').textContent = text; $('say').classList.remove('off'); sayT = long ? 9 : 5 }
const starIcon = () => { const c = canvas(11, 11), q = c.getContext('2d'); r(q, 4, 0, 3, 11, GLOW); r(q, 0, 4, 11, 3, GLOW); r(q, 2, 2, 7, 7, GLOW); r(q, 4, 4, 3, 3, '#fffdf0'); return c }
const hud = () => { $('night').textContent = `第 ${save.night} 個晚上`; $('purse').replaceChildren(starIcon(), String(save.stars)); if (editing) shop() }
const burst = (x, y, col, n = 9) => { for (let i = 0; i < n; i++) bits.push({ x, y, dx: Math.cos(i * 6.3 / n) * 26, dy: Math.sin(i * 6.3 / n) * 22 - 8, life: .7, col }) }

function dropStar(x) {
  const [x0, , x1, y1] = area('out')
  falling.push({ x: x ?? x0 + 20 + Math.random() * (x1 - x0 - 40), y: 258 + Math.random() * (y1 - 268), h: 210 })
  if (scene === 'out') sound.fx('fall')
}

// ── 可以互動的東西 ──
// 家具的台詞在 lines.js 的 THINGS。洗牌後一句一句抽，全部講過才會重複
const bags = {}
function pull(id, all = THINGS[id]) { if (!bags[id]?.length) bags[id] = all.map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(p => p[1]); return bags[id].pop() }
// 還沒玩過的看書、寫程式，頭上會有小泡泡在跳，用過一次就收起來
const hinted = () => save.items.filter(i => i.s === scene && ['read', 'code'].includes(ITEMS[i.k].act) && !save.tried[ITEMS[i.k].act])
const tried = id => { if (!save.tried[id]) { save.tried[id] = 1; keep() } }
let prop = null                               // 正在說話的家具
function mutter(o, id, text = pull(id)) { guests.forEach(g => { if (!g.busy) g.say = null }); prop = { o, scene, d: { id }, h: o.h || ITEMS[o.k].h, say: { text }, until: now + 2.8 + text.length * .13 } }
const LABEL = { sit: '坐下', lamp: '開關燈', cocoa: '喝熱可可', smell: '聞一聞', sleep: '睡覺', read: '看書', code: '寫程式', radio: '收音機', look: '看星星' }
const ACT = {
  sit(o) { me.on = o; me.x = o.x; me.y = o.y; me.goal = null; sound.fx('sit'); mutter(o, scene === 'out' ? 'sitOut' : 'sitIn') },
  lamp(o) { o.off = !o.off; sound.fx('click'); store() },
  cocoa(o) { sound.fx('munch'); burst(me.x, me.y - 24, '#ffab94', 5); mutter(o, 'cocoa') },
  smell(o) { sound.fx('click'); burst(me.x, me.y - 24, '#ffd9b0', 5); mutter(o, 'smell') },
  read(o) { sound.fx('click'); tried('read'); mutter(o, 'read') },
  code(o) { sound.fx('voice', 74); tried('code'); mutter(o, 'code') },
  look(o) { sound.fx('bell'); mutter(o, 'look') },
  radio(o) { sound.music(); mutter(o, sound.on ? 'radioOn' : 'radioOff') },
  sleep(o) {
    me.sleep = true; me.on = o; me.x = o.x; me.y = o.y; sound.fx('sleep'); say('晚安，小兔。')
    setTimeout(() => wipe(() => { save.night++; save.left = 5; save.carrots = 3; falling.length = 0; nextStar = 1; fresh = 5; pits = [1, 1, 1]; resetNight(); me.sleep = false; me.wake = 5.5; me.dir = -1; me.up = me.vy = 0; me.on = null; me.y = clamp(o.y + 14, 230, 330); store(); hud(); say('呼啊……再睡五分鐘好不好。') }, 900), 2000)
  },
}
const HEARTH = { ...FIRE, h: 44 }
function things() {
  const a = save.items.filter(i => i.s === scene && ITEMS[i.k].act && !(ITEMS[i.k].act === 'sit' && guests.some(f => f.on === i || f.seat === i))).map(i => { const d = ITEMS[i.k]; return { x: i.x, y: i.y, w: d.w, h: d.h, label: LABEL[d.act], low: prop?.o === i, gy: d.act === 'sit' ? 0 : 6, run: () => ACT[d.act](i) } })
  if (scene === 'out') {
    a.push({ ...DOOR, w: 27, h: 42, gy: 4, label: '進屋', run: () => go('in') })
    a.push({ x: 176, y: 242, w: 18, h: 54, gy: 7, label: '敲鈴鐺，接流星', run: startRain })
    guests.forEach(f => { if (!(f.quest && f.d.id === 'fox')) a.push({ x: f.x, y: f.y, w: 22, h: f.on ? 34 : 26, gy: f.on ? 9 : 2, low: !!f.say, first: !f.old, label: f.old || f.quest ? '聊天' : f.d.ask, run: () => talk(f) }) })
    if (rain) return []
    for (let i = 0; i < 3; i++) if (pits[i] === 1) a.push({ ...PATCH[i], w: 14, h: 14, gy: 5, label: '拔胡蘿蔔', run() { pits[i] = 0; save.carrots = pits.filter(v => v === 1).length; if (active('hedgehog') && !carry) { carry = true; sound.fx('put'); say('拔到一根胡蘿蔔，拿去給小栗吧。'); quest(); store(); return } me.fast = 12; sound.fx('munch'); burst(PATCH[i].x, PATCH[i].y - 6, '#f5a858'); say('喀滋喀滋，小兔跑得好快！等一下又會長出來。'); store() } })
  } else {
    a.push({ ...EXIT, w: 31, h: 52, gy: 9, label: '出門', run: () => go('out') })
    a.push({ ...FIRE, w: 46, h: 44, gy: 12, low: prop?.o === HEARTH, label: '添柴火', run() { flare = 1; sound.fx('sit'); burst(FIRE.x, FIRE.y - 16, '#ffb066', 12); mutter(HEARTH, 'fire') } })
  }
  return a
}
// 黑幕從小兔身上收起來再打開
function wipe(mid, hold = 120) { if (iris) return; me.goal = null; iris = { t: 0, mid, hold: hold / 1000, dir: 1 } }
function go(to) {
  endRain()
  sound.fx('door')
  wipe(() => { scene = to; dirty = true; const d = to === 'in' ? EXIT : DOOR; me.x = d.x; me.y = d.y + (to === 'in' ? 14 : 12); me.on = null; bits.length = 0; snapCam(); say(to === 'in' ? '到家了。' : '外面好安靜，看看有沒有星星掉下來。') })
}

// ── 每一格的更新 ──
function update(dt) {
  now += dt
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.add('off')
  if (iris) {
    iris.t += dt * iris.dir / (calm ? .01 : .45)
    if (iris.dir > 0 && iris.t >= 1 + iris.hold / .45) { iris.mid(); iris.dir = -1; iris.t = 1 } else if (iris.dir < 0 && iris.t <= 0) iris = null
  }
  const free = !iris && !me.sleep && !editing && me.wake < 2.6
  let dx = 0, dy = 0
  if (free && (!locked() || rain.phase === 'walk')) {
    if (!locked()) dx = (held.ArrowRight || held.KeyD ? 1 : 0) - (held.ArrowLeft || held.KeyA ? 1 : 0); if (!locked()) dy = (held.ArrowDown || held.KeyS ? 1 : 0) - (held.ArrowUp || held.KeyW ? 1 : 0)
    if (stick.on && !locked()) { dx = stick.dx; dy = stick.dy }
    if (dx || dy) { me.goal = null; standUp() }
    // 每一格最多走一步，而且走到就停。舊版會一直衝過頭又跳回來，看起來像兩隻兔子
    let far = Infinity
    if (me.goal) { dx = me.goal.x - me.x; dy = me.goal.y - me.y; far = Math.hypot(dx, dy) }
    if (me.goal && far < .5) { const run = me.goal.run; me.x = me.goal.x; me.y = me.goal.y; me.goal = null; dx = dy = 0; if (run) run() }
    const len = Math.hypot(dx, dy)
    if (len) {
      const run = held.ShiftLeft || held.ShiftRight || stick.on && stick.run || me.goal?.fast, go = Math.min(far, (locked() ? 80 : run ? 205 : 115) * (me.fast > 0 ? 1.3 : 1) * dt), [x0, y0, x1, y1] = area(scene), before = Math.floor(me.step / Math.PI)
      if (Math.abs(dx) > 1 || !me.goal && Math.abs(dx) > .15) me.dir = Math.sign(dx)
      me.x = clamp(me.x + dx / len * go, x0, x1); me.y = clamp(me.y + dy / len * go, y0, y1); me.step += go * (run ? .105 : .14); me.still = 0
      if (Math.floor(me.step / Math.PI) !== before) { sound.fx('step'); if (run) for (let i = 0; i < 2; i++) bits.push({ x: me.x - me.dir * 5, y: me.y - 1, dx: -me.dir * (12 + i * 14), dy: -8 - i * 6, life: .35, col: scene === 'out' ? '#b9c9a0' : '#e0b48e' }) }
    } else { me.still += dt; me.step = 0 }
  }
  if (me.fast > 0) me.fast -= dt
  if (me.wake > 0 && !iris && (me.wake -= dt) <= 0) say(`第 ${save.night} 個晚上，睡飽了。`)
  if (me.vy || me.up) { me.up += me.vy * dt; me.vy -= 420 * dt; if (me.up <= 0) me.up = me.vy = 0 }
  flare = Math.max(0, flare - dt * .25)
  updateGuests(dt); updateRain(dt)
  // 星星慢慢掉下來，沒有時間限制
  if (!rain && falling.length < 5 && (nextStar -= dt) <= 0) { dropStar(); nextStar = fresh-- > 0 ? 1.2 : 14 }
  // 胡蘿蔔拔掉後，大約 15 秒會自己長回來
  pits.forEach((v, i) => { if (v < 1 && (pits[i] = Math.min(1, v + dt / 15)) === 1) save.carrots = pits.filter(v => v === 1).length })
  for (let i = falling.length - 1; i >= 0; i--) {
    const s = falling[i]; if (s.h > 0) { s.h = Math.max(0, s.h - 150 * dt); if (!s.h && scene === 'out') burst(s.x, s.y - 4, GLOW, 6) }
    if (scene === 'out' && !s.h && !me.sleep && Math.hypot(me.x - s.x, me.y - s.y) < 15) {
      falling.splice(i, 1); save.stars++; if (s.wish) say('願望收到了，多一顆星星。'); else { say('叮，撿到一顆星星。可以按「佈置」換東西。') }
      burst(s.x, s.y - 6, GLOW, 12); sound.fx('star'); store(); hud()
    }
  }
  if (scene === 'out') {
    if (!meteor && !rain && (nextMeteor -= dt) <= 0) { meteor = { x: cam.x + vw * .95, y: Math.max(cam.y, 60) + 24 + Math.random() * 14 }; nextMeteor = 30 + Math.random() * 25 }
    if (meteor) { meteor.x -= 95 * dt; meteor.y += 17 * dt; if (meteor.x < cam.x - 20) meteor = null }
  }
  flies.forEach((f, i) => {
    let tx = f.x + Math.sin(now * .5 + i * 2.1) * 30, ty = f.y + Math.cos(now * .7 + i * 1.3) * 18
    if (me.on && !me.sleep && scene === 'out') { tx = me.x + Math.cos(now * .5 + i * .7) * (22 + i * 3); ty = me.y - 22 + Math.sin(now * .8 + i) * 16 }
    f.x = clamp(f.x + (tx - f.x) * dt * .5, 6, W - 6); f.y = clamp(f.y + (ty - f.y) * dt * .5, 205, 350)
  })
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.x += b.dx * dt; b.y += b.dy * dt; if ((b.life -= dt) <= 0) bits.splice(i, 1) }
  if (!editing || aim) { const [tx, ty] = editing ? [aim.x, aim.y] : camGoal(), e = 1 - Math.exp(-dt * (editing ? 3.6 : 5)); cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e }
}
// ── 動物朋友 ── 院子佈置成牠們喜歡的樣子就會來，完成小請求會送紀念品。條件湊齊，過一會兒就會出現
const yard = k => save.items.filter(i => i.s === 'out' && (!k || i.k === k))
const FRIENDS = [
  { id: 'hedgehog', name: '刺蝟小栗', need: [], gift: 'acorn', ask: '小栗好像餓了', hello: '小栗：「你的菜圃好香喔，可以分我一根胡蘿蔔嗎？」', todo: () => carry ? '把胡蘿蔔拿給小栗' : save.carrots ? '去左邊菜圃拔一根胡蘿蔔' : '胡蘿蔔快長好了，等一下下', thanks: '小栗：「喀滋！這個橡果夜燈送你。」' },
  { id: 'cat', name: '橘貓阿橘', need: [{ t: '院子裡的椅子', want: 2, item: 'chair', have: () => yard().filter(i => ITEMS[i.k].act === 'sit').length }, { t: '熱可可小桌', want: 1, item: 'table', have: () => yard('table').length }], gift: 'cushion', ask: '阿橘想找人陪', hello: '阿橘：「不要講話，陪我坐一下就好。我坐這張，你坐旁邊。」', todo: f => me.on && f.on ? `一起坐著（${Math.min(5, Math.floor(f.n))}／5 秒）` : '阿橘坐好了，找另一張椅子坐下來陪牠', thanks: '阿橘：「呼嚕……你還不錯。坐墊給你。」' },
  { id: 'owl', name: '貓頭鷹咕咕', need: [{ t: '門前燈柱', want: 1, item: 'post', have: () => yard('post').length }, { t: '亮著的燈', want: 4, item: 'lantern', have: () => yard().filter(i => ITEMS[i.k].act === 'lamp' && !i.off).length }], gift: 'scope', ask: '咕咕有事想問', hello: '咕咕：「聽說敲那個鈴鐺會下流星雨？接 15 分給我看看！」', todo: () => '敲燈串柱子上的鈴鐺，接流星拿 15 分', thanks: '咕咕：「好身手！這支望遠鏡給你看星星。」' },
  { id: 'bear', name: '小熊蜜蜜', need: [{ t: '長椅', want: 1, item: 'bench', have: () => yard('bench').length }], gift: 'honey', ask: '蜜蜜在找東西', hello: '蜜蜜：「我的三罐蜂蜜滾到草地上了，幫我找找好嗎？」', todo: f => `找回蜂蜜（${f.n}／3），留意草地上的閃光`, thanks: '蜜蜜：「都找到了！這罐會發光的送你。」' },
  { id: 'fox', name: '狐狸阿楓', need: [{ t: '小帳篷', want: 1, item: 'tent', have: () => yard('tent').length }], gift: 'wheel', ask: '阿楓想比賽', hello: '阿楓：「來玩鬼抓人！抓到我三次就算你贏。」', todo: f => `用跑的抓到阿楓（${f.n}／3）`, thanks: '阿楓：「哈……你跑好快！風車送你。」' },
  { id: 'moonie', name: '月兔小白', need: [{ t: '認識的朋友', want: 5, have: () => save.friends.length }, { t: '螢火蟲罐', want: 1, item: 'jar', have: () => yard('jar').length }], gift: 'moon', ask: '小白從月亮下來了', hello: '小白：「月亮上跳得好高，在這裡也陪我跳五下嘛。」', todo: f => `在小白旁邊跳起來（${f.n}／5）`, thanks: '小白：「好開心！我把一小塊月亮留給你。」' },
]
const ready = d => d.need.every(n => n.have() >= n.want)
// 下一位客人：已經湊齊的優先，不然就照順序
// 條件還沒湊齊的下一位，用來提示要擺什麼
const wish = () => FRIENDS.find(d => !save.friends.includes(d.id) && !ready(d) && d.need.some(n => n.item && n.have() < n.want))
let guests = [], arrive = 5, carry = false, honey = [], rain = null, rang = -9, chip = 0, aim = null, gab = null, nextGab = 9
const active = id => guests.find(f => f.quest && f.d.id === id)
const spot = () => ({ x: 40 + Math.random() * 400, y: 262 + Math.random() * 76 })
function resetNight() {
  carry = false; honey = []; rain = null; gab = null; nextGab = 9; arrive = 4
  // 認識的朋友，每晚隨機來三位坐坐
  guests = [...save.friends].sort(() => Math.random() - .5).slice(0, 3).map(id => ({ d: FRIENDS.find(f => f.id === id), ...spot(), dir: Math.random() < .5 ? 1 : -1, step: 0, wait: 3 + Math.random() * 8, old: true, n: 0 }))
  quest()
}
function quest() {
  const doing = guests.filter(f => f.quest), wait = guests.filter(f => !f.old && !f.quest), el = $('quest'), row = []; let text = ''
  if (!rain && !editing) {
    doing.sort((a, b) => b.at - a.at).forEach(f => row.push(f.d.todo(f)))
    if (wait.length) { const g = wait[0]; row.push(`${wait.map(f => f.d.name.slice(-2)).join('、')}來作客了${wait.length > 1 ? '' : g.x < cam.x ? '，在左邊' : g.x > cam.x + vw ? '，在右邊' : ''}。走過去${touch ? '點牠' : '按 E '}聊天`) }
    if (!row.length) {
      const d = wish(), n = d?.need.find(n => n.have() < n.want)
      if (FRIENDS.some(d => !save.friends.includes(d.id) && ready(d))) row.push('有客人正在路上，在院子等一下')
      else if (n?.item) row.push(`下一位客人喜歡${n.t.replace('院子裡的', '')}（${n.have()}／${n.want}），按「佈置」放到院子裡`)
    }
    if (innerWidth <= 600 && row.length > 1) row.splice(1, 9, `還有 ${row.length - 1} 件事，看朋友簿`)   // 手機放不下，先顯示最近接的
    text = row.map(t => row.length > 1 ? `・${t}` : t).join('\n')
  }
  if (el.dataset.t !== text) { el.dataset.t = text; el.textContent = text; el.hidden = !text }
}
// 找一張沒人坐的椅子，離小兔近的優先
const taken = i => me.on === i || guests.some(f => f.on === i || f.seat === i)
const freeSeat = () => yard().filter(i => ITEMS[i.k].act === 'sit' && !taken(i)).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]
function leaveSeat(f) { if (f.on) f.y = clamp(f.on.y + 5, 242, 352); f.on = f.seat = null }
function goSit(f) { const s = freeSeat(); if (!s) return false; leaveSeat(f); f.seat = s; f.to = { x: s.x, y: s.y }; return true }
// 對話框跟著動物走。每位有自己的框（樣式在 index.html 的 .talk）和說話的音高
const VOICE = { hedgehog: 79, cat: 67, owl: 60, bear: 55, fox: 74, moonie: 86 }
function speak(f, line, chat = false) { const text = line.match(/^[^：「]+：「(.+)」$/)?.[1] || line; if (!chat) prop = null; guests.forEach(g => { if (g !== f && (!chat || g.busy)) g.say = null }); f.say = { text, t: 2.6 + text.length * .13, age: 0 }; if (!f.on && !f.to && f.d.id !== 'moonie') f.jump = .3; sound.fx('voice', VOICE[f.d.id]) }
const boxes = new Map()
function bubbles() {
  const z = k / dpr, free = !editing && !iris && !rain
  if (prop && (now > prop.until || prop.scene !== scene || editing)) prop = null
  for (const [f, el] of boxes) if (f !== prop && !guests.includes(f)) { el.remove(); boxes.delete(f) }
  for (const f of prop ? [...guests, prop] : guests) {
    let el = boxes.get(f); const on = free && f.say && (f === prop || scene === 'out')
    if (!on) { if (el && !el.hidden) el.hidden = true; continue }
    if (!el) { el = document.createElement('p'); el.className = `talk ${f.d.id}`; const b = document.createElement('span'); el.append(b); el.setAttribute('role', 'status'); $('stage').insertBefore(el, $('tip')); boxes.set(f, el) }
    if (el.dataset.t !== f.say.text || el.hidden) { el.dataset.t = f.say.text; el.firstChild.textContent = f.say.text; el.hidden = false; f.box = [el.offsetWidth, el.offsetHeight] }
    const [w, h] = f.box, x = ((f.o || f).x - cam.x) * z, left = clamp(x - w / 2, 8, innerWidth - w - 8), jump = f.jump > 0 ? Math.sin((1 - f.jump / (f.d.id === 'moonie' ? .55 : .3)) * Math.PI) * 6 : 0
    el.style.transform = `translate(${left.toFixed(1)}px,${Math.max(8, ((f.o ? f.o.y - Math.max(f.h, me.on === f.o ? ITEMS[f.o.k].seat + 26 : 0) : f.y - (f.on ? 9 : 0) - 31 - jump) - cam.y) * z - h - 10).toFixed(1)}px)`; el.style.setProperty('--tail', `${clamp(x - left, 18, w - 18).toFixed(1)}px`)
  }
}
function talk(f) {
  if (gab && (f === gab.a || f === gab.b)) hush()
  me.dir = Math.sign(f.x - me.x) || 1; f.dir = -me.dir
  if (f.old) { sound.fx('click'); const L = LINES[f.d.id], n = save.talk[f.d.id] || 0; save.talk[f.d.id] = (n + 1) % L.length; try { localStorage.setItem(KEY, JSON.stringify(save)) } catch {} f.wait = Math.max(f.wait, 5); speak(f, L[n]); return }
  if (!f.quest) { f.quest = true; f.at = now; f.n = 0; speak(f, f.d.hello); if (f.d.id === 'bear') honey = Array.from({ length: 3 }, (_, i) => ({ x: Math.round(35 + i * 150 + Math.random() * 110), y: Math.round(262 + Math.random() * 82) })); if (f.d.id === 'fox') f.safe = 1.5; if (f.d.id === 'cat') { hush(); guests.forEach(g => { if (g.old) { leaveSeat(g); g.to = null; g.wait = 3 } }); goSit(f) } quest(); return }
  if (f.d.id === 'hedgehog' && carry) { carry = false; sound.fx('munch'); finish(f); return }
  if (f.d.id === 'moonie') { hop(); return }
  speak(f, f.d.hello)
}
function finish(f) {
  f.quest = false; f.old = true; f.wait = 9; save.friends.push(f.d.id); arrive = 8; save.stars += 5
  sound.fx('gift'); burst(f.x, f.y - 14, '#ffb3a0', 16); burst(me.x, me.y - 14, GLOW, 12)
  speak(f, f.d.thanks); say(`得到「${ITEMS[f.d.gift].name}」和 5 顆星，到「佈置」就能擺出來。`, true); store(); hud(); quest()
}
function hop() {
  if (me.up || locked()) return
  me.vy = 120; sound.fx('hop'); const f = active('moonie')
  if (f && Math.hypot(f.x - me.x, f.y - me.y) < 50) { f.jump = .55; if (++f.n >= 5) finish(f); else quest() }
}
function stepTo(f, x, y, speed, dt) {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy), go = Math.min(d, speed * dt); if (d < 1) { f.step = 0; return true }
  f.x += dx / d * go; f.y += dy / d * go; f.step += go * .14; if (Math.abs(dx) > 2) f.dir = Math.sign(dx); return false
}
const pace = t => 2 + t.length * .13
let pairing = null                            // 正走過去找對方聊天的兩位
function hush() { if (!gab) return; gab.a.busy = gab.b.busy = false; gab.a.wait = gab.b.wait = 5; gab = null }
function updateGuests(dt) {
  if (scene !== 'out' || editing || me.sleep) return
  // 新客人：從院子邊走進來
  // 同時符合條件的會一位接一位走進來，排開站好
  if (!rain && (arrive -= dt) <= 0) {
    const d = FRIENDS.find(d => !save.friends.includes(d.id) && ready(d) && !guests.some(g => g.d === d)), n = guests.filter(f => !f.old).length; arrive = 2
    if (d) { const left = n % 2 ? me.x <= 240 : me.x > 240, far = 55 + (n >> 1) * 36; guests.push({ d, x: left ? -14 : W + 14, y: 300, dir: 1, step: 0, n: 0, to: { x: clamp(me.x + (left ? -far : far), 40, 440), y: 296 + n % 3 * 14 } }); sound.fx('bell'); say(`有客人來了，是${d.name}！過去打聲招呼吧。`, true) }
  }
  for (const f of guests) {
    if (f.jump > 0) f.jump -= dt
    if (f.say && (f.say.t -= dt) <= 0) f.say = null
    if (f.quest && f.d.id === 'fox' && !rain) { // 離小兔太近就換個方向跑
      f.safe -= dt; const near = Math.hypot(f.x - me.x, f.y - me.y)
      if (!f.to || Math.hypot(f.to.x - f.x, f.to.y - f.y) < 4 || near < 60 && !(f.turn > 0)) { let best = -1; for (let i = 0; i < 8; i++) { const p = spot(), d = Math.hypot(p.x - me.x, p.y - me.y) + Math.random() * 60; if (d > best) { best = d; f.to = p } } f.turn = .9 }
      f.turn -= dt; stepTo(f, f.to.x, f.to.y, f.safe > 0 ? 225 : 172, dt)
      if (near < 17 && f.safe <= 0) { f.n++; f.safe = 1.2; f.turn = 0; burst(f.x, f.y - 10, '#ffb066', 12); sound.fx('catch', f.n + 1); if (f.n >= 3) finish(f); else { speak(f, f.n === 1 ? '哇，被抓到了！再來！' : '好險……不對，又被抓到了！'); quest() } }
      continue
    }
    if (f.to) { if (stepTo(f, f.to.x, f.to.y, f.d.id === 'cat' && f.quest ? 85 : 62, dt)) { f.to = null; if (f.seat) { f.on = f.seat; f.seat = null; f.dir = Math.sign((me.on || me).x - f.x) || 1; sound.fx('sit') } } } else if (f.old && !f.busy && (f.wait -= dt) <= 0) { if (!f.on && !active('cat') && Math.random() < .5 && goSit(f)) { f.wait = 16 + Math.random() * 12; continue } leaveSeat(f); f.to = { x: clamp(f.x + Math.random() * 120 - 60, 24, 456), y: clamp(f.y + Math.random() * 40 - 20, 254, 345) }; f.wait = 6 + Math.random() * 9 }
    if (f.quest && f.d.id === 'cat' && !f.on && !f.seat) goSit(f)
    if (f.quest && f.d.id === 'cat' && me.on && f.on) { me.dir = Math.sign(f.x - me.x) || 1; f.n += dt; if (f.n >= 5) finish(f); else quest() }
  }
  // 兩位老朋友偶爾走到一起聊兩句
  if (gab) {
    gab.t -= dt; if (gab.t <= 0) { if (++gab.i >= gab.L.length) { gab.a.busy = gab.b.busy = false; gab.a.wait = gab.b.wait = 5; gab = null } else { gab.t = pace(gab.L[gab.i]); speak(gab.i % 2 ? gab.b : gab.a, gab.L[gab.i], true) } }
  } else if (!rain && !guests.some(f => f.quest) && (nextGab -= dt) <= 0) {
    nextGab = 12 + Math.random() * 12; const o = guests.filter(f => f.old && !(f.say || f.seat)).sort(() => Math.random() - .5)
    if (o.length > 1 && !prop) {
      let [a, b] = pairing && o.includes(pairing[0]) && o.includes(pairing[1]) ? pairing : o, id = `${a.d.id}+${b.d.id}`; if (!PAIRS[id]) { [a, b] = [b, a]; id = `${a.d.id}+${b.d.id}` }
      if (PAIRS[id]) {
        if (Math.hypot(a.x - b.x, a.y - b.y) > 60) { pairing = [a, b]; const walk = a.on && !b.on ? b : a, stay = walk === a ? b : a; leaveSeat(walk); walk.to = { x: stay.x + (stay.x > 240 ? -34 : 34), y: clamp(stay.y + 3, 242, 352) }; a.wait = b.wait = 14; nextGab = 3 }
        else { pairing = null; const L = pull(id, PAIRS[id]); a.busy = b.busy = true; a.to = b.to = null; a.dir = Math.sign(b.x - a.x) || 1; b.dir = -a.dir; gab = { a, b, L, i: 0, t: pace(L[0]) }; speak(a, L[0], true) }
      }
    }
  }
  if ((chip -= dt) <= 0) { chip = .4; quest() }
  const b = active('bear')
  if (b) honey = honey.filter(h => { if (Math.hypot(h.x - me.x, h.y - me.y) > 15) return true; b.n++; burst(h.x, h.y - 5, '#ffbe45'); sound.fx('catch', b.n); return false }), b.n >= 3 ? finish(b) : quest()
}

// ── 接流星 ── 敲鈴 → 走到院子中間 → 說明 → 倒數 → 30 秒 → 結算。漏掉只會中斷連接，不扣分
const locked = () => rain && rain.phase !== 'play'
function panel(title, lines, yes, no, onYes) {
  $('pics').hidden = true; $('pt').textContent = title; $('pl').replaceChildren(...lines.map(t => { const p = document.createElement('p'); if (Array.isArray(t)) { p.className = 'big'; t = t[0] } p.textContent = t; return p }))
  $('yes').textContent = yes; $('no').textContent = no; $('yes').onclick = onYes; $('panel').hidden = false; $('yes').focus({ preventScroll: true })
}
function startRain() {
  if (rain) return
  closeAll(); standUp(); rang = now; sound.fx('bell'); $('say').classList.add('off'); falling.length = 0
  rain = { phase: 'walk', stars: [] }; quest()
  me.goal = { x: 240, y: 300, run: explain }
}
function explain() {
  me.dir = 1; rain.phase = 'ready'
  panel('接流星', [], '開始', '先不要', countdown); $('pics').hidden = false
}
// 說明用的三張會動的小圖：跑到影子、跳起來接、橘色流星
const PICS = [...document.querySelectorAll('#pics canvas')].map(c => { c.width = 60; c.height = 52; return c.getContext('2d') })
function pictures() {
  if ($('pics').hidden || $('panel').hidden) return
  const t = calm ? .6 : now % 2 / 2
  PICS.forEach((c, i) => {
    r(c, 0, 0, 60, 52, '#33437a'); r(c, 0, 38, 60, 14, '#6d9a6c'); for (const [x, y] of [[6, 6], [50, 10], [36, 4], [14, 17]]) r(c, x, y, 1, 1, '#fff0bd')
    const at = i ? 30 : 42, run = i ? 1 : Math.min(1, t / .6), x = i ? 30 : 12 + 30 * run, up = i === 1 && t > .45 && t < .95 ? Math.sin((t - .45) / .5 * Math.PI) * 11 : 0, hit = i === 1 ? .7 : .85, y = -4 + t / hit * (i === 1 ? 14 : 22)
    r(c, at - 6, 45, 13, 2, 'rgba(20,25,45,.5)'); r(c, at - 3, 45, 7, 2, i === 2 ? '#ff9f5a' : GLOW)
    c.save(); c.translate(Math.round(x), 46 - Math.round(up + (run < 1 ? Math.abs(Math.sin(t * 24)) * 2 : 0))); bunny(c); c.restore()
    if (t < hit) { for (let j = 1; j < 6; j++) r(c, at, y - j * 4, 1, 3, i === 2 ? '#ff9f5a' : GLOW); star(c, at, Math.round(y), i === 2 ? 2 : 1); if (i === 2) r(c, at - 1, Math.round(y) - 1, 3, 3, '#ff9f5a') }
    else for (let j = 0; j < 6; j++) r(c, at + Math.cos(j) * (t - hit) * 60, 18 + Math.sin(j) * (t - hit) * 50, 2, 2, i === 2 ? '#ff9f5a' : GLOW)
  })
}
function bunny(c) { const s = '#f2d9bd', q = '#d89991'; for (const [x, y, w, h, k] of [[-5, -22, 4, 9, s], [2, -23, 4, 10, s], [-4, -20, 2, 6, q], [3, -21, 2, 6, q], [-7, -14, 15, 13, s], [-5, -11, 12, 9, '#fff0db'], [2, -10, 2, 3, '#45364c'], [6, -7, 2, 2, '#d88f8c'], [-9, -6, 3, 4, '#fff'], [-5, -2, 4, 2, s], [2, -2, 4, 2, s]]) r(c, x, y, w, h, k) }
function countdown() { $('panel').hidden = true; rain = { phase: 'count', t: 3, n: 0, got: 0, combo: 0, next: .2, count: 0, stars: [], shown: 0 }; me.x = 240; me.y = 300; cv.focus({ preventScroll: true }) }
function bigText(t) { const el = $('big'); el.textContent = t; el.hidden = !t; if (t && !calm) el.animate([{ transform: 'scale(1.5)', opacity: .2 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220, easing: 'ease-out' }) }
function score() { const s = Math.ceil(rain.t); $('left').textContent = `剩 ${s} 秒`; $('points').textContent = `${rain.n} 分`; $('got').textContent = `+${rain.got}`; $('combo').textContent = rain.combo > 2 ? `連續接到 ${rain.combo} 顆` : ''; $('gauge').style.transform = `scaleX(${rain.t / 30})`; $('timer').classList.toggle('hurry', s <= 5) }
// 接到的流星當下就存進口袋，所以不管怎麼離開都不會不見
function endRain() { if (!rain) return; if (rain.n > save.best) { save.best = rain.n; keep() } rain = null; me.goal = null; bigText(''); $('panel').hidden = $('timer').hidden = true; nextStar = 3; quest() }
function finishRain(early = false) {
  const { n, got } = rain, top = n > save.best
  rain = { phase: 'over', stars: [] }; me.goal = null; me.step = 0; if (top) save.best = n; store(); hud(); sound.fx('gift'); burst(me.x, me.y - 20, GLOW, 20)
  $('timer').hidden = true; bigText(early ? '先到這裡' : '時間到！')
  setTimeout(() => {
    if (rain?.phase !== 'over') return
    bigText(''); panel('這次的成績', [[`+${got} 顆星星`], got ? '都放進口袋了，可以拿去佈置。' : '這次沒接到，流星還會再來。', top ? `${n} 分，新的最高紀錄！` : `${n} 分，最高紀錄 ${save.best} 分`], '再玩一次', '結束', countdown)
  }, early ? 700 : 1300)
}
$('leave').addEventListener('click', () => { if (rain?.phase === 'play') finishRain(true) })
function closePanel() { endRain(); cv.focus({ preventScroll: true }); const f = active('owl'); if (f) { if (save.best >= 15) finish(f); else speak(f, '再練一下，拿到 15 分就行，咕！') } }
function updateRain(dt) {
  if (!rain) return
  if (rain.phase === 'count') {
    rain.t -= dt; const k = Math.ceil(rain.t)
    if (k > 0 && k !== rain.shown) { rain.shown = k; bigText(String(k)); sound.fx('catch', 3 - k) }
    if (rain.t <= 0) { rain.phase = 'play'; rain.t = 30; bigText('開始！'); sound.fx('bell'); setTimeout(() => { if ($('big').textContent === '開始！') bigText('') }, 700); $('timer').hidden = false; score() }
    return
  }
  if (rain.phase !== 'play') return
  rain.t -= dt
  if (rain.t > 1.8 && (rain.next -= dt) <= 0) {
    const gold = ++rain.count % 8 === 0, a = Math.max(18, cam.x + 14, me.x - 130), b = Math.min(W - 18, cam.x + vw - 14, me.x + 130)
    rain.stars.push({ x: Math.round(a + Math.random() * Math.max(0, b - a)), y: Math.round(256 + Math.random() * 80), h: 190, v: gold ? 150 : 95 + rain.count, gold }); rain.next = Math.max(.5, .95 - rain.count * .015)
  }
  rain.stars = rain.stars.filter(s => {
    s.h -= s.v * dt
    if (s.h < 24 + me.up && Math.hypot(s.x - me.x, (s.y - me.y) * 1.2) < 19) {
      const high = me.up > 3, p = (s.gold ? 3 : 1) * (high ? 2 : 1); rain.n += p; const got = s.gold ? 3 : 1; rain.got += got; save.stars += got; hud(); keep(); bits.push({ x: s.x, y: s.y - 34, dx: 0, dy: -14, life: .9, text: p }); burst(s.x, s.y - 12, s.gold ? '#ff9f5a' : GLOW, high ? 14 : 8); sound.fx('catch', rain.combo++); return false
    }
    if (s.h <= 0) { rain.combo = 0; burst(s.x, s.y, '#8f9ac0', 4); return false }
    return true
  })
  if (rain.t <= 0) finishRain(); else score()
}

// 動物的樣子：和小兔一樣用方塊拼，T 是依照燈光調色
function animal(c, f, T) {
  const id = f.d.id, jump = f.jump > 0 ? id === 'moonie' ? Math.sin((1 - f.jump / .55) * Math.PI) * 16 : Math.sin((1 - f.jump / .3) * Math.PI) * 4 : 0, hop = f.step ? Math.round(Math.abs(Math.sin(f.step)) * 2) : 0, w = f.step ? Math.round(Math.sin(f.step) * 2) : 0
  if (!f.on) r(c, -8, -1, 17, 2, 'rgba(25,30,50,.4)')
  const p = (x, y, w, h, col) => { c.fillStyle = T(col); c.fillRect(f.dir > 0 ? x - 8 : 8 - x - w, y - hop - Math.round(jump), w, h) }, eye = '#45364c', shut = (now + f.d.name.length) % 4.1 < .14, eyes = (x, y) => shut ? p(x, y + 2, 2, 1, eye) : p(x, y, 2, 3, eye)
  if (id === 'hedgehog') { for (let i = 0; i < 6; i++) p(i * 2 - 1, -13 - (i % 2) * 2 - Math.min(i, 5 - i), 2, 10, i % 2 ? '#8a6250' : '#6d4a42'); p(-1, -11, 12, 9, '#7d5648'); p(1, -9, 2, 2, '#a88068'); p(5, -11, 2, 2, '#a88068'); p(9, -9, 7, 7, '#f0d9b5'); p(8, -11, 3, 3, '#d9b48e'); eyes(11, -8); p(15, -6, 2, 2, eye); p(2 + w, -2, 3, 2, '#d9b48e'); p(10 - w, -2, 3, 2, '#d9b48e') }
  if (id === 'cat') { p(-4, -15 + Math.round(Math.sin(now * 2)), 3, 9, '#e8955a'); p(-3, -8, 4, 3, '#e8955a'); p(0, -11, 13, 10, '#eda06a'); p(6, -18, 11, 11, '#eda06a'); p(6, -21, 3, 4, '#eda06a'); p(13, -21, 3, 4, '#eda06a'); p(3, -11, 2, 5, '#cf7a45'); p(0, -11, 2, 4, '#cf7a45'); p(10, -18, 2, 3, '#cf7a45'); p(12, -11, 5, 3, '#fff0db'); eyes(9, -14); eyes(14, -14); p(12, -11, 2, 1, '#d88f8c'); p(1 + w, -2, 3, 2, '#fff0db'); p(9 - w, -2, 3, 2, '#fff0db') }
  if (id === 'owl') { p(1, -20, 14, 19, '#8a6a5c'); p(0, -22, 4, 4, '#8a6a5c'); p(12, -22, 4, 4, '#8a6a5c'); p(4, -11, 9, 9, '#e2c9a5'); for (let i = 0; i < 3; i++) p(5 + i * 3, -9 + i % 2 * 3, 2, 1, '#a88068'); p(2, -18, 6, 6, '#fff0bd'); p(9, -18, 6, 6, '#fff0bd'); eyes(4, -16); eyes(11, -16); p(7, -13, 3, 3, '#f5a858'); p(0, -13, 3, 9, '#6d4f48'); p(13, -13, 3, 9, '#6d4f48'); p(4, -1, 3, 1, '#f5a858'); p(10, -1, 3, 1, '#f5a858') }
  if (id === 'bear') { p(-2, -14, 18, 13, '#a9704e'); p(2, -25, 16, 14, '#b97e59'); p(2, -28, 4, 4, '#a9704e'); p(13, -28, 4, 4, '#a9704e'); p(9, -18, 8, 6, '#f0d9b5'); eyes(7, -20); eyes(14, -20); p(12, -18, 3, 2, eye); p(4, -11, 9, 8, '#d9ab80'); p(0 + w, -2, 5, 2, '#8a5a40'); p(10 - w, -2, 5, 2, '#8a5a40'); p(3, -13, 13, 2, '#d96f5a') }
  if (id === 'fox') { p(-9, -13, 9, 6, '#e8764a'); p(-11, -14, 4, 5, '#fff0db'); p(-1, -11, 14, 9, '#e8764a'); p(8, -18, 10, 9, '#e8764a'); p(8, -22, 3, 5, '#e8764a'); p(14, -22, 3, 5, '#e8764a'); p(9, -21, 1, 3, '#45364c'); p(12, -12, 7, 3, '#fff0db'); eyes(13, -16); p(18, -12, 2, 2, eye); p(1 + w, -3, 3, 3, '#5a3a40'); p(9 - w, -3, 3, 3, '#5a3a40') }
  if (id === 'moonie') { p(2, -23, 4, 10, '#eef0ff'); p(9, -24, 4, 11, '#eef0ff'); p(3, -21, 2, 6, '#b9b4ea'); p(10, -22, 2, 6, '#b9b4ea'); p(0, -14, 15, 13, '#eef0ff'); p(2, -11, 12, 9, '#fff'); eyes(9, -10); p(13, -7, 2, 2, '#c99ad0'); p(-2, -6, 3, 4, '#fff'); p(4, -13, 3, 1, GLOW); p(5, -14, 1, 3, GLOW); p(2 + w, -2, 4, 2, '#eef0ff'); p(9 - w, -2, 4, 2, '#eef0ff') }
  if (!f.old && !f.quest && Math.sin(now * 5) > -.6) { const y = -36 - hop; r(c, -1, y, 3, 6, '#ffb066'); r(c, -1, y + 7, 3, 2, '#ffb066') }
}
function book() {
  const el = $('book'); if (!el.hidden) { el.hidden = true; return }
  if (editing || rain) return
  closeAll(); $('bt').textContent = '朋友簿'; $('back').hidden = $('who').hidden = true; $('list').hidden = false
  $('score').textContent = `認識了 ${save.friends.length}／${FRIENDS.length} 位朋友。把牠們喜歡的東西擺在院子裡，牠們就會來。接流星最高紀錄 ${save.best} 分${save.friends.length ? '。點認識的朋友，可以看牠的小檔案' : ''}`
  $('cards').replaceChildren(...FRIENDS.map(d => {
    const met = save.friends.includes(d.id), card = document.createElement(met ? 'button' : 'div'), c = canvas(36, 36), q = c.getContext('2d'), t = document.createElement('div'), b = document.createElement('b')
    q.translate(18, 32); animal(q, { d, dir: 1, step: 0, old: true }, met ? k => k : () => '#6d4350'); card.className = met ? 'card' : 'card no'
    const at = guests.find(f => f.d === d), here = !!at, next = !here && (ready(d) || wish() === d); if (next) card.classList.add('next')
    b.textContent = met || here || d.id === 'hedgehog' ? d.name : '還沒認識的朋友'; t.append(b)
    const row = (text, cls) => { const s = document.createElement('span'); s.textContent = text; s.className = cls || ''; t.append(s) }
    if (met) { row(`送了你「${ITEMS[d.gift].name}」`); row('看小檔案 ›', 'more'); card.addEventListener('click', () => who(d)) }
    else { d.need.forEach(n => { const v = n.have(); row(`${v >= n.want ? '✓' : '○'} ${n.t} ${Math.min(v, n.want)}／${n.want}`, v >= n.want ? 'yes' : '') }); row(at?.quest ? d.todo(at) : here ? '現在就在院子裡，去找牠聊天' : !ready(d) ? '' : '條件齊了，在院子等一下就會來', 'yes') }
    card.append(c, t); return card
  }))
  el.hidden = false; $('shut').focus()
}
// 認識的朋友的小檔案，內容在 lines.js 的 PROFILES
function who(d) {
  const p = PROFILES[d.id], c = canvas(36, 36), q = c.getContext('2d'), make = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e }
  q.translate(18, 32); animal(q, { d, dir: 1, step: 0, old: true }, k => k)
  const head = make('div', '', 'face'), names = make('div', ''), list = make('dl', ''), said = make('p', '', `talk ${d.id}`)
  names.append(make('b', d.name), make('span', p.title)); head.append(c, names); p.rows.forEach(([k, v]) => list.append(make('dt', k), make('dd', v))); said.append(make('span', pull(`who-${d.id}`, p.mutter)))
  $('who').replaceChildren(head, list, make('small', `${d.name.slice(-2)}的碎碎念`), said)
  $('bt').textContent = '小檔案'; $('list').hidden = true; $('who').hidden = $('back').hidden = false; $('book').scrollTop = 0; $('back').focus({ preventScroll: true }); sound.fx('voice', VOICE[d.id])
}
$('back').addEventListener('click', () => { $('book').hidden = true; book() })

// ── 設定 ──
const SIZES = { small: ['小', .8], mid: ['中', .9], big: ['大', 1], huge: ['特大', 1.15] }
let size = 'big'; try { size = localStorage.getItem('star-size') || size } catch {}
function resize(id) {
  size = SIZES[id] ? id : 'big'; document.documentElement.style.setProperty('--fs', SIZES[size][1]); try { localStorage.setItem('star-size', size) } catch {}
  $('sizes').replaceChildren(...Object.entries(SIZES).map(([id, [name]]) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', id === size); b.addEventListener('click', () => { resize(id); sound.fx('click'); $('sizes').querySelector('[aria-pressed=true]').focus() }); return b }))
  $('tip').dataset.t = ''; boxes.forEach(el => { el.dataset.t = '' })    // 字變大小，對話框要重新量
}
resize(size)
const closeAll = () => { $('book').hidden = $('settings').hidden = $('photo').hidden = true }
$('gear').addEventListener('click', () => { const open = $('settings').hidden; if (rain) return; closeAll(); $('settings').hidden = !open; if (open) $('ok').focus({ preventScroll: true }) })
$('ok').addEventListener('click', closeAll)
// 拍一張：只留下畫面，不拍按鈕和文字
let shooting = false
$('snap').addEventListener('click', () => {
  shooting = true; draw(); shooting = false; const url = cv.toDataURL('image/png')
  $('shot').src = $('save').href = url; closeAll(); $('photo').hidden = false; sound.fx('star'); $('save').focus({ preventScroll: true })
})
$('nah').addEventListener('click', closeAll)

function standUp() { if (me.on && !me.sleep) { me.y = clamp(me.on.y + 5, area(scene)[1], area(scene)[3]); me.on = null } }
const camGoal = () => [clamp(me.x - vw / 2, 0, W - vw), clamp(256 + (me.y - 270) * .35 - vh * .53, 0, H - vh)]
const snapCam = () => { [cam.x, cam.y] = camGoal() }

// ── 畫面 ──
function rabbit(c) {
  const seat = me.on ? ITEMS[me.on.k].seat || 0 : 0, T = tint(me.x, me.y - 4 - (me.sleep ? 14 : 0)), r = (c, x, y, w, h, col) => plain(c, x, y, w, h, T(col)), x = -7, y = 0
  if (me.sleep) { // 只露出頭
    const a = -19, b = -31, s = '#f2d9bd'
    r(c, a - 1, b - 5, 4, 8, s); r(c, a + 6, b - 6, 4, 9, s); r(c, a, b - 3, 2, 5, '#d89991'); r(c, a + 7, b - 4, 2, 5, '#d89991'); r(c, a - 1, b + 2, 14, 10, s); r(c, a + 1, b + 4, 12, 7, '#fff0db'); r(c, a + 8, b + 7, 3, 1, '#45364c'); r(c, a + 12, b + 8, 2, 2, '#d88f8c')
    for (let i = 0; i < 3; i++) { const q = (now * .5 + i / 3) % 1, u = a + 16 + q * 12, v = b - q * 22; c.globalAlpha = 1 - q; r(c, u, v, 4, 1, '#fff0db'); r(c, u + 2, v + 1, 1, 1, '#fff0db'); r(c, u + 1, v + 2, 1, 1, '#fff0db'); r(c, u, v + 3, 4, 1, '#fff0db'); c.globalAlpha = 1 }
    return
  }
  c.translate(0, -seat)
  if (me.wake > 0) { // 剛睡醒：頭毛亂翹、一隻耳朵垂下來，揉揉眼打個呵欠，再伸懶腰
    const t = 5.5 - me.wake, yawn = t > 1 && t < 2.7, up = t > 2.9 && t < 3.9 ? 3 : 0, sway = t < 1 ? Math.round(Math.sin(t * 5)) : 0, b = (x, y, w, h, col) => { c.fillStyle = T(col); c.fillRect((me.dir > 0 ? x - 7 : 8 - x - w) + sway, y, w, h) }, s = '#f2d9bd', e = '#45364c'
    r(c, -8, -1, 17, 2, 'rgba(25,30,50,.4)')
    if (up) { b(2, -26, 4, 10, s); b(9, -27, 4, 11, s); b(3, -24, 2, 6, '#d89991'); b(10, -25, 2, 6, '#d89991') } else { b(-1, -17, 6, 4, s); b(-3, -15, 4, 6, s); b(-2, -13, 2, 3, '#d89991'); b(9, -23, 4, 10, s); b(10, -21, 2, 6, '#d89991') }
    b(5, -17 - up, 2, 3, s); b(7, -16 - up, 1, 2, s); b(4, -18 - up, 1, 2, s)
    b(0, -14 - up, 15, 13 + up, s); b(2, -11 - up, 12, 9 + up, '#fff0db'); b(-2, -6, 3, 4, '#fff'); b(2, -2, 4, 2, s); b(9, -2, 4, 2, s)
    b(4, -9 - up, 3, 1, e); b(10, -9 - up, 3, 1, e); b(3, -7 - up, 2, 1, '#f0a9a0'); b(12, -7 - up, 2, 1, '#f0a9a0')
    if (yawn) { b(7, -7, 3, 4, '#8c3f46'); b(7, -4, 3, 1, '#e88f8a'); b(13, -10, 1, 2, '#9fd0e8') } else b(8, -6 - up, 2, 1, '#d88f8c')
    if (t < 1) { const h = Math.round(Math.sin(t * 16)); b(9, -10 + h, 4, 3, s) }
    if (up) { b(-3, -13, 3, 3, s); b(15, -13, 3, 3, s) }
    if (t < 2.7) for (let i = 0; i < 3; i++) r(c, 10 + i * 4, -26, 2, 2, t * 2 % 4 > i ? '#fff0db' : '#a58a86')
    return
  }
  const walk = me.step > 0, hop = me.up || (walk ? Math.abs(Math.sin(me.step)) * 3 : 0), top = y - Math.round(hop * q) / q, f = me.up ? 2 : walk ? Math.round(Math.sin(me.step) * 2) : 0
  if (!me.on) r(c, x - 1, y - 1, 17, 2, 'rgba(25,30,50,.4)')
  const part = (ox, oy, w, h, col) => { c.fillStyle = T(col); c.fillRect(me.dir > 0 ? x + ox : x + 15 - ox - w, top + oy, w, h) }, s = '#f2d9bd', p = '#d89991'
  const ear = me.still > 2 && now % 4 < .18 ? 1 : 0, blink = now % 3.7 < .13 || me.on && now % 9 > 6
  part(2, -21 - (hop > 1 ? 0 : 1) + ear * 2, 4, 9, s); part(9, -23, 4, 10, s); part(3, -20 + ear * 2, 2, 6, p); part(10, -21, 2, 6, p)
  part(0, -14, 15, 13, s); part(2, -11, 12, 9, '#fff0db'); blink ? part(9, -8, 3, 1, '#45364c') : part(9, -10, 2, 3, '#45364c'); part(13, -7, 2, 2, '#d88f8c'); part(-2, -6, 3, 4, '#fff')
  part(2 + f, -2, 4, 2, s); part(9 - f, -2, 4, 2, s)
}
const DIGIT = { 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 6: '011100111101111' }
function digits(n) { r(g, -6, 2, 5, 1, HOT); r(g, -4, 0, 1, 5, HOT); [...DIGIT[n]].forEach((v, i) => +v && r(g, 1 + i % 3 * 2, -2 + Math.floor(i / 3) * 2, 2, 2, HOT)) }
function star(c, x, y, s) { r(c, x - 1, y - 2 - s, 3, 5 + s * 2, GLOW); r(c, x - 2 - s, y - 1, 5 + s * 2, 3, GLOW); r(c, x - 2, y - 2, 5, 5, GLOW); r(c, x - 1, y - 1, 3, 3, '#fffdf0') }
// ── 燈光 ──
// 每一格都重算整個畫面的燈光太重，所以先把背景和每件家具「連同燈光」畫好存起來，
// 平常只要貼圖；家具移動或開關燈時才重算（dirty）。
const halos = {}
function halo(rad, col) {
  const id = rad + col; if (halos[id]) return halos[id]
  const c = canvas(rad * 2, rad * 2), q = c.getContext('2d'), n = 12
  for (let i = 0; i < n; i++) { q.globalAlpha = .035 + i * .011; disc(q, rad, rad, (rad - 1) * (1 - i / n), col, .82) }
  return halos[id] = c
}
const light = canvas(W, H), lg = light.getContext('2d', { willReadFrequently: true })
const lit = canvas(W, H), bake = lit.getContext('2d')
let rgb = null, baked = [], beat = -1
const lamp = (x, y, rad, col = '#ffb866', a = 1) => { lg.globalAlpha = clamp(a, 0, 1); lg.drawImage(halo(rad, col), Math.round(x - rad), Math.round(y - rad)); lg.globalAlpha = 1 }
// 會發光又會動的東西（星星、螢火蟲、火光），直接疊一圈光上去
const shine = (x, y, rad, col, a) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a, 0, 1); g.drawImage(halo(rad, col), x - rad, y - rad); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
const parts = {}
// 小兔依照腳下的亮度調色
function tint(x, y) {
  const i = (clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)) * 4, m = [0, 1, 2].map(n => Math.min(16, Math.round(Math.min(1, rgb[i + n] / 255 * .72 + .42) * 16)))
  const id = m.join(), hold = parts[id] ||= {}
  return col => hold[col] ||= col[0] !== '#' ? col : (h => `rgb(${m.map((v, n) => Math.round(parseInt(h.substr(n * 2, 2), 16) * v / 16)).join()})`)(col.length === 4 ? [...col.slice(1)].map(v => v + v).join('') : col.slice(1))
}
const paint = (c, i) => { const d = ITEMS[i.k]; c.save(); if (i.f && i.k !== 'post') { c.translate(i.x * 2 + 1, 0); c.scale(-1, 1) } dyed(i.c, () => d.draw(c, i.x, i.y, !i.off, now, i.f ? -1 : 1)); c.restore() }
const MOVING = { table: 1, jar: 1, desk: 1, wheel: 1 }
function bakeItem(b) {
  const { i, x, y, c } = b, q = c.getContext('2d'), m = canvas(c.width, c.height), p = m.getContext('2d')
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.translate(-x, -y); paint(q, i)
  p.drawImage(light, -x, -y); p.globalCompositeOperation = 'destination-in'; p.drawImage(c, 0, 0)
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'multiply'; q.drawImage(m, 0, 0)
}
function relight() {
  dirty = false
  const mine = save.items.filter(i => i.s === scene), low = i => ITEMS[i.k].flat || ITEMS[i.k].where === 'wall' || ITEMS[i.k].where === 'tree' && i.k !== 'swing'
  lg.globalCompositeOperation = 'source-over'; lg.fillStyle = scene === 'out' ? '#6f7fb8' : '#a394a4'; lg.fillRect(0, 0, W, H); lg.globalCompositeOperation = 'lighter'
  if (scene === 'out') {
    lamp(291, 212, 56); lamp(377, 212, 60); lamp(330, 214, 40); lamp(291, 252, 38, '#ffb866', .6); lamp(377, 252, 44, '#ffb866', .6); lamp(340, 154, 26); lamp(196, 134, 34, '#d8d0ff', .7)
    WIRE.forEach(p => p.b && lamp(p.x, p.y + 3, 32, '#ffb070', .8))
    lamp(62, 160, 62, '#9aa0c8', .55)                       // 樹上一點月光，看得清楚葉子
    if (save.tree === 'moonleaf') lamp(60, 158, 60, '#b8b0ff', .8)
    if (save.house.roof === 'night') lamp(336, 110, 26); if (save.house.roof !== 'oak') lamp(340, 116, 34, '#a8a8d0', .6)
    if (save.house.door === 'sesame') { lamp(312, 203, 20); lamp(350, 203, 20) }
  } else { lamp(FIRE.x, FIRE.y - 14, 150, '#ffc08a', .8); lamp(FIRE.x, FIRE.y - 14, 70); lamp(166, 160, 34, '#8f9fe0', .6); lamp(213, 148, 24) }
  mine.forEach(i => { const L = ITEMS[i.k].light; if (L && !i.off) lamp(i.x + L[0] * (i.f ? -1 : 1), i.y + L[1], L[2], L[3]) })
  if (editing) { lg.globalAlpha = .35; lg.fillStyle = '#fff'; lg.fillRect(0, 0, W, H); lg.globalAlpha = 1 }
  rgb = lg.getImageData(0, 0, W, H).data
  bake.globalCompositeOperation = 'source-over'; bake.drawImage(bg[scene], 0, 0)
  if (scene === 'out') { r(bake, 174, 190, 4, 52, WOOD2); r(bake, 172, 188, 8, 3, WOOD); WIRE.forEach(p => r(bake, p.x, p.y, 3, 1, '#5c4a5c')) }
  mine.filter(low).forEach(i => paint(bake, i))
  bake.globalCompositeOperation = 'multiply'; bake.drawImage(light, 0, 0)
  baked = mine.filter(i => !low(i)).map(i => { const d = ITEMS[i.k], w = d.w + 12; const b = { i, x: Math.round(i.x - w / 2), y: i.y - d.h - 8, c: canvas(w, d.h + 11) }; bakeItem(b); return b })
}
const WIRE = (() => { const a = []; for (const [x0, y0, x1, y1, n] of [[84, 188, 176, 192, 6], [176, 192, 262, 182, 6]]) for (let i = 0; i <= 40; i++) { const u = i / 40; a.push({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + 20 * 4 * u * (1 - u), b: i % 7 === 4 }) } return a })()
const place = (x, y, f) => { g.save(); g.translate(Math.round(x * q) / q, Math.round(y * q) / q); f(); g.restore() }
function draw() {
  if (dirty) relight()
  const tick = Math.floor(now * 5); if (tick !== beat) { beat = tick; baked.forEach(b => MOVING[b.i.k] && bakeItem(b)) }
  // 鏡頭和小兔對齊到螢幕的像素，不是遊戲的大像素，移動才會滑順
  const cx = Math.round(cam.x * q), cy = Math.round(cam.y * q)
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = scene === 'out' ? '#233f42' : '#2a1a24'; g.fillRect(0, 0, cv.width, cv.height)    // 運鏡超出院子邊緣時的底色
  g.setTransform(q, 0, 0, q, -cx, -cy); g.imageSmoothingEnabled = false; g.drawImage(lit, 0, 0)
  if (scene === 'out') {
    for (let i = 0; i < 12; i++) if (Math.sin(now * 1.7 + i * 2.4) > .3) { const x = hash(i) * W, y = 20 + hash(i + 99) * 130; if (x > 110 && x < 270 || y < 110) r(g, x - 1, y, 3, 1, HOT), r(g, x, y - 1, 1, 3, HOT) }
    WIRE.forEach((p, i) => p.b && bulb(g, p.x + 1, p.y + 1, i, now))
    r(g, 180, 196, 1, 4, '#5c4a5c'); const sw = rain || now - rang < 1.5 ? Math.round(Math.sin(now * 22) * 1.4) : 0; r(g, 177 + sw, 200, 7, 5, '#ffd37a'); r(g, 176 + sw, 205, 9, 2, '#e8a94f'); r(g, 180 - sw, 207, 2, 2, HOT)
    if (meteor) place(meteor.x, meteor.y, () => { shine(0, 0, 26, '#ffe9a0', .6); for (let i = 0; i < 16; i++) { g.globalAlpha = 1 - i / 16; r(g, i * 2, -i * .36, 3, i < 3 ? 3 : 1, i < 4 ? '#fffdf0' : GLOW) } g.globalAlpha = 1 })
    const T = tint(PATCH[1].x, PATCH[1].y); PATCH.forEach((p, i) => { const v = pits[i]; if (v < 1) { r(g, p.x - 2, p.y - 1, 5, 1, T('#7a5148')); if (v > .3) { const h = v > .65 ? 5 : 3; r(g, p.x, p.y - h, 1, h, T('#8fc07c')); r(g, p.x - 1, p.y - h, 3, 1, T('#8fc07c')) } } else { r(g, p.x - 2, p.y - 3, 5, 3, T('#f5a858')); r(g, p.x, p.y - 9, 1, 6, T('#8fc07c')); r(g, p.x - 3, p.y - 8, 2, 4, T('#8fc07c')); r(g, p.x + 2, p.y - 8, 2, 4, T('#8fc07c')) } })
  } else { fire(); shine(FIRE.x, FIRE.y - 14, 70, '#a0502a', .14 + flare * .5 + Math.sin(now * 9) * .05 + Math.sin(now * 23) * .04) }
  const line = baked.map(b => ({ y: b.i.y, f: () => g.drawImage(b.c, b.x, b.y) }))
  line.push({ y: me.on ? me.on.y + .1 : me.y, f: () => place(me.x, me.y, () => rabbit(g)) })
  if (scene === 'out') falling.forEach((s, i) => line.push({ y: s.y, f: () => place(s.x, s.y - 6 - s.h + (s.h ? 0 : Math.sin(now * 3 + i) * 1.5), () => {
    shine(0, 0, 26, '#8a7a40', .75); if (s.h) for (let j = 1; j < 9; j++) { g.globalAlpha = .7 - j * .08; r(g, 0, -j * 5, 1, 4, GLOW) } g.globalAlpha = 1; star(g, 0, 0, s.h ? 1 : 2) }) }))
  if (scene === 'out') {
    guests.forEach(f => line.push({ y: f.on ? f.on.y + .1 : f.y, f: () => place(f.x, f.y - (f.on ? ITEMS[f.on.k].seat : 0), () => animal(g, f, tint(f.x, f.y - 4))) }))
    honey.forEach(h => line.push({ y: h.y, f: () => { const T = tint(h.x, h.y); r(g, h.x - 3, h.y - 6, 7, 6, T('#ffbe45')); r(g, h.x - 3, h.y - 8, 7, 2, T('#f0d9b5')); r(g, h.x - 5, h.y - 2, 11, 2, T('#5b8a5f')); if (Math.sin(now * 4 + h.x) > .5) { r(g, h.x + 3, h.y - 11, 3, 1, HOT); r(g, h.x + 4, h.y - 12, 1, 3, HOT) } } }))
    if (rain) rain.stars.forEach(s => { r(g, s.x - 5, s.y, 11, 2, 'rgba(20,25,45,.45)'); if (s.h < 60) r(g, s.x - 3, s.y, 7, 2, s.gold ? '#ff9f5a' : GLOW); line.push({ y: s.y, f: () => place(s.x, s.y - 6 - s.h, () => { shine(0, 0, 26, s.gold ? '#a0522a' : '#8a7a40', .75); for (let j = 1; j < 8; j++) { g.globalAlpha = .6 - j * .07; r(g, 0, -j * 5, 1, 4, GLOW) } g.globalAlpha = 1; star(g, 0, 0, s.gold ? 3 : 1); if (s.gold) r(g, -1, -1, 3, 3, '#ff9f5a') }) }) })
  }
  line.sort((a, b) => a.y - b.y).forEach(o => o.f())
  const leaf = scene === 'out' && TREES[save.tree]?.fall
  if (leaf) for (let i = 0; i < 16; i++) { const t = (now * (.06 + hash(i) * .05) + hash(i + 30)) % 1, x = 14 + hash(i + 60) * 90 + t * 50 + Math.sin(now * 1.3 + i) * 7, y = 162 + t * (86 + hash(i + 90) * 60); g.globalAlpha = Math.min(1, (1 - t) * 3, t * 8) * .85; place(x, y, () => drift(leaf[0], soft(leaf[1][i % leaf[1].length], 104), Math.sin(now * 3 + i) > 0)) } g.globalAlpha = 1
  if (scene === 'out') flies.forEach((f, i) => { const a = Math.sin(now * 2 + i * 1.9); if (a > -.3) place(f.x, f.y, () => { shine(1, 1, 12, '#8f9a50', .4 + a * .4); r(g, 0, 0, 2, 2, '#f4ffb0'); r(g, -1, 0, 4, 1, 'rgba(230,245,150,.5)') }) })
  if (carry) place(me.x, me.y - 34 + Math.sin(now * 3) * 1.5, () => { r(g, -2, 0, 5, 3, '#f5a858'); r(g, -1, 3, 3, 3, '#d97854'); r(g, 0, -4, 1, 4, '#8fc07c') })
  if (!editing && !rain && !iris && !shooting) hinted().forEach(i => place(i.x, i.y - ITEMS[i.k].h - 6 - Math.abs(Math.sin(now * 2.6)) * 4, () => {
    r(g, -8, -12, 17, 11, '#6d4350'); r(g, -7, -13, 15, 13, '#6d4350'); r(g, -7, -12, 15, 11, '#fff6e4'); r(g, -1, 0, 3, 2, '#6d4350')
    if (ITEMS[i.k].act === 'read') { r(g, -5, -10, 5, 7, '#c9665a'); r(g, 1, -10, 5, 7, '#c9665a'); r(g, 0, -9, 1, 7, '#8c3f46'); for (const a of [-4, 2]) { r(g, a, -8, 3, 1, '#ffd9c0'); r(g, a, -6, 3, 1, '#ffd9c0') } }
    else { for (let j = 0; j < 3; j++) { r(g, -3 - j, -10 + j, 2, 1, '#3b75a3'); r(g, -3 - j, -6 - j, 2, 1, '#3b75a3'); r(g, 2 + j, -10 + j, 2, 1, '#3b75a3'); r(g, 2 + j, -6 - j, 2, 1, '#3b75a3') } }
  }))
  bits.forEach(b => { g.globalAlpha = clamp(b.life * 2, 0, 1); place(b.x, b.y, () => b.text ? digits(b.text) : r(g, 0, 0, 2, 2, b.col)) }); g.globalAlpha = 1
  if (picked) { const [x0, y0, x1, y1] = frame(), x = x0 - 3, y = y0 - 3, w = x1 - x0 + 7, h = y1 - y0 + 6; for (const [a, b] of [[x, y], [x + w - 6, y], [x, y + h - 2], [x + w - 6, y + h - 2]]) r(g, a, b, 6, 2, HOT); for (const [a, b] of [[x, y], [x + w - 2, y], [x, y + h - 6], [x + w - 2, y + h - 6]]) r(g, a, b, 2, 6, HOT) }
  if (iris) { const x0 = Math.floor(cam.x) - 1, y0 = Math.floor(cam.y) - 1, w = vw + 3, e = clamp(iris.t, 0, 1), R = (1 - e) * Math.hypot(vw, vh) * .9, x = Math.round(me.x) - x0, y = Math.round(me.y) - 10; for (let j = y0; j < y0 + vh + 3; j++) { const d = R * R - (j - y) ** 2, a = d > 0 ? Math.round(Math.sqrt(d)) : 0; if (!a) r(g, x0, j, w, 1, '#1a1420'); else { if (x - a > 0) r(g, x0, j, x - a, 1, '#1a1420'); if (x + a < w) r(g, x0 + x + a, j, w - x - a, 1, '#1a1420') } } }
}
function fire() {
  const x = FIRE.x, y = FIRE.y - 5; r(g, x - 15, y - 4, 31, 4, '#5c3843'); r(g, x - 12, y - 7, 25, 4, '#7d4d3f'); r(g, x - 13, y - 6, 3, 2, '#c98f62')
  for (let i = -5; i <= 5; i++) { const h = (13 - Math.abs(i) * 1.9) * (1 + flare * .5) + Math.sin(now * 8 + i * 1.8) * 2.5 + Math.sin(now * 13 + i) * 1.5; r(g, x + i * 2.4 - 1, y - 6 - h, 3, h, '#f0713f'); r(g, x + i * 2.4 - 1, y - 6 - h * .66, 3, h * .66, '#ffab4d'); if (Math.abs(i) < 4) r(g, x + i * 2.4 - 1, y - 6 - h * .34, 3, h * .34, '#fff0a8') }
  for (let i = 0; i < 4; i++) { const q = (now * .7 + i / 4) % 1; g.globalAlpha = 1 - q; r(g, x + Math.sin(i * 5 + q * 5) * 9, y - 14 - q * 20, 1, 1, '#ffd37a') } g.globalAlpha = 1
}

// ── 提示按鈕：靠近東西才出現 ──
let tipW = 60
function tip() {
  const el = $('tip'); focus = null
  if (!iris && !me.sleep && !editing) {
    if (me.on) focus = { x: me.on.x, y: me.on.y, low: prop?.o === me.on, h: ITEMS[me.on.k].h + 6, label: '起來', run: standUp }
    else if (!me.goal) { let best = 24; for (const o of things()) { const d = Math.hypot(o.x - me.x, (o.y + o.gy - me.y) * 1.2) * (o.first ? .55 : 1); if (d < best) { best = d; focus = o } } }
  }
  if (el.hidden !== !focus) el.hidden = !focus
  if (!focus) return
  const text = focus.label; if (el.dataset.t !== text) { el.dataset.t = text; el.replaceChildren(); if (!touch) { const b = document.createElement('kbd'); b.textContent = 'E'; el.append(b) } el.append(text); el.hidden = false; tipW = el.offsetWidth }
  const z = k / dpr, w = tipW; el.style.transform = `translate(${Math.round(clamp((focus.x - cam.x) * z - w / 2, 8, innerWidth - w - 8))}px,${Math.round(focus.low ? (focus.y + 4 - cam.y) * z : Math.max(70, (focus.y - Math.max(focus.h, 26) - cam.y) * z - 44))}px)`
}
$('tip').addEventListener('click', () => { if (focus) { focus.run(); cv.focus({ preventScroll: true }) } })

// ── 佈置 ──
const fits = (d, s) => d.where !== 'tree' && fitsAny(d, s)
const fitsAny = (d, s) => d.where === 'any' || d.where === s || d.where === 'wall' && s === 'in'
function bound(i) { const d = ITEMS[i.k], [x0, y0, x1, y1] = area(i.s), m = d.w / 2; if (i.k === 'swing') { i.x = clamp(i.x, 82, 96); i.y = 240 } else if (d.where === 'tree') { i.x = clamp(i.x, 18 + m * .5, 100 - m * .5); i.y = clamp(i.y, 128, 196) } else if (d.where === 'wall') { i.x = clamp(i.x, 66 + m, 414 - m); i.y = clamp(i.y, 126 + d.h, 196) } else { i.x = clamp(i.x, x0 + m - 6, x1 - m + 6); i.y = clamp(i.y, y0 + (d.flat ? d.h - 8 : 0), y1) } i.x = Math.round(i.x); i.y = Math.round(i.y) }
// 紀念品：朋友送過，而且現在沒有擺出來
const owned = id => FRIENDS.some(f => f.gift === id && save.friends.includes(f.id)) && !save.items.some(i => i.k === id)
let series = 'sea', tab = 'one', part = 'every'
// ── 復原 ── 佈置時每次變動都記一步；打開佈置那一刻也留一份，擺壞了可以整個還原
let steps = [], latest = '', before = '', nudged = -1e9
const snap = () => JSON.stringify({ items: save.items, tree: save.tree, house: save.house, room: save.room, stars: save.stars })
function note() { if (!editing) return; const s = snap(); if (s === latest) return; steps.push(latest); if (steps.length > 200) steps.shift(); latest = s; undos() }
function forget() { steps = []; latest = before = snap(); undos() }
function undos() { $('undo').disabled = !steps.length; $('revert').disabled = latest === before }
function restore(s) { Object.assign(save, JSON.parse(s)); paintRoom(); paintHouse(); sound.fx('put'); hud(); select(null) }
function undo() { if (!steps.length) return; drag = null; latest = steps.pop(); restore(latest); store(); undos(); $('pick').textContent = '退回上一步了。' }
$('undo').addEventListener('click', undo)
$('revert').addEventListener('click', () => { restore(before); store(); $('pick').textContent = '回到這次佈置之前的樣子了。按錯的話，點「上一步」就會回來。' })
// 剛買的組合在按「放好了」之前是一整組：一起拖、一起換色、一起收
let group = null
const chosen = () => group || (picked ? [picked] : [])
const frame = () => { const b = [1e9, 1e9, -1e9, -1e9]; chosen().forEach(i => { const d = ITEMS[i.k]; b[0] = Math.min(b[0], i.x - Math.ceil(d.w / 2)); b[1] = Math.min(b[1], i.y - d.h); b[2] = Math.max(b[2], i.x + Math.ceil(d.w / 2)); b[3] = Math.max(b[3], i.y) }); return b }
// 整組移動：碰到邊界時全部退一樣多，隊形不會散掉
function shift(dx, dy) {
  let ex = 0, ey = 0
  for (const i of chosen()) { const c = { ...i, x: i.x + dx, y: i.y + dy }, x = c.x, y = c.y; bound(c); if (Math.abs(c.x - x) > Math.abs(ex)) ex = c.x - x; if (Math.abs(c.y - y) > Math.abs(ey)) ey = c.y - y }
  chosen().forEach(i => { i.x += dx + ex; i.y += dy + ey }); dirty = true
}
function card(name, cost, dear, tag, art, click) {
  const b = document.createElement('button'), c = canvas(84, 68), p = document.createElement('span'), n = document.createElement('span')
  art(c.getContext('2d')); p.className = 'price'; typeof cost === 'string' ? p.append(cost) : p.append(starIcon(), String(cost)); n.textContent = name
  if (tag) { const w = document.createElement('i'); w.textContent = tag; b.append(w) }
  b.className = dear ? 'dear' : ''; b.append(c, n, p); b.addEventListener('click', click); return b
}
const swatch = v => `linear-gradient(90deg,${v.show[0]} 0 34%,${v.show[1]} 34% 67%,${v.show[2]} 67%)`
const areaName = () => scene === 'in' ? '整個房間' : '整棟房子'
function shop() {
  const at = $('shop').scrollLeft, d0 = wish(), want = scene === 'out' && d0 ? d0.need.filter(n => n.have() < n.want && n.item).map(n => n.item) : [], look = scene === 'in' ? save.room : save.house, parts = scene === 'in' ? ROOM : HOUSE, same = new Set(Object.values(look)).size === 1
  if (!parts[part]) part = 'every'
  const now = tab === 'home' ? part !== 'every' ? look[part] : same ? look[Object.keys(look)[0]] : '' : picked ? picked.c || 'oak' : series
  $('colors').replaceChildren(...Object.entries(SERIES).map(([id, v]) => { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = swatch(v); b.append(i, v.name); b.setAttribute('aria-pressed', id === now); b.addEventListener('click', () => dye(id)); return b }))
  $('one').setAttribute('aria-pressed', tab === 'one'); $('kit').setAttribute('aria-pressed', tab === 'kit'); $('home').setAttribute('aria-pressed', tab === 'home'); $('home').textContent = scene === 'in' ? '房間' : '房子'
  $('huename').textContent = tab === 'home' ? `${part === 'every' ? areaName() : parts[part]}的顏色` : picked ? `${group ? group.name : ITEMS[picked.k].name}的顏色` : tab === 'tree' ? '新裝飾的顏色' : '新家具的顏色'
  $('reset').hidden = tab === 'home' || tab === 'tree'; $('all').hidden = tab === 'home' || tab === 'tree'; $('tree').hidden = scene === 'in'; $('tree').setAttribute('aria-pressed', tab === 'tree'); $('allname').textContent = `整區換成${SERIES[series].name}`; $('alldot').style.background = SERIES[series].show[1]
  $('shop').replaceChildren(...(tab === 'home'
    ? [['every', scene === 'in' ? '整個房間' : '整棟房子'], ...Object.entries(parts)].map(([id, name]) => { const b = card(name, id === 'every' ? '一次換好' : SERIES[look[id]].name, false, '', q => thumb(q, id), () => { part = id; sound.fx('click'); shop(); $('pick').textContent = `要換${name}，點一個色塊。` }); b.setAttribute('aria-pressed', part === id); return b })
    : tab === 'tree'
    ? [...Object.entries(TREES).map(([id, v]) => { const b = card(v.name, '免費', false, '', q => { q.scale(.5, .5); q.translate(26, -106); bigTree(q, id) }, () => { save.tree = id; paintHouse(); store(); sound.fx('put'); shop(); $('pick').textContent = `換成${v.name}了。${v.note}。` }); b.setAttribute('aria-pressed', save.tree === id); return b }),
      ...Object.entries(ITEMS).filter(([, d]) => d.where === 'tree').map(([id, d]) => card(d.name, d.cost, save.stars < d.cost, '', q => { const z = d.w > 40 || d.h > 34 ? 1 : 2; q.setTransform(z, 0, 0, z, 0, 0); dyed(series, () => d.draw(q, Math.round(42 / z), Math.round((34 + d.h * z / 2) / z), true, 1, 1)) }, () => buy(id)))]
    : tab === 'kit'
    ? SETS.filter(t => t.s === scene).map(t => card(t.name, setCost(t), save.stars < setCost(t), t.items.some(([k]) => want.includes(k)) && '客人喜歡', q => { q.translate(42, 52); q.scale(.62, .62); [...t.items].sort((a, b) => !!ITEMS[b[0]].flat - !!ITEMS[a[0]].flat || a[2] - b[2]).forEach(([k, x, y]) => dyed(series, () => ITEMS[k].draw(q, x, y, true, 1, 1))) }, () => buySet(t)))
    : Object.entries(ITEMS).filter(([id, d]) => !d.keep && fits(d, scene) && (!d.gift || owned(id))).map(([id, d]) => card(d.name, d.gift ? '朋友送的' : d.cost, save.stars < d.cost, want.includes(id) && '客人喜歡', q => { const z = d.w > 40 || d.h > 34 ? 1 : 2; q.setTransform(z, 0, 0, z, 0, 0); dyed(series, () => d.draw(q, Math.round(42 / z), Math.round((34 + d.h * z / 2) / z), true, 1, 1)) }, () => buy(id)))))
  $('shop').scrollLeft = at
}
// 房子各部分的小圖：直接從畫好的背景剪下來
const CROP = { every: [258, 118, 164, 132], roof: [300, 120, 84, 68], brick: [262, 180, 84, 68], door: [300, 190, 63, 51], fence: [196, 200, 63, 51], wall: [270, 122, 84, 68], drape: [128, 132, 76, 62], floor: [200, 232, 84, 68] }
function thumb(q, id) { const v = id === 'every' && scene === 'in' ? [80, 116, 168, 136] : CROP[id]; q.imageSmoothingEnabled = false; q.drawImage(bg[scene], ...v, 0, 0, 84, 68) }
// 選了家具就幫它換色，沒選就決定接下來要買的顏色。換色不用錢
function dye(id) {
  series = id
  if (tab === 'home') {
    const look = scene === 'in' ? save.room : save.house, parts = scene === 'in' ? ROOM : HOUSE
    for (const p in parts) if (part === 'every' || part === p) look[p] = id
    scene === 'in' ? paintRoom() : paintHouse(); store(); sound.fx('put'); shop(); $('pick').textContent = `${part === 'every' ? scene === 'in' ? '整個房間' : '整棟房子' : parts[part]}換成${SERIES[id].name}了${scene === 'out' ? `：${(part === 'every' ? ['roof', 'brick', 'door'] : [part]).map(p => STYLE[p][id].note).join('、')}` : ''}。`; return
  }
  if (picked) { chosen().forEach(i => i.c = id); store() } sound.fx('click'); shop() }
function dyeAll() { save.items.forEach(i => { if (i.s === scene) i.c = series }); store(); shop(); sound.fx('put'); $('pick').textContent = `${scene === 'in' ? '屋裡' : '院子'}的家具都換成${SERIES[series].name}色系了。` }
const short = n => { sound.fx('no'); $('pick').textContent = `還差 ${n} 顆星星。撿星星、接流星、認識朋友都拿得到。` }
function buySet(t) {
  const cost = setCost(t); if (save.stars < cost) return short(cost - save.stars)
  const half = Math.max(...t.items.map(([k, x]) => Math.abs(x) + ITEMS[k].w / 2)), [x0, , x1] = area(scene), x = clamp(cam.x + vw / 2, x0 + half, x1 - half), y = scene === 'out' ? 300 : 288
  save.stars -= cost; const top = t.items.map(([k]) => k).sort((a, b) => ITEMS[b].cost - ITEMS[a].cost).slice(0, 2)
  const set = t.items.map(([k, a, b]) => { const i = { k, s: scene, x: x + a, y: y + b, c: series }, n = top.indexOf(k); if (n >= 0) { top.splice(n, 1); i.p = ITEMS[k].cost - 1 } bound(i); save.items.push(i); return i })
  set.name = t.name
  sound.fx('gift'); burst(x, y - 14, GLOW, 18); store(); hud(); select(set[0], set); $('pick').textContent = `拖曳任何一件，${t.name}會整組一起動。喜歡這個位置就按「放好了」。`
}
function select(i, set = null) {
  group = set
  if (i && (tab === 'home' || tab === 'tree' && ITEMS[i.k].where !== 'tree')) tab = 'one'
  picked = i; if (editing) shop(); const d = i && ITEMS[i.k]
  $('pick').textContent = i ? '拖曳可以移動，也能換色和收起來。' : '點畫面上的家具來調整，或從下面挑新的。'
  if (!i) return
  const n = chosen().reduce((n, o) => n + paid(o), 0), all = group ? '整組收起來' : '收起來'
  $('settle').hidden = !group; $('away').hidden = !!d.keep; $('away').className = group ? 'plain' : ''; $('away').textContent = n ? `${all} +${n}★` : all; $('away').setAttribute('aria-label', n ? `${all}，退還 ${n} 顆星` : all)
  $('quick').replaceChildren(...Object.entries(SERIES).map(([id, v]) => { const b = document.createElement('button'); b.style.background = swatch(v); b.title = v.name; b.setAttribute('aria-label', `換成${v.name}`); b.setAttribute('aria-pressed', id === (i.c || 'oak')); b.addEventListener('click', () => { dye(id); for (const o of $('quick').children) o.setAttribute('aria-pressed', o === b) }); return b }))
}
// 家具旁邊的小工具列：平常在上方，上面沒位子就換到下方或旁邊
function toolbar() {
  const el = $('tool'); el.hidden = !editing || !picked || !!drag?.on; if (el.hidden) return
  const [x0, y0, x1, y1] = frame(), z = k / dpr, w = el.offsetWidth, h = el.offsetHeight, x = ((x0 + x1) / 2 - cam.x) * z, top = (y0 - cam.y) * z - 12, low = (y1 - cam.y) * z + 14, floor = $('tray').offsetTop - 8, side = (x1 - x0) / 2 * z + 14
  let a = x - w / 2, b = top - h
  if (b < 64) { b = low; if (b + h > floor) { b = clamp((top + low - h) / 2, 64, floor - h); a = x + side + w < innerWidth - 8 ? x + side : x - side - w } }
  el.style.transform = `translate(${Math.round(clamp(a, 8, innerWidth - w - 8))}px,${Math.round(Math.min(b, floor - h))}px)`
}
function buy(id) {
  const d = ITEMS[id], cost = d.cost || 0
  if (d.gift && !owned(id)) return
  if (save.stars < cost) return short(cost - save.stars)
  save.stars -= cost; const i = { k: id, s: scene, c: series, x: cam.x + vw / 2, y: d.where === 'tree' ? 150 + Math.random() * 30 : d.where === 'wall' ? 170 : (aim || cam).y + (innerHeight - $('tray').offsetHeight) * dpr / k * .75 }; bound(i)
  while (d.where !== 'tree' && save.items.some(o => o.s === scene && Math.abs(o.x - i.x) < 8 && Math.abs(o.y - i.y) < 6) && i.x < 400) i.x += 14
  if (d.where === 'tree') i.x = 26 + Math.random() * 64
  bound(i); save.items.push(i); if (d.where === 'wall') aim = { x: cam.x, y: Math.min(cam.y, 112) }; sound.fx('put'); burst(i.x, i.y - d.h / 2, GLOW); store(); hud(); select(i)
}
// 佈置時，沒被下方面板蓋住的高度
// 佈置時的運鏡：家具往下看地面，房子往上看屋頂
const pan = () => { if (tab === 'tree') { aim = { x: 0, y: clamp(178 - seen() * .52, 0, H - seen()) }; if (calm) [cam.x, cam.y] = [aim.x, aim.y]; return } const up = tab === 'home', y = scene === 'out' ? up ? 176 : 278 : up ? 205 : 250; aim = { x: clamp(up && scene === 'out' ? 340 - vw / 2 : me.x - vw / 2, 0, W - vw), y: clamp(y - seen() * (up ? .56 : .5), 0, H - seen()) }; if (calm) [cam.x, cam.y] = [aim.x, aim.y] }
const seen = () => Math.min(vh, (innerHeight - $('tray').offsetHeight) * dpr / k)
function edit(on) {
  if (iris || me.sleep) return
  endRain(); if (on) guests.forEach(f => { leaveSeat(f); f.to = null }); closeAll(); $('jump').hidden = on || !touch
  editing = on; dirty = true; quest(); me.goal = null; standUp(); $('tray').hidden = !on; $('edit').hidden = on; $('say').hidden = on; drag = null; for (const q in held) held[q] = false; dropStick()
  $('stage').classList.toggle('editing', on); $('rest').classList.remove('open')
  calmDown($('reset'))
  if (on) { forget(); if (tab === 'home' || tab === 'tree') tab = 'one'; shop(); select(null); pan() } else { select(null); store(); cv.focus({ preventScroll: true }); if (!save.seen) { save.seen = true; store() } say('佈置好了。隨時可以再改。') }
}
$('edit').addEventListener('click', () => edit(true)); $('done').addEventListener('click', () => edit(false))
$('flip').addEventListener('click', () => { const [x0, , x1] = frame(); chosen().forEach(i => { i.f = !i.f; if (group) { i.x = x0 + x1 - i.x } }); shift(0, 0); sound.fx('click'); store() })
function putAway() {
  if (!picked || ITEMS[picked.k].keep) return
  const gone = chosen(), n = gone.reduce((n, i) => n + paid(i), 0), name = group ? group.name : ITEMS[picked.k].name; save.items = save.items.filter(i => !gone.includes(i)); save.stars += n; sound.fx('click'); store(); hud(); select(null); $('pick').textContent = `${name}收起來了${n ? `，${n} 顆星退給你` : ''}。`
}
$('away').addEventListener('click', putAway)
$('settle').addEventListener('click', () => { const n = group.name; sound.fx('put'); select(null); $('pick').textContent = `${n}放好了，之後每一件都能單獨移動。` })
// 按兩次才會真的重來。家具和朋友分開，互不影響
const sure = (b, text, run) => b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.dataset.was = b.textContent; b.textContent = text; setTimeout(() => calmDown(b), 5000); return } calmDown(b); run() })
const calmDown = b => { if (b.dataset.sure) { b.dataset.sure = ''; b.textContent = b.dataset.was } }
sure($('reset'), '確定？再按一次', () => {
  const worth = l => l.reduce((n, i) => n + paid(i), 0), fresh = starter()
  save.stars += Math.max(0, worth(save.items) - worth(fresh)); save.items = fresh; store(); hud(); select(null); $('pick').textContent = '家具回到一開始的樣子，星星也退還了。朋友和房子都沒動。後悔的話點「上一步」。'
})
sure($('refriend'), '確定？再按一次', () => { save.friends = []; save.talk = {}; save.items = save.items.filter(i => !ITEMS[i.k].gift); resetNight(); store(); if (editing) { forget(); select(null) } hud(); $('book').hidden = true; book() })
$('one').addEventListener('click', () => { tab = 'one'; $('shop').scrollLeft = 0; select(null); pan() }); $('kit').addEventListener('click', () => { tab = 'kit'; $('shop').scrollLeft = 0; select(null); pan() })
$('tree').addEventListener('click', () => { tab = 'tree'; $('shop').scrollLeft = 0; select(null); pan(); $('pick').textContent = '換樹種不用星星，裝飾掛上去後可以拖曳。' })
$('more').addEventListener('click', () => $('rest').classList.toggle('open')); $('revert').addEventListener('click', () => $('rest').classList.remove('open'))
// 手機上提示只浮出來幾秒，不佔選單的位子
new MutationObserver(() => { const el = $('pick'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '' }).observe($('pick'), { childList: true })
$('all').addEventListener('click', dyeAll); $('home').addEventListener('click', () => { tab = 'home'; part = 'every'; $('shop').scrollLeft = 0; select(null); pan(); $('pick').textContent = '換顏色不用星星。選要換的地方，再點色塊。' })
// 橫向選單：點箭頭、按住拖曳、滾輪都能滑
for (const el of [$('shop'), $('colors')]) {
  const [prev, next] = [el.previousElementSibling, el.nextElementSibling], by = d => el.scrollBy({ left: d * el.clientWidth * .75, behavior: calm ? 'auto' : 'smooth' })
  const ends = () => { const over = el.scrollWidth > el.clientWidth + 4; prev.hidden = next.hidden = !over; prev.disabled = el.scrollLeft < 4; next.disabled = el.scrollLeft > el.scrollWidth - el.clientWidth - 4 }
  prev.addEventListener('click', () => by(-1)); next.addEventListener('click', () => by(1)); el.addEventListener('scroll', ends); new ResizeObserver(ends).observe(el); new MutationObserver(ends).observe(el, { childList: true })
  let from = null, moved = false
  el.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse' && !e.button) from = { x: e.clientX, left: el.scrollLeft } })
  addEventListener('pointermove', e => { if (!from) return; const d = e.clientX - from.x; if (Math.abs(d) > 6) { moved = true; el.classList.add('drag') } if (moved) el.scrollLeft = from.left - d })
  addEventListener('pointerup', () => { from = null; el.classList.remove('drag') })
  el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false } }, true)
  el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); el.scrollLeft += e.deltaY } }, { passive: false })
}
// 瀏覽器規定要先點一下或按一下鍵盤，才能放出聲音
for (const t of ['pointerdown', 'click', 'keydown']) document.addEventListener(t, () => sound.start(), true)
$('music').addEventListener('click', () => sound.music()); $('fx').addEventListener('click', () => sound.toggle())

// ── 滑鼠、觸控、鍵盤 ──
const world = e => ({ x: e.clientX * dpr / k + cam.x, y: e.clientY * dpr / k + cam.y })
const hit = (list, p, pad = 3) => list.filter(o => Math.abs(p.x - o.x) <= o.w / 2 + pad && p.y <= o.y + pad && p.y >= o.y - o.h - pad).sort((a, b) => b.y - a.y)[0]
let pressed = false, dash = false, tapped = -1e9    // 連點兩下就用跑的
cv.addEventListener('pointerdown', e => {
  if (e.button) return
  sound.start(); const p = world(e); try { cv.setPointerCapture(e.pointerId) } catch {}
  if (editing) {
    aim = null
    const all = save.items.filter(i => i.s === scene).map(i => ({ i, x: i.x, y: ITEMS[i.k].flat ? i.y : i.y, w: ITEMS[i.k].w, h: ITEMS[i.k].h })), o = hit(all.filter(a => !ITEMS[a.i.k].flat), p) || hit(all, p)
    // 組合還沒放好時，點空地只是移動鏡頭，不會散開；點到組合外的家具才算放好
    const mine = group && hit(all.filter(a => group.includes(a.i)), p)
    if (!mine && (o || !group)) select(o ? o.i : null)
    drag = mine || o ? { on: true, x: p.x, y: p.y, from: chosen().map(i => [i, i.x, i.y]) } : { px: e.clientX, py: e.clientY }; return
  }
  if (e.pointerType === 'mouse') return tap(p)
  // 手指：點一下走過去，按住就以那一點為中心變成搖桿。放開時才知道是哪一種
  if (stick.id !== null) return
  Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, p }); stick.wait = setTimeout(showStick, 220)
})
const stick = { id: null, on: false, run: false, dx: 0, dy: 0 }, REACH = 50
function showStick() {
  if (stick.id === null || stick.on || editing) return
  clearTimeout(stick.wait); stick.on = true; me.goal = null; const el = $('stick'); el.hidden = false; el.style.transform = `translate(${stick.x}px,${stick.y}px)`; tilt(0, 0)
}
function tilt(x, y) {
  const far = Math.hypot(x, y), z = Math.min(1, REACH / (far || 1)); stick.run = far > REACH * .9
  ;[stick.dx, stick.dy] = far < 9 ? [0, 0] : [x / far, y / far]
  $('knob').style.transform = `translate(${x * z}px,${y * z}px)`; $('stick').classList.toggle('run', stick.run)
}
function dropStick() { clearTimeout(stick.wait); stick.id = null; stick.on = stick.run = false; stick.dx = stick.dy = 0; $('stick').hidden = true }
function tap(p) {
  if (iris || me.sleep || locked()) return
  if (meteor && scene === 'out' && Math.hypot(p.x - meteor.x - 8, p.y - meteor.y) < 26) { const x = clamp(me.x + (Math.random() - .5) * 120, 40, 440); burst(meteor.x, meteor.y, GLOW, 16); meteor = null; dropStar(x); falling[falling.length - 1].wish = true; sound.fx('star'); say('對流星許了願，有一顆星星掉到院子裡。'); return }
  const o = hit(things(), p), twice = performance.now() - tapped < 350; tapped = performance.now(); standUp()
  if (o) { const [x0, y0, x1, y1] = area(scene); me.goal = { x: clamp(o.x, x0, x1), y: clamp(o.y + o.gy, y0, y1), run: o.run, fast: twice } } else { pressed = true; dash = twice; walkTo(p) }
}
const walkTo = p => { const [x0, y0, x1, y1] = area(scene); me.goal = { x: clamp(p.x, x0, x1), y: clamp(p.y, y0, y1), fast: dash } }
cv.addEventListener('pointermove', e => {
  if (editing && drag) {
    if (drag.on) { const p = world(e); drag.from.forEach(([i, x, y]) => { i.x = x; i.y = y }); shift(p.x - drag.x, p.y - drag.y) }
    else { cam.x = clamp(cam.x - (e.clientX - drag.px) * dpr / k, 0, W - vw); cam.y = clamp(cam.y - (e.clientY - drag.py) * dpr / k, 0, H - seen()); drag.px = e.clientX; drag.py = e.clientY }
  } else if (e.pointerId === stick.id) {
    const x = e.clientX - stick.x, y = e.clientY - stick.y; if (!stick.on && Math.hypot(x, y) > 12) showStick(); if (stick.on) tilt(x, y)
  } else if (pressed && !iris && e.pointerType === 'mouse') walkTo(world(e))
})
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => {
  if (e.pointerId === stick.id) { const quick = !stick.on && t === 'pointerup', p = stick.p; dropStick(); if (quick) tap(p) }
  if (drag?.on) { sound.fx('put'); store() } drag = null; pressed = false
})
cv.addEventListener('contextmenu', e => { if (stick.id !== null || touch) e.preventDefault() })
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
addEventListener('keydown', e => {
  if (editing && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') { e.preventDefault(); undo(); return }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const onButton = e.target.closest?.('button')
  if (editing) { if (e.key === 'Escape') edit(false); else if (e.key === 'Delete' || e.key === 'Backspace') putAway(); else if (picked && ARROWS[e.code]) { e.preventDefault(); shift(ARROWS[e.code][0] * 3, ARROWS[e.code][1] * 3); if (performance.now() - nudged < 700) latest = snap(); nudged = performance.now(); store(); undos() } return }
  if ((ARROWS[e.code] || e.code === 'Space' && !onButton) && $('panel').hidden) e.preventDefault()
  if (e.key === 'Escape') { closeAll(); if (rain?.phase === 'play') finishRain(true); else if (rain) closePanel() }
  if (!$('panel').hidden) { if (e.code === 'KeyE' && !e.repeat) $('yes').click(); return }
  sound.start(); held[e.code] = true
  if (e.repeat) return
  if (e.code === 'KeyE' && focus) focus.run()
  if (e.code === 'Space' && !onButton && !me.up && !me.on && !iris) hop()
})
$('jump').hidden = !touch; $('jump').addEventListener('pointerdown', e => { e.preventDefault(); sound.start(); if (!me.on && !iris && !me.sleep) hop() })
$('friends').addEventListener('click', book); $('quest').addEventListener('click', () => { $('book').hidden = true; book() }); $('no').addEventListener('click', closePanel); $('shut').addEventListener('click', () => { $('book').hidden = true })
addEventListener('keyup', e => { held[e.code] = false })
addEventListener('blur', () => { for (const q in held) held[q] = false; pressed = false; dropStick() })

// ── 視窗大小：一格像素永遠是整數倍，畫面才會銳利 ──
let dpr = 1
function fit() {
  dpr = window.devicePixelRatio || 1; const w = Math.ceil(innerWidth * dpr), h = Math.ceil(innerHeight * dpr)
  k = Math.max(1, Math.ceil(w / W), Math.ceil(h / H)); vw = Math.min(W, w / k); vh = Math.min(H, h / k)
  q = slow ? 1 : k > 5 && k % 2 === 0 ? k / 2 : k      // 真正畫的倍率；螢幕很細或電腦比較慢時，畫小一點再放大
  cv.width = Math.ceil(vw) * q; cv.height = Math.ceil(vh) * q; cv.style.width = Math.ceil(vw) * k / dpr + 'px'; cv.style.height = Math.ceil(vh) * k / dpr + 'px'
  if (editing) { cam.x = clamp(cam.x, 0, W - vw); cam.y = clamp(cam.y, 0, H - seen()) } else snapCam()
}
resetNight()
addEventListener('resize', fit); fit(); hud(); shop()
say(!save.tried.read && !save.tried.code ? `歡迎回家。門口的小書箱可以看書，屋裡的電腦可以寫程式。${touch ? '點一下走過去，按住畫面有搖桿。' : '點地上或用方向鍵走路，靠近按 E。'}` : touch ? '歡迎回家。點一下走過去，按住畫面會出現搖桿，推到底用跑的。' : '歡迎回家。用滑鼠點或方向鍵走路，按住 Shift 會跑，靠近東西按 E。', true)
let last = performance.now(), late = 0, count = 0
function loop(t) {
  const gap = t - last, dt = clamp(gap / 1000, 0, .05); last = t
  // 連續兩秒都跑不順，就自動換成省力的畫法
  if (!slow && gap < 250) { late += gap; if (++count === 100) { if (late / count > 24) { slow = true; fit() } late = count = 0 } }
  update(dt); draw(); pictures(); bubbles(); tip(); toolbar(); sound.tick(scene === 'in'); requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
}
