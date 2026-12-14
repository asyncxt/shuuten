'use strict'

const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const http = require('http')

const BASE = 'http://127.0.0.1:8080'

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (response) => {
      let body = ''
      response.on('data', (chunk) => { body += chunk })
      response.on('end', () => {
        try { resolve(JSON.parse(body)) } catch (error) { reject(error) }
      })
    }).on('error', reject)
  })
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url)
    this.nextId = 1
    this.pending = new Map()
    this.waiters = new Map()
    this.errors = []
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (message.id) {
        const pending = this.pending.get(message.id)
        if (!pending) return
        this.pending.delete(message.id)
        if (message.error) pending.reject(new Error(JSON.stringify(message.error)))
        else pending.resolve(message.result)
      } else {
        if (message.method === 'Runtime.exceptionThrown') this.errors.push(message.params.exceptionDetails)
        const list = this.waiters.get(message.method)
        if (list && list.length) {
          const waiter = list.shift()
          clearTimeout(waiter.timer)
          waiter.resolve(message.params)
        }
      }
    })
  }

  async open() {
    await new Promise((resolve, reject) => {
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

  waitFor(method, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for ' + method)), timeout || 10000)
      const list = this.waiters.get(method) || []
      list.push({ resolve, timer })
      this.waiters.set(method, list)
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
      if (!element) throw new Error('Missing element: ${selector}')
      document.documentElement.style.scrollBehavior = 'auto'
      element.scrollIntoView({ block: 'center', inline: 'center' })
      const rect = element.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    })()`)
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y })
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 })
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 })
  }

  async key(key, code, virtualKey) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: virtualKey })
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: virtualKey })
  }

  async screenshot(filePath) {
    const metrics = await this.send('Page.getLayoutMetrics')
    const width = Math.ceil(metrics.cssLayoutViewport.clientWidth)
    const height = Math.min(6000, Math.ceil(metrics.cssContentSize.height))
    const result = await this.send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 }
    })
    fs.writeFileSync(filePath, Buffer.from(result.data, 'base64'))
  }

  close() {
    this.ws.close()
  }
}

;(async () => {
  const targets = await getJson('http://127.0.0.1:9222/json/list')
  const target = targets.find((item) => item.type === 'page' && item.url === 'about:blank') || targets.find((item) => item.type === 'page')
  assert(target, 'No Edge page target')
  const cdp = new CDP(target.webSocketDebuggerUrl)
  await cdp.open()
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })

  let loaded = cdp.waitFor('Page.loadEventFired')
  await cdp.send('Page.navigate', { url: 'about:blank' })
  await loaded
  await cdp.send('Storage.clearDataForOrigin', { origin: BASE, storageTypes: 'local_storage' })
  loaded = cdp.waitFor('Page.loadEventFired')
  await cdp.send('Page.navigate', { url: BASE + '/ReAmplus/EmberRoute/' })
  await loaded
  assert.strictEqual(await cdp.evaluate('document.title'), '余烬旅人 · ReAmplus')
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll("[data-act=select-kit]").length'), 3)
  await cdp.screenshot(path.join(os.tmpdir(), 'ember-route-start.png'))
  console.log('ok - desktop start page')

  await cdp.click('[data-act="start"]')
  assert.strictEqual(await cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).screen'), 'route')
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll("[data-act=enter-node]").length'), 1)
  console.log('ok - real pointer starts a run')

  await cdp.click('[data-act="enter-node"]')
  assert.strictEqual(await cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).screen'), 'battle')
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll("button[data-act=play]").length'), 5)
  console.log('ok - route enters a five-card battle')

  await cdp.click('button[data-act="play"]:not([disabled])')
  assert.strictEqual(await cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).stats.cardsPlayed'), 1)
  console.log('ok - real pointer plays a card')

  await cdp.key('e', 'KeyE', 69)
  const beforeReload = await cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).battle.turn')
  assert.strictEqual(beforeReload, 2)
  console.log('ok - E ends the turn')

  loaded = cdp.waitFor('Page.loadEventFired')
  await cdp.send('Page.reload', { ignoreCache: true })
  await loaded
  assert.strictEqual(await cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).battle.turn'), 2)
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll("button[data-act=play]").length > 0'), true)
  console.log('ok - reload restores mid-combat state')
  await cdp.screenshot(path.join(os.tmpdir(), 'ember-route-battle-desktop.png'))

  await cdp.click('[data-act="help"]')
  assert.strictEqual(await cdp.evaluate('document.getElementById("modal").hidden'), false)
  await cdp.key('Escape', 'Escape', 27)
  assert.strictEqual(await cdp.evaluate('document.getElementById("modal").hidden'), true)
  await cdp.click('[data-act="deck"]')
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll("#modal .game-card").length'), 10)
  await cdp.click('#modal .close-button')
  console.log('ok - help, Escape, deck and close button')

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  const mobile = await cdp.evaluate(`(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    handColumns: getComputedStyle(document.querySelector('.hand')).gridTemplateColumns.split(' ').length,
    visibleCards: document.querySelectorAll('button[data-act=play]').length
  }))()`)
  assert.strictEqual(mobile.width, 390)
  assert(mobile.scrollWidth <= 390, 'mobile horizontal overflow: ' + mobile.scrollWidth)
  assert.strictEqual(mobile.handColumns, 2)
  await cdp.screenshot(path.join(os.tmpdir(), 'ember-route-battle-mobile.png'))
  console.log('ok - 390px mobile layout has no horizontal overflow')

  loaded = cdp.waitFor('Page.loadEventFired')
  await cdp.send('Page.navigate', { url: BASE + '/ReAmplus/' })
  await loaded
  const entry = await cdp.evaluate(`(() => {
    const link = Array.from(document.querySelectorAll('a')).find((item) => item.textContent.trim() === 'EmberRoute/')
    return link ? link.href : null
  })()`)
  assert(entry && entry.endsWith('/ReAmplus/EmberRoute/'))
  console.log('ok - ReAmplus collection lists the new game')

  loaded = cdp.waitFor('Page.loadEventFired')
  await cdp.send('Page.navigate', { url: 'file:///D:/workspace1/shuuten/ReAmplus/EmberRoute/index.html' })
  await loaded
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll("[data-act=select-kit]").length'), 3)
  assert.strictEqual(await cdp.evaluate('typeof EmberLogic.playCard'), 'function')
  console.log('ok - file:// offline entry works')

  assert.deepStrictEqual(cdp.errors, [])
  console.log('ok - no uncaught browser exceptions')
  console.log('screenshots: ' + path.join(os.tmpdir(), 'ember-route-start.png') + ', ' + path.join(os.tmpdir(), 'ember-route-battle-desktop.png') + ', ' + path.join(os.tmpdir(), 'ember-route-battle-mobile.png'))
  cdp.close()
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
