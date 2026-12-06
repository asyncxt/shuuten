/* Zalgo 文字生成：在每个字后面堆组合符号。
   组合符号分三组，分别往字的上方、中间、下方长。
   生成的字符串仍然是普通文本，复制到别处就带符号一起走。 */
;(function (root) {
  'use strict'

  // 从码位区间生成符号表，省得把几百个字符一个个手敲。
  function ranges() {
    const out = []
    for (let i = 0; i < arguments.length; i++) {
      const pair = arguments[i]
      for (let c = pair[0]; c <= pair[1]; c++) out.push(String.fromCodePoint(c))
    }
    return out
  }

  // 上方：拉丁附加符号、组合符号补充区、组合用符号区
  const UP = ranges(
    [0x0300, 0x0315], [0x031a, 0x031a], [0x033d, 0x0344], [0x0346, 0x0346],
    [0x034a, 0x034e], [0x0350, 0x036f], [0x1ab0, 0x1abe], [0x1dc0, 0x1dff],
    [0x20d0, 0x20f0]
  )

  // 中间：叠在字身上、横向贯穿的一类
  const MID = ranges(
    [0x0315, 0x0315], [0x031b, 0x031b], [0x0321, 0x0322], [0x0327, 0x0328],
    [0x0334, 0x0338], [0x0340, 0x0341], [0x034f, 0x034f], [0x035c, 0x0362],
    [0x0489, 0x0489]
  )

  // 下方：希伯来、阿拉伯文的附加符号大多往字下面走
  const DOWN = ranges(
    [0x0316, 0x0333], [0x0339, 0x033c], [0x0347, 0x0349], [0x034d, 0x034e],
    [0x0353, 0x0356], [0x0359, 0x035a], [0x0591, 0x05bd], [0x05bf, 0x05bf],
    [0x05c7, 0x05c7], [0x064b, 0x0652], [0x0670, 0x0670], [0x06d6, 0x06dc],
    [0x06df, 0x06e4], [0x06e7, 0x06e8], [0x06ea, 0x06ed]
  )

  function pick(list) {
    return list[(Math.random() * list.length) | 0]
  }

  // 强度 0–12 换算成每个字长几个符号。加点随机，免得整段看起来像刷子刷出来的。
  function amount(level) {
    if (!level || level <= 0) return 0
    return Math.max(1, Math.round(level * (0.6 + Math.random() * 0.8)))
  }

  /* generate(text, { up, mid, down, budget })
     up / mid / down  0–12，越大越长
     budget           输出里组合符号的总量上限，防止超长文本把页面卡住
     超出预算的字仍然原样输出，只是不再长符号 */
  function generate(text, opts) {
    opts = opts || {}
    const up = Math.max(0, Math.min(12, opts.up == null ? 4 : opts.up))
    const mid = Math.max(0, Math.min(12, opts.mid == null ? 1 : opts.mid))
    const down = Math.max(0, Math.min(12, opts.down == null ? 4 : opts.down))
    const budget = opts.budget == null ? 24000 : opts.budget

    let out = ''
    let used = 0

    for (const ch of String(text)) {
      out += ch
      if (/\s/.test(ch)) continue // 空白不长符号
      if (used >= budget) continue

      let nUp = amount(up)
      let nMid = amount(mid)
      let nDown = amount(down)
      const room = budget - used
      if (nUp + nMid + nDown > room) {
        const scale = room / (nUp + nMid + nDown)
        nUp = Math.floor(nUp * scale)
        nMid = Math.floor(nMid * scale)
        nDown = Math.floor(nDown * scale)
      }
      for (let i = 0; i < nUp; i++) out += pick(UP)
      for (let i = 0; i < nMid; i++) out += pick(MID)
      for (let i = 0; i < nDown; i++) out += pick(DOWN)
      used += nUp + nMid + nDown
    }

    return out
  }

  root.ZalgoText = { generate }
})(typeof window !== 'undefined' ? window : globalThis)
