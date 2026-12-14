'use strict'

const assert = require('assert')
const D = require('../js/data.js')
const L = require('../js/logic.js')
require('../js/save-codec.js')

const storage = new Map()
global.localStorage = {
  getItem: (key) => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key)
}

function makeFakeSupabase() {
  const rows = new Map()
  const session = { user: { id: 'user-1', email: 'player@example.com' } }
  let currentSession = null
  let writeFailures = 0
  const key = (userId, slot) => userId + ':' + slot

  function query() {
    const filters = []
    let operation = 'select'
    let inserted = null
    let single = false
    const builder = {
      select() { operation = 'select'; return builder },
      eq(column, value) { filters.push([column, value]); return builder },
      order() { return builder },
      maybeSingle() { single = true; return builder },
      upsert(value) { operation = 'upsert'; inserted = value; return builder },
      delete() { operation = 'delete'; return builder },
      then(resolve, reject) {
        return Promise.resolve().then(() => {
          if (operation === 'upsert') {
            if (writeFailures > 0) { writeFailures -= 1; return { error: { code: 'NETWORK', message: 'temporary outage' } } }
            if (!inserted.user_id || inserted.slot < 1 || inserted.slot > 3 || !inserted.data) return { error: { code: '23514', message: 'constraint' } }
            if (JSON.stringify(inserted.data).length > 524288) return { error: { code: '22000', message: 'too large' } }
            const row = { ...inserted, created_at: inserted.created_at || new Date().toISOString() }
            rows.set(key(inserted.user_id, inserted.slot), JSON.parse(JSON.stringify(row)))
            return { data: null, error: null }
          }
          if (operation === 'delete') {
            for (const [id, row] of rows) if (filters.every(([column, value]) => row[column] === value)) rows.delete(id)
            return { data: null, error: null }
          }
          let result = Array.from(rows.values()).filter((row) => filters.every(([column, value]) => row[column] === value))
          result.sort((a, b) => a.slot - b.slot)
          result = JSON.parse(JSON.stringify(result))
          return { data: single ? result[0] || null : result, error: null }
        }).then(resolve, reject)
      }
    }
    return builder
  }

  return {
    rows,
    failWrites(count) { writeFailures = count },
    createClient() {
      return {
        auth: {
          async getSession() { return { data: { session: currentSession }, error: null } },
          async signInWithPassword({ email, password }) {
            if (email !== session.user.email || password !== 'correct-password') return { data: { session: null }, error: { message: 'Invalid login credentials' } }
            currentSession = session
            return { data: { session }, error: null }
          },
          async signUp({ email }) {
            if (email === session.user.email) return { data: { session: null }, error: { message: 'User already registered' } }
            return { data: { session: null }, error: null }
          },
          async signOut() { currentSession = null; return { error: null } }
        },
        from(table) {
          assert.strictEqual(table, 'ember_route_saves')
          return query()
        }
      }
    }
  }
}

let checks = 0
async function test(name, fn) {
  await fn()
  checks += 1
  console.log('ok - ' + name)
}

