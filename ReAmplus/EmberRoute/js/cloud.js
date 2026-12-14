;(function (root) {
  'use strict'

  const SUPABASE_URL = 'https://uoundrhzlqdsgslrfnks.supabase.co'
  const SUPABASE_KEY = 'sb_publishable__0L9jcfFKmTK-XjI5qZFzA_Lakv9gJY'
  const TABLE = 'ember_route_saves'
  const ACTIVE_KEY = 'reamplus.emberroute.active-slot.v1'

  function createManager(handlers) {
    const client = root.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { storageKey: 'reamplus.emberroute.auth.v1', persistSession: true, autoRefreshToken: true }
    })
    const Codec = root.EmberCodec
    let session = null
    let slots = [null, null, null]
    let activeSlot = 0
    let busy = false
    let status = 'offline'
    let error = ''
    let timer = null
    let pendingPayload = null
    let version = 0
    let writeChain = Promise.resolve()

    function emit(reason) {
      if (handlers && handlers.onChange) handlers.onChange(getState(), reason || 'data')
    }

    function getState() {
      return {
        session,
        userId: session && session.user ? session.user.id : null,
        email: session && session.user ? session.user.email || '' : '',
        slots: slots.slice(),
        activeSlot,
        busy,
        status,
        error
      }
    }

    function restoreActive() {
      activeSlot = 0
      try {
        const saved = JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null')
        if (saved && session && saved.userId === session.user.id && saved.slot >= 1 && saved.slot <= 3) activeSlot = saved.slot
      } catch (error) {}
    }

    function saveActiveReference() {
      try {
        if (session && activeSlot) localStorage.setItem(ACTIVE_KEY, JSON.stringify({ userId: session.user.id, slot: activeSlot }))
        else localStorage.removeItem(ACTIVE_KEY)
      } catch (error) {}
    }

    function friendlyError(err) {
      const code = err && err.code
      const message = err && err.message || String(err || '未知错误')
      if (code === 'PGRST205' || code === '42P01') return '云存档表尚未初始化，请先执行随游戏提供的 supabase-setup.sql'
      if (code === '42501') return '数据库拒绝了这次操作，请检查账号权限与 RLS 策略'
      if (/Invalid login credentials/i.test(message)) return '邮箱或密码不正确'
      if (/User already registered/i.test(message)) return '这个邮箱已经注册，请直接登录'
      if (/Email not confirmed/i.test(message)) return '请先打开注册邮箱中的确认邮件'
      if (/rate limit/i.test(message)) return '操作过于频繁，请稍后再试'
      return message
    }

    function setBusy(value) {
      busy = value
      emit('data')
    }

    async function refreshSlots() {
      if (!session) {
        slots = [null, null, null]
        emit('data')
        return
      }
      const result = await client.from(TABLE).select('slot,data,updated_at').eq('user_id', session.user.id).order('slot')
      if (result.error) throw new Error(friendlyError(result.error))
      slots = [null, null, null]
      for (const row of result.data || []) {
        if (row.slot >= 1 && row.slot <= 3) slots[row.slot - 1] = row
      }
      error = ''
      emit('data')
    }

    function enqueueWrite(slot, payload) {
      const userId = session.user.id
      const snapshot = JSON.parse(JSON.stringify(payload))
      snapshot.savedAt = new Date().toISOString()
      const operation = writeChain.catch(() => {}).then(async () => {
        const updatedAt = new Date().toISOString()
        const result = await client.from(TABLE).upsert({
          user_id: userId,
          slot,
          data: snapshot,
          updated_at: updatedAt
        }, { onConflict: 'user_id,slot' })
        if (result.error) throw new Error(friendlyError(result.error))
        if (session && session.user.id === userId) slots[slot - 1] = { slot, data: snapshot, updated_at: updatedAt }
      })
      writeChain = operation
      return operation
    }

    async function flush() {
      clearTimeout(timer)
      timer = null
      while (pendingPayload && session && activeSlot) {
        const item = pendingPayload
        pendingPayload = null
        status = 'saving'
        emit('status')
        try {
          await enqueueWrite(item.slot, item.payload)
          error = ''
          status = version === item.version ? 'saved' : 'pending'
        } catch (err) {
          if (!pendingPayload) pendingPayload = item
          error = friendlyError(err)
          status = 'error'
          emit('status')
          throw err
        }
        emit('status')
      }
      await writeChain
    }

    function queueSave(payload) {
      if (!session || !activeSlot) return
      version += 1
      pendingPayload = { slot: activeSlot, payload, version }
      status = 'pending'
      clearTimeout(timer)
      timer = setTimeout(() => {
        flush().catch(() => {})
      }, 450)
      emit('status')
    }

    async function init() {
      busy = true
      emit('data')
      try {
        const result = await client.auth.getSession()
        if (result.error) throw result.error
        session = result.data.session || null
        status = session ? 'select' : 'offline'
        restoreActive()
        if (session) {
          await refreshSlots()
          if (activeSlot && slots[activeSlot - 1] && Codec.validate(slots[activeSlot - 1].data)) {
            handlers.onLoad(slots[activeSlot - 1].data, activeSlot)
            status = 'saved'
          }
        }
        error = ''
      } catch (err) {
        error = friendlyError(err)
        status = 'error'
      }
      busy = false
      emit('data')
    }

    async function signIn(email, password) {
      setBusy(true)
      error = ''
      try {
        const result = await client.auth.signInWithPassword({ email: email.trim(), password })
        if (result.error) throw result.error
        session = result.data.session
        status = 'select'
        restoreActive()
        await refreshSlots()
        setBusy(false)
        return getState()
      } catch (err) {
        error = friendlyError(err)
        busy = false
        emit('data')
        throw new Error(error)
      }
    }

    async function signUp(email, password) {
      setBusy(true)
      error = ''
      try {
        const result = await client.auth.signUp({ email: email.trim(), password })
        if (result.error) throw result.error
        session = result.data.session || null
        if (session) {
          status = 'select'
          restoreActive()
          await refreshSlots()
        }
        setBusy(false)
        return { needsConfirmation: !session }
      } catch (err) {
        error = friendlyError(err)
        busy = false
        emit('data')
        throw new Error(error)
      }
    }

    async function signOut() {
      setBusy(true)
      try {
        await flush()
        const result = await client.auth.signOut()
        if (result.error) throw result.error
        session = null
        activeSlot = 0
        slots = [null, null, null]
        pendingPayload = null
        status = 'offline'
        saveActiveReference()
        busy = false
        emit('data')
      } catch (err) {
        error = friendlyError(err)
        busy = false
        emit('data')
        throw new Error(error)
      }
    }

    async function selectSlot(slot, currentPayload) {
      if (!session || slot < 1 || slot > 3) throw new Error('请先登录再选择槽位')
      setBusy(true)
      try {
        await flush()
        const result = await client.from(TABLE).select('slot,data,updated_at').eq('user_id', session.user.id).eq('slot', slot).maybeSingle()
        if (result.error) throw result.error
        let payload
        if (result.data) {
          payload = result.data.data
          if (!Codec.validate(payload)) throw new Error('这个槽位的数据已损坏，请选择其他槽位或重置')
          slots[slot - 1] = result.data
        } else {
          payload = JSON.parse(JSON.stringify(currentPayload))
          await enqueueWrite(slot, payload)
          await writeChain
        }
        activeSlot = slot
        status = 'saved'
        saveActiveReference()
        busy = false
        emit('data')
        return payload
      } catch (err) {
        error = friendlyError(err)
        busy = false
        emit('data')
        throw new Error(error)
      }
    }

    async function resetSlot(slot) {
      if (!session || slot < 1 || slot > 3) throw new Error('没有可重置的云存档槽位')
      setBusy(true)
      try {
        await flush()
        const result = await client.from(TABLE).delete().eq('user_id', session.user.id).eq('slot', slot)
        if (result.error) throw result.error
        slots[slot - 1] = null
        activeSlot = slot
        status = 'select'
        error = ''
        saveActiveReference()
        busy = false
        emit('data')
      } catch (err) {
        error = friendlyError(err)
        busy = false
        emit('data')
        throw new Error(error)
      }
    }

    return { init, signIn, signUp, signOut, selectSlot, resetSlot, refreshSlots, queueSave, flush, getState }
  }

  root.EmberCloud = { createManager }
})(typeof window !== 'undefined' ? window : globalThis)
