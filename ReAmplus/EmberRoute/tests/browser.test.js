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
    this.dialogs = []
    this.onRequestPaused = null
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
        if (message.method === 'Page.javascriptDialogOpening') {
          this.dialogs.push(message.params.message)
          this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
        }
        if (message.method === 'Fetch.requestPaused' && this.onRequestPaused) this.onRequestPaused(message.params)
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

  async fill(selector, value) {
    await this.evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)})
      if (!element) throw new Error('Missing input: ${selector}')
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

async function until(check, message) {
  const deadline = Date.now() + 8000
  while (Date.now() < deadline) {
    const value = await check()
    if (value) return value
    await new Promise((resolve) => setTimeout(resolve, 30))
  }
  throw new Error(message || 'Timed out waiting for browser state')
}

;(async () => {
  const targets = await getJson('http://127.0.0.1:9222/json/list')
  const target = targets.find((item) => item.type === 'page' && item.url.includes('/ReAmplus/EmberRoute/')) || targets.find((item) => item.type === 'page' && item.url === 'about:blank') || targets.find((item) => item.type === 'page' && !item.url.startsWith('edge:'))
  assert(target, 'No Edge page target')
  const cdp = new CDP(target.webSocketDebuggerUrl)
  await cdp.open()
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')

  const cloudRows = new Map()
  const mockErrors = []
  const requestLog = []
  const mockUser = { id: '123e4567-e89b-42d3-a456-426614174000', aud: 'authenticated', role: 'authenticated', email: 'player@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {} }
  const corsHeaders = [
    { name: 'Access-Control-Allow-Origin', value: '*' },
    { name: 'Access-Control-Allow-Methods', value: 'GET,POST,DELETE,OPTIONS' },
    { name: 'Access-Control-Allow-Headers', value: '*' },
    { name: 'Content-Type', value: 'application/json; charset=utf-8' }
  ]
  async function fulfill(request, status, data) {
    await cdp.send('Fetch.fulfillRequest', {
      requestId: request.requestId,
      responseCode: status,
      responseHeaders: corsHeaders,
      body: Buffer.from(data == null ? '' : typeof data === 'string' ? data : JSON.stringify(data)).toString('base64')
    })
  }
  cdp.onRequestPaused = async (request) => {
    try {
      const httpRequest = request.request
      const url = new URL(httpRequest.url)
      requestLog.push(httpRequest.method + ' ' + url.hostname + url.pathname)
      if (url.hostname !== 'uoundrhzlqdsgslrfnks.supabase.co') {
        await cdp.send('Fetch.continueRequest', { requestId: request.requestId })
        return
      }
      if (httpRequest.method === 'OPTIONS') return await fulfill(request, 200, '')
      if (url.pathname === '/auth/v1/token' && httpRequest.method === 'POST') {
        const body = JSON.parse(httpRequest.postData || '{}')
        if (body.email !== mockUser.email || body.password !== 'correct-password') return await fulfill(request, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' })
        return await fulfill(request, 200, { access_token: 'test-access-token', refresh_token: 'test-refresh-token', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: mockUser })
      }
      if (url.pathname === '/auth/v1/logout') return await fulfill(request, 204, '')
      if (url.pathname !== '/rest/v1/ember_route_saves') return await fulfill(request, 404, { message: 'mock route not found' })
      if (httpRequest.method === 'POST') {
        const body = JSON.parse(httpRequest.postData || '{}')
        const row = Array.isArray(body) ? body[0] : body
        cloudRows.set(row.slot, JSON.parse(JSON.stringify(row)))
        return await fulfill(request, 201, '')
      }
      if (httpRequest.method === 'DELETE') {
        const slot = Number((url.searchParams.get('slot') || '').replace('eq.', ''))
        cloudRows.delete(slot)
        return await fulfill(request, 204, '')
      }
      if (httpRequest.method === 'GET') {
        let rows = Array.from(cloudRows.values()).sort((a, b) => a.slot - b.slot)
        const slotFilter = url.searchParams.get('slot')
        if (slotFilter) rows = rows.filter((row) => row.slot === Number(slotFilter.replace('eq.', '')))
        const single = Object.entries(httpRequest.headers).some(([key, value]) => key.toLowerCase() === 'accept' && value.includes('vnd.pgrst.object'))
        if (single && !rows.length) return await fulfill(request, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' })
        return await fulfill(request, 200, single ? rows[0] : rows)
      }
      await fulfill(request, 405, { message: 'method not allowed' })
    } catch (error) {
      mockErrors.push(error.message)
      await fulfill(request, 500, { message: error.message })
    }
  }
  await cdp.send('Fetch.enable', { patterns: [{ url: '*://uoundrhzlqdsgslrfnks.supabase.co/*' }] })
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

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await cdp.click('[data-act="cloud"]')
  assert.strictEqual(await cdp.evaluate('!!document.getElementById("cloudLoginForm")'), true)
  await cdp.screenshot(path.join(os.tmpdir(), 'ember-route-login.png'))
  await cdp.fill('#cloudEmail', 'player@example.com')
  await cdp.fill('#cloudPassword', 'correct-password')
  await cdp.click('#cloudLoginForm button[type="submit"]')
  try {
    await until(() => cdp.evaluate('!!document.querySelector(".slot-grid")'), 'login did not render save slots')
  } catch (error) {
    throw new Error(error.message + '; requests: ' + requestLog.join(', ') + '; status: ' + await cdp.evaluate('document.getElementById("cloudStatus")?.innerText'))
  }
  assert.strictEqual(await cdp.evaluate('document.querySelectorAll(".slot-card").length'), 3)
  await cdp.screenshot(path.join(os.tmpdir(), 'ember-route-cloud.png'))
  console.log('ok - mocked Supabase login renders exactly three slots')

  await cdp.click('[data-act="select-slot"][data-slot="1"]')
  await until(() => cloudRows.get(1), 'slot 1 was not created')
  await until(() => cdp.evaluate('document.querySelector(".slot-card.active")?.dataset.slot === "1"'), 'slot 1 did not become active')
  assert.strictEqual(cloudRows.get(1).data.run.battle.turn, 2)
  await cdp.click('[data-act="export-save"]')
  const exportedSlotOne = await cdp.evaluate('document.getElementById("saveCode").value')
  assert(exportedSlotOne.startsWith('EMBER1.'))
  console.log('ok - slot selection enables autosave and exports a coded save')

  await cdp.click('[data-act="select-slot"][data-slot="2"]')
  await until(() => cloudRows.get(2), 'slot 2 was not created')
  await cdp.click('#modal .close-button')
  await cdp.key('e', 'KeyE', 69)
  await until(() => cloudRows.get(2) && cloudRows.get(2).data.run.battle.turn === 3, 'slot 2 did not autosave the newer turn')
  await cdp.click('[data-act="cloud"]')
  await until(() => cdp.evaluate('!!document.querySelector(".slot-grid")'), 'cloud slots did not reopen')
  await cdp.click('[data-act="select-slot"][data-slot="1"]')
  await until(() => cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).battle.turn === 2'), 'slot 1 did not restore its own turn')
  assert.strictEqual(cloudRows.get(2).data.run.battle.turn, 3)
  console.log('ok - switching slots restores independent progress')

  await cdp.click('[data-act="select-slot"][data-slot="2"]')
  await until(() => cdp.evaluate('JSON.parse(localStorage.getItem(EmberData.SAVE_KEY)).battle.turn === 3'), 'slot 2 did not restore before import')
  await cdp.fill('#saveCode', exportedSlotOne)
  await cdp.click('[data-act="import-save"]')
  await until(() => cloudRows.get(2) && cloudRows.get(2).data.run.battle.turn === 2, 'import did not overwrite slot 2')
  assert.strictEqual(cdp.dialogs.length, 1)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  const cloudMobile = await cdp.evaluate('({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, modalWidth: document.querySelector(".modal-card").getBoundingClientRect().width })')
  assert(cloudMobile.scrollWidth <= 390)
  assert(cloudMobile.modalWidth <= 390)
  await cdp.screenshot(path.join(os.tmpdir(), 'ember-route-cloud-mobile.png'))
  console.log('ok - coded import overwrites the active slot with one confirmation')

  await cdp.click('[data-act="reset-slot"]')
  await until(() => !cloudRows.get(2), 'reset did not delete slot 2')
  await until(() => cdp.evaluate('localStorage.getItem(EmberData.SAVE_KEY) === null'), 'reset did not clear the local active save')
  assert(cloudRows.has(1))
  assert.strictEqual(cdp.dialogs.length, 2)
  console.log('ok - reset clears only the active slot with exactly one confirmation')

  await cdp.click('[data-act="logout"]')
  await until(() => cdp.evaluate('!!document.getElementById("cloudLoginForm")'), 'logout did not return to the login form')
  assert.deepStrictEqual(mockErrors, [])
  console.log('ok - logout keeps local play available')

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