;(async () => {
  await test('signed-out initialization keeps the game offline', async () => {
    global.supabase = makeFakeSupabase()
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    const manager = global.EmberCloud.createManager({})
    await manager.init()
    assert.strictEqual(manager.getState().session, null)
    assert.strictEqual(manager.getState().activeSlot, 0)
    manager.queueSave({ run: null, meta: L.newMeta() })
    assert.strictEqual(manager.getState().status, 'offline')
  })

  await test('sign-in validates credentials and registration confirmation', async () => {
    global.supabase = makeFakeSupabase()
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    const manager = global.EmberCloud.createManager({})
    await assert.rejects(() => manager.signIn('player@example.com', 'wrong'), /邮箱或密码不正确/)
    assert.strictEqual((await manager.signUp('new@example.com', 'long-enough')).needsConfirmation, true)
    await manager.signIn('player@example.com', 'correct-password')
    assert.strictEqual(manager.getState().email, 'player@example.com')
  })

  await test('three slots retain independent payloads and survive sign-out', async () => {
    const fake = makeFakeSupabase()
    global.supabase = fake
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    const manager = global.EmberCloud.createManager({})
    await manager.init()
    await manager.signIn('player@example.com', 'correct-password')
    const run1 = L.newRun('pilgrim', 0, 'slot-one')
    const run2 = L.newRun('pilgrim', 0, 'slot-two')
    const meta = L.newMeta()
    await manager.selectSlot(1, { run: run1, meta })
    await manager.selectSlot(2, { run: run2, meta })
    const loaded1 = await manager.selectSlot(1, { run: null, meta })
    const loaded2 = await manager.selectSlot(2, { run: null, meta })
    assert.strictEqual(loaded1.run.seedText, 'slot-one')
    assert.strictEqual(loaded2.run.seedText, 'slot-two')
    assert.strictEqual(fake.rows.size, 2)
    assert.strictEqual(manager.getState().activeSlot, 2)
    await manager.signOut()
    assert.strictEqual(manager.getState().session, null)
    assert.strictEqual(manager.getState().activeSlot, 0)
    await manager.signIn('player@example.com', 'correct-password')
    assert.strictEqual(manager.getState().slots.filter(Boolean).length, 2)
  })

  await test('queued saves flush the latest payload before switching', async () => {
    const fake = makeFakeSupabase()
    global.supabase = fake
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    const manager = global.EmberCloud.createManager({})
    await manager.signIn('player@example.com', 'correct-password')
    const run = L.newRun('pilgrim', 0, 'queue')
    const meta = L.newMeta()
    await manager.selectSlot(1, { run, meta })
    run.gold = 200
    manager.queueSave({ run, meta })
    run.gold = 300
    manager.queueSave({ run, meta })
    await manager.flush()
    const saved = fake.rows.get('user-1:1')
    assert.strictEqual(saved.data.run.gold, 300)
    assert.strictEqual(manager.getState().status, 'saved')
  })

  await test('reset deletes only the selected account slot', async () => {
    const fake = makeFakeSupabase()
    global.supabase = fake
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    const manager = global.EmberCloud.createManager({})
    await manager.signIn('player@example.com', 'correct-password')
    const meta = L.newMeta()
    await manager.selectSlot(1, { run: L.newRun('pilgrim', 0, 'reset-one'), meta })
    await manager.selectSlot(2, { run: L.newRun('pilgrim', 0, 'reset-two'), meta })
    await manager.resetSlot(2)
    assert(fake.rows.has('user-1:1'))
    assert(!fake.rows.has('user-1:2'))
    assert.strictEqual(manager.getState().activeSlot, 2)
  })

  await test('failed cloud writes stay pending and retry without losing progress', async () => {
    const fake = makeFakeSupabase()
    global.supabase = fake
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    const manager = global.EmberCloud.createManager({})
    await manager.signIn('player@example.com', 'correct-password')
    const run = L.newRun('pilgrim', 0, 'retry')
    const meta = L.newMeta()
    await manager.selectSlot(1, { run, meta })
    run.gold = 456
    manager.queueSave({ run, meta })
    fake.failWrites(1)
    await assert.rejects(() => manager.flush())
    assert.strictEqual(manager.getState().status, 'error')
    await manager.flush()
    assert.strictEqual(fake.rows.get('user-1:1').data.run.gold, 456)
    assert.strictEqual(manager.getState().status, 'saved')
  })

  await test('restored sessions load the previously active slot', async () => {
    const fake = makeFakeSupabase()
    global.supabase = fake
    storage.clear()
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    let manager = global.EmberCloud.createManager({})
    await manager.signIn('player@example.com', 'correct-password')
    await manager.selectSlot(3, { run: L.newRun('pilgrim', 0, 'restore-three'), meta: L.newMeta() })
    delete require.cache[require.resolve('../js/cloud.js')]
    require('../js/cloud.js')
    let restored = null
    manager = global.EmberCloud.createManager({ onLoad: (payload, slot) => { restored = { payload, slot } } })
    await manager.init()
    assert.strictEqual(manager.getState().activeSlot, 3)
    assert.strictEqual(restored.slot, 3)
    assert.strictEqual(restored.payload.run.seedText, 'restore-three')
  })

  console.log('\n' + checks + ' cloud tests passed')
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
