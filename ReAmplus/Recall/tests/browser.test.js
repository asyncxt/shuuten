'use strict'

const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')

const BASE = 'http://127.0.0.1:8000/ReAmplus/Recall/'
const CDP_URL = 'http://127.0.0.1:9222/json/list'
const SCREENSHOTS = path.join(os.tmpdir(), 'recall-browser-tests')
let checks = 0

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url)
    this.nextId = 1
    this.pending = new Map()
    this.errors = []
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (!message.id) {
        if (message.method === 'Runtime.exceptionThrown') this.errors.push(message.params.exceptionDetails)
        return
      }
      const pending = this.pending.get(message.id)
      if (!pending) return
      this.pending.delete(message.id)
      if (message.error) pending.reject(new Error(JSON.stringify(message.error)))
      else pending.resolve(message.result)
    })
  }

  open() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
  }

  send(method, params) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params: params || {} }))
    })
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails))
    return result.result.value
  }

  async click(selector) {
    const point = await this.evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)})
      if (!element) throw new Error('Missing element: ' + ${JSON.stringify(selector)})
      element.scrollIntoView({ block: 'center', inline: 'center' })
      const rect = element.getBoundingClientRect()
      if (!rect.width || !rect.height) throw new Error('Hidden element: ' + ${JSON.stringify(selector)})
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    })()`)
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y })
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 })
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 })
  }

  async fill(selector, value) {
    await this.evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)})
      if (!element) throw new Error('Missing input: ' + ${JSON.stringify(selector)})
      element.focus()
      element.value = ${JSON.stringify(value)}
      element.dispatchEvent(new Event('input', { bubbles: true }))
      element.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
  }

  async key(key, code, virtualKey) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: virtualKey })
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: virtualKey })
  }

  async screenshot(name) {
    fs.mkdirSync(SCREENSHOTS, { recursive: true })
    const metrics = await this.send('Page.getLayoutMetrics')
    const result = await this.send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: Math.ceil(metrics.cssLayoutViewport.clientWidth), height: Math.min(5000, Math.ceil(metrics.cssContentSize.height)), scale: 1 }
    })
    const filePath = path.join(SCREENSHOTS, name + '.png')
    fs.writeFileSync(filePath, Buffer.from(result.data, 'base64'))
    return filePath
  }

  close() {
    this.ws.close()
  }
}

async function until(check, message) {
  const deadline = Date.now() + 8000
  while (Date.now() < deadline) {
    const value = await check()
    if (value) return value
    await new Promise((resolve) => setTimeout(resolve, 40))
  }
  throw new Error(message || 'Timed out waiting for browser state')
}

async function test(name, run) {
  await run()
  checks += 1
  console.log('ok ' + checks + ' - ' + name)
}

;(async () => {
  const targets = await (await fetch(CDP_URL)).json()
  const target = targets.find((item) => item.type === 'page' && item.url.includes('/ReAmplus/Recall/')) || targets.find((item) => item.type === 'page' && item.url === 'about:blank')
  assert(target, 'No Edge page target; start Edge with --remote-debugging-port=9222')
  const cdp = new CDP(target.webSocketDebuggerUrl)
  await cdp.open()
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  await cdp.send('DOM.enable')
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Page.navigate', { url: BASE })
  await until(() => cdp.evaluate('document.readyState === "complete" && !!document.querySelector(".queue-panel")'), 'Recall did not load')
  await cdp.evaluate('localStorage.removeItem("recall.workspace.v1")')
  await cdp.send('Page.reload', { ignoreCache: true })
  await until(() => cdp.evaluate('document.readyState === "complete" && !!document.querySelector(".queue-panel")'), 'Clean Recall state did not load')

  const stored = () => cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1"))')

  await test('首次加载提供两个示例牌组和十一张卡片', async () => {
    const data = await stored()
    assert.strictEqual(data.decks.length, 2)
    assert.strictEqual(data.cards.length, 11)
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".deck-card").length'), 2)
    assert.strictEqual(await cdp.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), true)
  })

  const desktopShot = await cdp.screenshot('desktop-today')
  console.log('screenshot - ' + desktopShot)

  await test('显示答案、评分和撤销会正确更新调度与记录', async () => {
    const firstFront = await cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1")).cards[0].front')
    await cdp.click('.queue-actions [data-action="start-review"]')
    assert.strictEqual(await cdp.evaluate('document.querySelector(".review-front").textContent'), firstFront)
    await cdp.key(' ', 'Space', 32)
    await until(() => cdp.evaluate('!!document.querySelector(".review-answer")'), 'Space did not reveal answer')
    await cdp.key('3', 'Digit3', 51)
    await until(() => cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1")).reviews.length === 1'), 'Rating was not saved')
    let data = await stored()
    assert.strictEqual(data.cards[0].state, 'review')
    assert.strictEqual(data.cards[0].interval, 1)
    await cdp.click('[data-action="undo-review"]')
    data = await stored()
    assert.strictEqual(data.reviews.length, 0)
    assert.strictEqual(data.cards[0].state, 'new')
    assert.strictEqual(await cdp.evaluate('!!document.querySelector(".review-answer")'), true)
    await cdp.click('[data-rating="4"]')
    await until(() => cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1")).reviews.length === 1'), 'Second rating was not saved')
    data = await stored()
    assert.strictEqual(data.cards[0].interval, 4)
    await cdp.click('[data-action="exit-session"]')
  })

  await test('卡片库搜索、状态筛选和空结果可用', async () => {
    await cdp.click('.primary-nav [data-view="library"]')
    await cdp.fill('#cardSearch', '提取练习')
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".library-row").length'), 1)
    await cdp.fill('#cardSearch', '没有这张卡片-xyz')
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".library-row").length'), 0)
    assert.strictEqual(await cdp.evaluate('document.querySelector(".empty-state").textContent.includes("没有符合条件")'), true)
    await cdp.click('[data-action="clear-filters"]')
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".library-row").length'), 11)
  })

  await test('可以新建牌组并添加真实卡片', async () => {
    await cdp.click('.section-label [data-action="new-deck"]')
    await cdp.fill('#deckName', '测试 · 计算机网络')
    await cdp.fill('#deckDescription', '整理协议与网络分层的关键概念。')
    await cdp.click('#deckForm button[type="submit"]')
    await until(() => cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1")).decks.length === 3'), 'Deck was not created')
    await cdp.click('.heading-actions [data-action="new-card"]')
    await cdp.evaluate(`(() => {
      const data = JSON.parse(localStorage.getItem('recall.workspace.v1'))
      const deck = data.decks.find(item => item.name === '测试 · 计算机网络')
      const select = document.querySelector('#cardDeck')
      select.value = deck.id
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await cdp.fill('#cardFront', 'TCP 和 UDP 的核心区别是什么？')
    await cdp.fill('#cardBack', 'TCP 提供面向连接、可靠且有序的字节流；UDP 提供无连接的数据报服务，开销更低但不保证交付。')
    await cdp.click('#cardForm button[type="submit"]')
    const data = await stored()
    assert.strictEqual(data.cards.length, 12)
    assert(data.cards.some((card) => card.front === 'TCP 和 UDP 的核心区别是什么？'))
    assert.strictEqual(await cdp.evaluate('document.querySelector(".library-list").textContent.includes("TCP 和 UDP")'), true)
  })

  await test('编辑卡片会保留调度字段并保存新内容', async () => {
    await cdp.fill('#cardSearch', 'TCP 和 UDP')
    await cdp.click('.library-row [data-action="edit-card"]')
    await cdp.fill('#cardBack', 'TCP 可靠、有序且面向连接；UDP 是无连接数据报协议，不内置可靠性保证。')
    await cdp.click('#cardForm button[type="submit"]')
    const card = (await stored()).cards.find((item) => item.front === 'TCP 和 UDP 的核心区别是什么？')
    assert(card.back.includes('不内置可靠性保证'))
    assert.strictEqual(card.state, 'new')
    assert.strictEqual(card.ease, 2.5)
  })

  await test('统计页使用真实复习记录并渲染图表', async () => {
    await cdp.click('.primary-nav [data-view="insights"]')
    assert.strictEqual(await cdp.evaluate('document.querySelector(".stats-grid").textContent.includes("累计复习")'), true)
    assert.strictEqual(await cdp.evaluate('document.querySelector(".stat-card strong").textContent'), '1')
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".activity-chart .bar").length'), 14)
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".forecast-row").length'), 7)
    assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".mastery-row").length'), 3)
  })

  await test('JSON 备份可下载，并支持合并与替换恢复', async () => {
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: SCREENSHOTS })
    await cdp.click('.backup-button')
    await cdp.click('[data-action="export-backup"]')
    const download = await until(() => {
      const files = fs.existsSync(SCREENSHOTS) ? fs.readdirSync(SCREENSHOTS) : []
      const file = files.find((name) => /^recall-backup-.*\.json$/.test(name))
      return file ? path.join(SCREENSHOTS, file) : null
    }, 'Backup was not downloaded')
    const exported = JSON.parse(fs.readFileSync(download, 'utf8'))
    assert.strictEqual(exported.app, 'Recall')
    assert.strictEqual(exported.data.cards.length, 12)
    const injectBackup = () => cdp.evaluate(`(() => {
      const input = document.querySelector('#importFile')
      const transfer = new DataTransfer()
      transfer.items.add(new File([${JSON.stringify(JSON.stringify(exported))}], 'recall-test-backup.json', { type: 'application/json' }))
      input.files = transfer.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await injectBackup()
    await until(() => cdp.evaluate('!!document.querySelector("[data-action=import-merge]")'), 'Import confirmation did not open')
    await cdp.click('[data-action="import-merge"]')
    await until(() => cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1")).cards.length === 24'), 'Merged cards were not saved')
    let data = await stored()
    assert.strictEqual(data.decks.length, 6)
    assert.strictEqual(data.reviews.length, 2)
    await cdp.click('.backup-button')
    await injectBackup()
    await until(() => cdp.evaluate('!!document.querySelector("[data-action=import-replace]")'), 'Replace confirmation did not open')
    await cdp.click('[data-action="import-replace"]')
    await until(() => cdp.evaluate('JSON.parse(localStorage.getItem("recall.workspace.v1")).cards.length === 12'), 'Replacement did not restore backup')
    data = await stored()
    assert.strictEqual(data.decks.length, 3)
    assert.strictEqual(data.reviews.length, 1)
  })

  await test('删除卡片和牌组会同步清理关联记录', async () => {
    const deckId = (await stored()).decks.find((deck) => deck.name === '测试 · 计算机网络').id
    await cdp.click('.primary-nav [data-view="library"]')
    await cdp.fill('#cardSearch', 'TCP 和 UDP')
    await cdp.click('.library-row [data-action="edit-card"]')
    await cdp.click('[data-action="delete-card"]')
    await cdp.click('[data-action="confirm-delete-card"]')
    assert.strictEqual((await stored()).cards.length, 11)
    await cdp.click('.deck-edit[data-deck-id="' + deckId + '"]')
    await cdp.click('[data-action="delete-deck"]')
    await cdp.click('[data-action="confirm-delete-deck"]')
    const data = await stored()
    assert.strictEqual(data.decks.length, 2)
    assert.strictEqual(data.cards.some((card) => card.deckId === deckId), false)
    assert.strictEqual(data.reviews.some((review) => review.deckId === deckId), false)
  })

  await test('移动视口无横向溢出且保留完整复习控制', async () => {
    await cdp.click('.primary-nav [data-view="today"]')
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    assert.strictEqual(await cdp.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), true)
    assert.strictEqual(await cdp.evaluate('getComputedStyle(document.querySelector(".mobile-header")).display'), 'flex')
    await cdp.click('.queue-actions [data-action="start-review"]')
    await cdp.click('[data-action="reveal"]')
    const columns = await cdp.evaluate('getComputedStyle(document.querySelector(".rating-grid")).gridTemplateColumns.split(" ").length')
    assert.strictEqual(columns, 2)
    assert.strictEqual(await cdp.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), true)
  })

  await new Promise((resolve) => setTimeout(resolve, 300))
  const mobileShot = await cdp.screenshot('mobile-review')
  console.log('screenshot - ' + mobileShot)

  await test('页面没有重复 ID、未命名按钮或运行时异常', async () => {
    const audit = await cdp.evaluate(`(() => {
      const ids = [...document.querySelectorAll('[id]')].map(element => element.id)
      return {
        duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index),
        unnamedButtons: [...document.querySelectorAll('button')].filter(button => !button.textContent.trim() && !button.getAttribute('aria-label')).length,
        modalClosed: document.querySelector('#modal').hidden
      }
    })()`)
    assert.deepStrictEqual(audit.duplicateIds, [])
    assert.strictEqual(audit.unnamedButtons, 0)
    assert.strictEqual(audit.modalClosed, true)
    assert.deepStrictEqual(cdp.errors, [])
  })

  await test('ReAmplus 目录页包含可访问的 Recall 入口', async () => {
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:8000/ReAmplus/' })
    await until(() => cdp.evaluate('document.readyState === "complete" && !!document.querySelector("#list .dir")'), 'ReAmplus directory did not load')
    const entry = await cdp.evaluate(`(() => {
      const link = [...document.querySelectorAll('#list a.row')].find(item => item.textContent.includes('Recall/'))
      return link ? { text: link.textContent, href: link.getAttribute('href') } : null
    })()`)
    assert(entry)
    assert.strictEqual(entry.text, 'Recall/')
    assert.strictEqual(entry.href, 'Recall/')
  })

  console.log('\n' + checks + ' browser tests passed')
  cdp.close()
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
