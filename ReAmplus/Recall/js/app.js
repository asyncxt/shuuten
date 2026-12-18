(function () {
  'use strict'

  const Scheduler = window.RecallScheduler
  const STORAGE_KEY = 'recall.workspace.v1'
  const DAY = 24 * 60 * 60 * 1000
  const DECK_COLORS = ['#5e8c74', '#d09b52', '#7b8faf', '#a67888', '#8b8261']
  const STATUS_LABELS = { new: '新卡', learning: '学习中', review: '复习中', due: '待复习' }
  const RATING_LABELS = { 1: '忘记', 2: '困难', 3: '记得', 4: '简单' }
  const ICONS = {
    today: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h3"/>',
    cards: '<rect x="5" y="4" width="15" height="17" rx="2"/><path d="M5 8H3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h11M9 9h7M9 13h5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    archive: '<path d="M4 7v13h16V7M3 3h18v4H3zM9 11h6"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 18v3h16v-3"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    undo: '<path d="m9 7-5 5 5 5M4 12h9a7 7 0 0 1 7 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-12-3 2-4 5-3 8-2-1-3-3-3-5-2 2-3 5-3 8 0 5 3 8 7 8Z"/><path d="M9 18c0-2 2-3 3-5 1 2 3 3 3 5a3 3 0 0 1-6 0Z"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4zM20 4h-4a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h4z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    brain: '<path d="M9.5 4A3.5 3.5 0 0 0 6 7.5v.3A3.5 3.5 0 0 0 4 14a3.5 3.5 0 0 0 4 5.5A3.5 3.5 0 0 0 12 17V6a3 3 0 0 0-2.5-2ZM14.5 4A3.5 3.5 0 0 1 18 7.5v.3a3.5 3.5 0 0 1 2 6.2 3.5 3.5 0 0 1-4 5.5A3.5 3.5 0 0 1 12 17V6a3 3 0 0 1 2.5-2Z"/>'
  }

  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
    })
  }

  function uid(prefix) {
    const value = window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2)
    return prefix + '-' + value
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value))
  }

  function localDay(value) {
    const date = value instanceof Date ? value : new Date(value)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return year + '-' + month + '-' + day
  }

  function dayAtOffset(offset, base) {
    const date = base ? new Date(base) : new Date()
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset)
  }

  function shortDate(value) {
    const date = value instanceof Date ? value : new Date(value)
    return (date.getMonth() + 1) + '月' + date.getDate() + '日'
  }

  function createSampleState() {
    const now = new Date().toISOString()
    const memoryDeck = { id: uid('deck'), name: '记忆科学 · 示例', description: '用六张卡片了解如何更高效地学习。', color: DECK_COLORS[0], createdAt: now }
    const languageDeck = { id: uid('deck'), name: '英语表达 · 示例', description: '把中文语境转化为自然、准确的英文表达。', color: DECK_COLORS[1], createdAt: now }
    const memoryCards = [
      ['什么是提取练习（retrieval practice）？', '主动尝试从记忆中回想答案，而不是反复阅读材料。回想本身会加强之后的提取能力。'],
      ['间隔效应为什么有效？', '把学习分散到多个时间点，会在“将忘未忘”时增加提取难度，通常比同一时间的集中重复更利于长期保持。'],
      ['什么是合意困难（desirable difficulty）？', '适度增加学习难度，虽然可能降低当下表现，却能提升长期记忆。关键是困难必须与学习目标相关且可以克服。'],
      ['交错练习和集中练习有什么区别？', '交错练习混合不同题型或主题；集中练习反复处理同一类型。前者要求不断辨认问题类型，往往更能促进迁移。'],
      ['为什么“看着熟悉”不等于“已经掌握”？', '重复阅读会提高熟悉感，但熟悉感不等于独立回忆能力。合上资料自测，才能更准确地检验掌握程度。'],
      ['一张高质量记忆卡片应该具备什么特点？', '一次只考一个清晰的问题，答案尽量简洁，并保留必要语境。避免把整段笔记同时塞进正反面。']
    ]
    const languageCards = [
      ['“这个方案还有改进空间”如何礼貌地表达？', 'There is still some room for improvement in this proposal.\n\nroom for improvement：改进的余地。'],
      ['“我先确认一下，再回复你”用英语怎么说？', 'Let me double-check and get back to you.\n\nget back to someone：之后回复某人。'],
      ['“从长期来看”除了 in the long term 还能怎么说？', 'Over the long run，也可以使用 over time。前者强调长期结果，后者强调随时间逐渐发生的变化。'],
      ['“这个结论缺乏数据支撑”如何表达？', 'This conclusion is not well supported by the data.\n\nbe supported by：得到……的支持。'],
      ['“我可能在这一点上理解错了”如何委婉表达？', 'I may have misunderstood this point.\n\n用 may have 弱化绝对判断，适合讨论和协作场景。']
    ]
    const cards = []
    memoryCards.forEach(function (pair, index) {
      cards.push(Scheduler.createCard({ id: uid('card'), deckId: memoryDeck.id, front: pair[0], back: pair[1] }, new Date(Date.now() - 11000 + index * 1000).toISOString()))
    })
    languageCards.forEach(function (pair, index) {
      cards.push(Scheduler.createCard({ id: uid('card'), deckId: languageDeck.id, front: pair[0], back: pair[1] }, new Date(Date.now() - 11000 + (index + 6) * 1000).toISOString()))
    })
    return { version: 1, decks: [memoryDeck, languageDeck], cards: cards, reviews: [], settings: { newPerDay: 20 }, createdAt: now, updatedAt: now }
  }

  let loadWarning = false

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const initial = createSampleState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
        return initial
      }
      const parsed = JSON.parse(raw)
      if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards) || !Array.isArray(parsed.reviews)) throw new Error('Invalid stored data')
      parsed.settings = Object.assign({ newPerDay: 20 }, parsed.settings || {})
      return parsed
    } catch (error) {
      loadWarning = true
      return createSampleState()
    }
  }

  let state = loadState()
  const ui = {
    view: 'today',
    selectedDeck: 'all',
    libraryDeck: 'all',
    libraryStatus: 'all',
    query: '',
    session: null,
    pendingImport: null,
    returnFocus: null
  }

  function saveState() {
    const indicator = document.getElementById('saveState')
    try {
      state.updatedAt = new Date().toISOString()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      indicator.textContent = '数据已保存在本机'
      indicator.parentElement.classList.remove('error')
    } catch (error) {
      indicator.textContent = '保存失败，请立即导出备份'
      indicator.parentElement.classList.add('error')
      toast('浏览器未能保存数据，请导出备份', true)
    }
  }

  function getDeck(id) {
    return state.decks.find(function (deck) { return deck.id === id })
  }

  function getCard(id) {
    return state.cards.find(function (card) { return card.id === id })
  }

  function cardsInDeck(deckId) {
    return deckId && deckId !== 'all' ? state.cards.filter(function (card) { return card.deckId === deckId }) : state.cards.slice()
  }

  function newCardsReviewedToday() {
    const today = localDay(new Date())
    return state.reviews.filter(function (review) {
      return review.previousState === 'new' && localDay(review.reviewedAt) === today
    }).length
  }

  function getQueue(deckId) {
    const now = new Date().toISOString()
    const cards = cardsInDeck(deckId)
    const due = cards.filter(function (card) {
      return card.state !== 'new' && Scheduler.isDue(card, now)
    }).sort(function (a, b) { return Date.parse(a.due) - Date.parse(b.due) })
    const remainingNew = Math.max(0, (state.settings.newPerDay || 20) - newCardsReviewedToday())
    const fresh = cards.filter(function (card) {
      return card.state === 'new'
    }).sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt) }).slice(0, remainingNew)
    return due.concat(fresh)
  }

  function reviewsOn(date) {
    const day = localDay(date)
    return state.reviews.filter(function (review) { return localDay(review.reviewedAt) === day })
  }

  function retention(reviews) {
    if (!reviews.length) return 0
    return Math.round(reviews.filter(function (review) { return review.rating >= 3 }).length / reviews.length * 100)
  }

  function calculateStreak() {
    const days = new Set(state.reviews.map(function (review) { return localDay(review.reviewedAt) }))
    let offset = days.has(localDay(dayAtOffset(0))) ? 0 : (days.has(localDay(dayAtOffset(-1))) ? -1 : null)
    if (offset === null) return 0
    let streak = 0
    while (days.has(localDay(dayAtOffset(offset)))) {
      streak += 1
      offset -= 1
    }
    return streak
  }

  function masteredCount(deckId) {
    return cardsInDeck(deckId).filter(function (card) { return card.interval >= 21 && card.state === 'review' }).length
  }

  function toast(message, isError) {
    const region = document.getElementById('toastRegion')
    const element = document.createElement('div')
    element.className = 'toast' + (isError ? ' error' : '')
    element.innerHTML = icon(isError ? 'x' : 'check')
    const text = document.createElement('span')
    text.textContent = message
    element.appendChild(text)
    region.replaceChildren(element)
    window.setTimeout(function () {
      if (element.parentElement) element.remove()
    }, 2800)
  }

  function renderSidebar() {
    document.querySelectorAll('.nav-item[data-view]').forEach(function (button) {
      const active = button.dataset.view === ui.view && (button.dataset.view !== 'today' || ui.selectedDeck === 'all')
      button.classList.toggle('active', active)
      if (active) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
    })
    const queueCount = getQueue('all').length
    document.getElementById('todayNavCount').textContent = queueCount ? queueCount : ''
    document.getElementById('deckNav').innerHTML = state.decks.length ? state.decks.map(function (deck) {
      const count = getQueue(deck.id).length
      const active = ui.view === 'today' && ui.selectedDeck === deck.id
      return '<div class="deck-nav-row' + (active ? ' active' : '') + '">' +
        '<button class="deck-nav-button" data-select-deck="' + esc(deck.id) + '"' + (active ? ' aria-current="page"' : '') + '>' +
          '<span class="deck-dot" style="--deck-color:' + esc(deck.color) + '"></span><span>' + esc(deck.name) + '</span><span class="deck-nav-count">' + (count || '') + '</span>' +
        '</button>' +
        '<button class="small-icon-button deck-edit" data-action="edit-deck" data-deck-id="' + esc(deck.id) + '" aria-label="编辑' + esc(deck.name) + '">' + icon('edit') + '</button>' +
      '</div>'
    }).join('') : '<div class="deck-nav-empty">还没有牌组，点击 + 创建。</div>'
  }

  function render() {
    renderSidebar()
    const view = document.getElementById('view')
    if (ui.view === 'library') view.innerHTML = renderLibrary()
    else if (ui.view === 'insights') view.innerHTML = renderInsights()
    else view.innerHTML = renderToday()
  }

  function pageHeading(eyebrow, title, subtitle, actions) {
    return '<header class="page-heading"><div><p class="eyebrow">' + esc(eyebrow) + '</p><h1>' + title + '</h1><p class="page-subtitle">' + esc(subtitle) + '</p></div>' +
      (actions ? '<div class="heading-actions">' + actions + '</div>' : '') + '</header>'
  }

  function renderToday() {
    if (ui.session) return renderSession()
    const selected = ui.selectedDeck === 'all' ? null : getDeck(ui.selectedDeck)
    const queue = getQueue(ui.selectedDeck)
    const cards = cardsInDeck(ui.selectedDeck)
    const dueCount = cards.filter(function (card) { return card.state !== 'new' && Scheduler.isDue(card, new Date().toISOString()) }).length
    const freshCount = cards.filter(function (card) { return card.state === 'new' }).length
    const todayCount = reviewsOn(new Date()).length
    const title = selected ? esc(selected.name) : '今日学习'
    const subtitle = selected ? selected.description || '按自己的节奏，完成今天的记忆练习。' : new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())
    const actions = '<button class="button primary" data-action="new-card">' + icon('plus') + '添加卡片</button>'
    let queueTitle
    let queueDescription
    if (!state.cards.length) {
      queueTitle = '从第一张卡片，开始建立长期记忆。'
      queueDescription = '写下问题与答案，Recall 会安排之后的复习节奏。'
    } else if (queue.length) {
      queueTitle = selected ? '这个牌组还有 <strong>' + queue.length + ' 张</strong>卡片等待复习。' : '今天有 <strong>' + queue.length + ' 张</strong>卡片，等待与你重逢。'
      queueDescription = dueCount ? '先处理到期卡片，再认识今天的新内容。' : '用一次主动回忆，替代一次被动重读。'
    } else {
      queueTitle = '今天的学习计划已完成。'
      queueDescription = freshCount ? '今日新卡上限已用完，其余新卡会留到之后学习。' : '没有到期的卡片。你可以添加新内容，或稍后再回来。'
    }
    const primaryAction = queue.length
      ? '<button class="button primary large" data-action="start-review" data-deck-id="' + esc(ui.selectedDeck) + '">开始复习 ' + icon('arrow') + '</button>'
      : (state.cards.length
        ? '<button class="button primary large" data-view="library">浏览卡片库 ' + icon('arrow') + '</button>'
        : '<button class="button primary large" data-action="new-card">创建第一张卡片 ' + icon('arrow') + '</button>')
    const estimate = Math.max(1, Math.ceil(queue.length * 7 / 60))
    const week = renderWeek()
    const deckCards = state.decks.length ? '<div class="deck-grid">' + state.decks.map(renderDeckCard).join('') + '</div>' : '<div class="empty-inline">还没有牌组。<button class="text-button" data-action="new-deck">创建一个牌组</button>，把相似的知识放在一起。</div>'

    return pageHeading(selected ? 'DECK FOCUS' : 'DAILY PRACTICE', title, subtitle, actions) +
      '<section class="today-hero" aria-label="今日学习概览">' +
        '<div class="queue-panel"><div class="queue-content">' +
          '<div class="queue-kicker">' + (selected ? '牌组学习' : '今日队列') + '</div>' +
          '<h2 class="queue-title">' + queueTitle + '</h2>' +
          '<p class="queue-description">' + esc(queueDescription) + '</p>' +
          '<div class="queue-actions">' + primaryAction + '<button class="button secondary large" data-action="new-deck">' + icon('plus') + '新建牌组</button></div>' +
          '<div class="queue-meta"><span>' + icon('clock') + (queue.length ? '预计 ' + estimate + ' 分钟' : '节奏由你掌握') + '</span><span>' + icon('check') + '今日已复习 ' + todayCount + ' 张</span></div>' +
        '</div></div>' +
        '<div class="streak-panel"><div class="panel-label"><span>学习连续性</span>' + icon('flame') + '</div>' +
          '<div class="streak-number"><strong>' + calculateStreak() + '</strong><span>天连续学习</span></div>' + week +
          '<div class="streak-foot"><span>记忆保持率</span><strong>' + retention(state.reviews) + '%</strong></div>' +
        '</div>' +
      '</section>' +
      '<section class="section-block"><div class="section-heading"><h2>按牌组学习</h2><span>长期记忆 ' + masteredCount('all') + ' / ' + state.cards.length + ' 张</span></div>' + deckCards + '</section>'
  }

  function renderWeek() {
    const today = new Date()
    const mondayOffset = -((today.getDay() + 6) % 7)
    const labels = ['一', '二', '三', '四', '五', '六', '日']
    let html = '<div class="week-dots" aria-label="本周学习记录">'
    for (let index = 0; index < 7; index += 1) {
      const date = dayAtOffset(mondayOffset + index)
      const isToday = localDay(date) === localDay(today)
      const done = reviewsOn(date).length > 0
      html += '<div class="week-day"><span class="week-dot' + (done ? ' done' : '') + (isToday ? ' today' : '') + '" title="' + shortDate(date) + (done ? ' 已学习' : '') + '">' + (done ? icon('check') : '') + '</span><span>' + labels[index] + '</span></div>'
    }
    return html + '</div>'
  }

  function renderDeckCard(deck) {
    const cards = cardsInDeck(deck.id)
    const queue = getQueue(deck.id)
    const fresh = cards.filter(function (card) { return card.state === 'new' }).length
    return '<article class="deck-card" style="--deck-color:' + esc(deck.color) + '">' +
      '<div class="deck-card-head"><div><h3>' + esc(deck.name) + '</h3></div><button class="small-icon-button" data-action="edit-deck" data-deck-id="' + esc(deck.id) + '" aria-label="编辑' + esc(deck.name) + '">' + icon('edit') + '</button></div>' +
      '<p>' + esc(deck.description || '这个牌组还没有简介。') + '</p>' +
      '<div class="deck-card-stats"><strong>' + queue.length + '</strong><span>张待学习</span><span class="new-stat">' + fresh + ' 张新卡</span></div>' +
      '<div class="deck-card-foot"><button class="button secondary small" data-action="manage-deck" data-deck-id="' + esc(deck.id) + '">管理卡片</button><button class="text-button" data-action="start-review" data-deck-id="' + esc(deck.id) + '"' + (queue.length ? '' : ' disabled') + '>学习 ' + icon('arrow') + '</button></div>' +
    '</article>'
  }

  function startSession(deckId) {
    const queue = getQueue(deckId || 'all')
    if (!queue.length) {
      toast('当前没有可学习的卡片')
      return
    }
    ui.selectedDeck = deckId || 'all'
    ui.view = 'today'
    ui.session = {
      deckId: deckId || 'all',
      queue: queue.map(function (card) { return card.id }),
      index: 0,
      revealed: false,
      ratings: [],
      history: [],
      startedAt: Date.now()
    }
    closeSidebar()
    render()
    document.getElementById('view').focus({ preventScroll: true })
  }

  function renderSession() {
    const session = ui.session
    if (session.index >= session.queue.length) return renderSessionComplete()
    const card = getCard(session.queue[session.index])
    if (!card) {
      session.index += 1
      return renderSession()
    }
    const deck = getDeck(card.deckId)
    const progress = Math.round(session.index / session.queue.length * 100)
    let controls
    if (session.revealed) {
      const previews = Scheduler.preview(card, new Date().toISOString())
      const classes = ['again', 'hard', 'good', 'easy']
      controls = '<div class="rating-grid" aria-label="记忆评分">' + previews.map(function (preview, index) {
        return '<button class="rating-button ' + classes[index] + '" data-rating="' + preview.rating + '"><strong>' + RATING_LABELS[preview.rating] + '</strong><span>' + esc(preview.label) + '</span><kbd>' + preview.rating + '</kbd></button>'
      }).join('') + '</div><p class="keyboard-hint">按 <kbd>1</kbd>–<kbd>4</kbd> 评分，按钮显示下次复习间隔</p>'
    } else {
      controls = '<button class="button primary large reveal-button" data-action="reveal">显示答案 <kbd>Space</kbd></button><p class="keyboard-hint">先在心里作答，再查看答案</p>'
    }
    return '<section class="review-shell" aria-label="复习会话">' +
      '<div class="review-topline"><button class="text-button" data-action="exit-session">暂时退出</button><div class="review-progress-track"><div class="review-progress-fill" style="width:' + progress + '%"></div></div><span class="review-progress-text">' + (session.index + 1) + ' / ' + session.queue.length + '</span></div>' +
      '<article class="review-card"><div class="review-card-meta"><span class="deck-label"><span class="deck-dot" style="--deck-color:' + esc(deck ? deck.color : '#5e8c74') + '"></span><span>' + esc(deck ? deck.name : '未分类') + '</span></span><span>' + esc(STATUS_LABELS[Scheduler.status(card, new Date().toISOString())]) + '</span></div>' +
        '<p class="review-prompt-label">问题</p><h1 class="review-front">' + esc(card.front) + '</h1>' +
        (session.revealed ? '<div class="review-answer" aria-live="polite"><div class="review-answer-label">答案</div><p class="review-back">' + esc(card.back) + '</p></div>' : '') +
      '</article>' +
      '<div class="review-controls">' + controls + '</div>' +
      '<div class="review-footer"><button class="text-button" data-action="undo-review"' + (session.history.length ? '' : ' disabled') + '>' + icon('undo') + '撤销上一步</button><span class="keyboard-hint">本轮 ' + session.ratings.length + ' 次复习</span></div>' +
    '</section>'
  }

  function renderSessionComplete() {
    const session = ui.session
    const elapsed = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000))
    const remembered = session.ratings.filter(function (rating) { return rating >= 3 }).length
    return '<section class="review-shell"><div class="session-complete">' +
      '<div class="complete-mark">' + icon('check') + '</div><p class="eyebrow">SESSION COMPLETE</p><h2>这一轮，完成了。</h2><p>每一次主动回忆，都让记忆更稳固一点。</p>' +
      '<div class="complete-stats"><div class="complete-stat"><strong>' + session.ratings.length + '</strong><span>复习卡片</span></div><div class="complete-stat"><strong>' + Math.round(remembered / session.ratings.length * 100) + '%</strong><span>顺利回忆</span></div><div class="complete-stat"><strong>' + elapsed + '</strong><span>分钟</span></div></div>' +
      '<div class="complete-actions"><button class="button secondary" data-action="undo-review">' + icon('undo') + '撤销上次评分</button><button class="button primary" data-action="finish-session">返回今日学习 ' + icon('arrow') + '</button></div>' +
    '</div></section>'
  }

  function revealAnswer() {
    if (!ui.session || ui.session.revealed || ui.session.index >= ui.session.queue.length) return
    ui.session.revealed = true
    render()
    const button = document.querySelector('[data-rating="3"]')
    if (button) button.focus({ preventScroll: true })
  }

  function gradeCard(rating) {
    const session = ui.session
    if (!session || !session.revealed || session.index >= session.queue.length) return
    const card = getCard(session.queue[session.index])
    if (!card) return
    const result = Scheduler.schedule(card, rating, new Date().toISOString())
    const review = Object.assign({ id: uid('review') }, result.review)
    const index = state.cards.findIndex(function (item) { return item.id === card.id })
    state.cards[index] = result.card
    state.reviews.push(review)
    session.history.push({ card: clone(card), reviewId: review.id })
    session.ratings.push(rating)
    session.index += 1
    session.revealed = false
    saveState()
    render()
    const next = document.querySelector('[data-action="reveal"]') || document.querySelector('[data-action="finish-session"]')
    if (next) next.focus({ preventScroll: true })
  }

  function undoReview() {
    const session = ui.session
    if (!session || !session.history.length) return
    const previous = session.history.pop()
    const cardIndex = state.cards.findIndex(function (card) { return card.id === previous.card.id })
    if (cardIndex >= 0) state.cards[cardIndex] = previous.card
    else state.cards.push(previous.card)
    state.reviews = state.reviews.filter(function (review) { return review.id !== previous.reviewId })
    session.ratings.pop()
    session.index = Math.max(0, session.index - 1)
    session.revealed = true
    saveState()
    render()
    toast('已撤销上次评分')
  }

  function filteredLibraryCards() {
    const query = ui.query.trim().toLocaleLowerCase()
    const now = new Date().toISOString()
    return state.cards.filter(function (card) {
      if (ui.libraryDeck !== 'all' && card.deckId !== ui.libraryDeck) return false
      if (ui.libraryStatus !== 'all' && Scheduler.status(card, now) !== ui.libraryStatus) return false
      if (!query) return true
      const deck = getDeck(card.deckId)
      return (card.front + ' ' + card.back + ' ' + (deck ? deck.name : '')).toLocaleLowerCase().includes(query)
    }).sort(function (a, b) {
      if (a.state === 'new' && b.state !== 'new') return -1
      if (b.state === 'new' && a.state !== 'new') return 1
      return Date.parse(a.due) - Date.parse(b.due)
    })
  }

  function renderLibrary() {
    const actions = '<button class="button primary" data-action="new-card">' + icon('plus') + '<span class="button-label-optional">添加卡片</span></button>'
    const deckOptions = '<option value="all">全部牌组</option>' + state.decks.map(function (deck) {
      return '<option value="' + esc(deck.id) + '"' + (ui.libraryDeck === deck.id ? ' selected' : '') + '>' + esc(deck.name) + '</option>'
    }).join('')
    const statuses = [['all', '全部状态'], ['due', '待复习'], ['new', '新卡'], ['learning', '学习中'], ['review', '复习中']]
    return pageHeading('CARD LIBRARY', '卡片库', state.cards.length + ' 张卡片 · ' + state.decks.length + ' 个牌组', actions) +
      '<section aria-label="卡片筛选"><div class="filter-bar"><label class="search-field"><span>' + icon('search') + '</span><input class="input" id="cardSearch" type="search" placeholder="搜索问题、答案或牌组…" value="' + esc(ui.query) + '" aria-label="搜索卡片"></label>' +
        '<select class="select" id="libraryDeck" aria-label="按牌组筛选">' + deckOptions + '</select>' +
        '<select class="select" id="libraryStatus" aria-label="按状态筛选">' + statuses.map(function (item) { return '<option value="' + item[0] + '"' + (ui.libraryStatus === item[0] ? ' selected' : '') + '>' + item[1] + '</option>' }).join('') + '</select></div>' +
      '<div id="libraryResults">' + renderLibraryResults() + '</div></section>'
  }

  function renderLibraryResults() {
    const cards = filteredLibraryCards()
    let body
    if (!cards.length) {
      const filtered = ui.query || ui.libraryDeck !== 'all' || ui.libraryStatus !== 'all'
      body = '<div class="empty-state"><div class="empty-state-icon">' + icon(filtered ? 'search' : 'cards') + '</div><h2>' + (filtered ? '没有符合条件的卡片' : '卡片库还是空的') + '</h2><p>' + (filtered ? '试试更换关键词或筛选条件。' : '创建一个牌组，再写下第一张问题与答案。') + '</p>' +
        (filtered ? '<button class="button secondary" data-action="clear-filters">清除筛选</button>' : '<button class="button primary" data-action="new-card">' + icon('plus') + '添加卡片</button>') + '</div>'
    } else {
      body = '<div class="library-list" role="list">' + cards.map(function (card) {
        const deck = getDeck(card.deckId)
        const status = Scheduler.status(card, new Date().toISOString())
        return '<article class="library-row" role="listitem"><div class="card-copy"><p class="card-front">' + esc(card.front) + '</p><p class="card-back">' + esc(card.back) + '</p></div>' +
          '<span class="library-deck"><span class="deck-dot" style="--deck-color:' + esc(deck ? deck.color : '#5e8c74') + '"></span><span>' + esc(deck ? deck.name : '已删除牌组') + '</span></span>' +
          '<span class="status-badge ' + status + '">' + STATUS_LABELS[status] + '</span><span class="due-cell">' + esc(dueLabel(card)) + '</span>' +
          '<button class="small-icon-button" data-action="edit-card" data-card-id="' + esc(card.id) + '" aria-label="编辑卡片：' + esc(card.front) + '">' + icon('edit') + '</button></article>'
      }).join('') + '</div>'
    }
    return '<div class="library-meta"><span>显示 ' + cards.length + ' / ' + state.cards.length + ' 张</span><span>按复习时间排序</span></div>' + body
  }

  function updateLibraryResults() {
    const target = document.getElementById('libraryResults')
    if (target) target.innerHTML = renderLibraryResults()
  }

  function dueLabel(card) {
    if (card.state === 'new') return '现在可学习'
    const difference = Date.parse(card.due) - Date.now()
    if (difference <= 0) {
      const days = Math.floor(-difference / DAY)
      return days >= 1 ? '逾期 ' + days + ' 天' : '现在'
    }
    if (difference < 60 * 60 * 1000) return Math.max(1, Math.ceil(difference / 60000)) + ' 分钟后'
    if (localDay(card.due) === localDay(new Date())) return '今天 ' + new Date(card.due).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    return shortDate(card.due) + (card.interval >= 1 ? ' · ' + card.interval + '天' : '')
  }

  function renderInsights() {
    const todayReviews = reviewsOn(new Date())
    const mature = masteredCount('all')
    const stats = [
      ['累计复习', state.reviews.length, '今天 +' + todayReviews.length, 'cards'],
      ['记忆保持率', retention(state.reviews) + '%', '评分“记得”或“简单”', 'target'],
      ['连续学习', calculateStreak() + ' 天', '今天' + (todayReviews.length ? '已留下记录' : '还未学习'), 'flame'],
      ['长期记忆', mature, '复习间隔达到 21 天', 'brain']
    ]
    return pageHeading('LEARNING INSIGHTS', '学习统计', '从真实复习记录里，看见记忆如何累积。', '') +
      '<section class="stats-grid" aria-label="核心学习指标">' + stats.map(function (stat) {
        return '<article class="stat-card"><div class="stat-card-label"><span>' + stat[0] + '</span>' + icon(stat[3]) + '</div><strong>' + stat[1] + '</strong><small>' + stat[2] + '</small></article>'
      }).join('') + '</section>' +
      '<div class="insights-grid"><section class="panel"><div class="panel-heading"><div><h2>最近 14 天</h2><p>每天完成的复习评分次数</p></div><span>共 ' + state.reviews.length + ' 次</span></div>' + activityChart() + '</section>' +
        '<section class="panel"><div class="panel-heading"><div><h2>未来 7 天</h2><p>按当前间隔预计到期</p></div>' + icon('clock') + '</div>' + forecast() + '</section></div>' +
      '<section class="panel mastery-panel"><div class="panel-heading"><div><h2>牌组掌握度</h2><p>间隔达到 21 天的卡片，计为进入长期记忆</p></div><span>' + mature + ' / ' + state.cards.length + ' 张</span></div>' + mastery() + '</section>'
  }

  function activityChart() {
    const days = []
    for (let offset = -13; offset <= 0; offset += 1) {
      const date = dayAtOffset(offset)
      days.push({ date: date, count: reviewsOn(date).length })
    }
    const width = 680
    const height = 220
    const left = 28
    const top = 24
    const bottom = 34
    const plotWidth = width - left - 12
    const plotHeight = height - top - bottom
    const maximum = Math.max(4, Math.ceil(Math.max.apply(null, days.map(function (day) { return day.count })) / 4) * 4)
    const step = plotWidth / days.length
    let svg = '<div class="chart-wrap"><svg class="activity-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="最近14天复习次数柱状图，共' + state.reviews.length + '次复习">'
    ;[0, 0.5, 1].forEach(function (ratio) {
      const y = top + plotHeight * (1 - ratio)
      const value = Math.round(maximum * ratio)
      svg += '<line class="gridline" x1="' + left + '" y1="' + y + '" x2="' + (width - 12) + '" y2="' + y + '"/><text x="0" y="' + (y + 3) + '">' + value + '</text>'
    })
    days.forEach(function (day, index) {
      const barHeight = day.count ? Math.max(3, day.count / maximum * plotHeight) : 0
      const x = left + index * step + step * 0.24
      const y = top + plotHeight - barHeight
      const barWidth = step * 0.52
      const isToday = index === days.length - 1
      svg += '<rect class="bar' + (isToday ? ' today' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barWidth.toFixed(1) + '" height="' + barHeight.toFixed(1) + '" rx="4"><title>' + shortDate(day.date) + '：' + day.count + ' 次</title></rect>'
      if (day.count) svg += '<text class="bar-value" x="' + (x + barWidth / 2).toFixed(1) + '" y="' + Math.max(12, y - 7).toFixed(1) + '" text-anchor="middle">' + day.count + '</text>'
      if (index % 2 === 1 || isToday) svg += '<text x="' + (x + barWidth / 2).toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle">' + (day.date.getMonth() + 1) + '/' + day.date.getDate() + '</text>'
    })
    return svg + '</svg></div><div class="chart-legend"><span>14 天前</span><span>今天</span></div>'
  }

  function forecast() {
    const days = []
    for (let offset = 0; offset < 7; offset += 1) {
      const date = dayAtOffset(offset)
      const day = localDay(date)
      const count = state.cards.filter(function (card) {
        if (card.state === 'new') return false
        return offset === 0 ? Date.parse(card.due) <= new Date(dayAtOffset(1)).getTime() : localDay(card.due) === day
      }).length
      days.push({ date: date, count: count })
    }
    const maximum = Math.max(1, Math.max.apply(null, days.map(function (day) { return day.count })))
    const labels = ['今天', '明天']
    return '<div class="forecast-list">' + days.map(function (day, index) {
      return '<div class="forecast-row"><span>' + (labels[index] || (day.date.getMonth() + 1) + '/' + day.date.getDate()) + '</span><div class="forecast-track"><div class="forecast-fill" style="width:' + (day.count / maximum * 100) + '%"></div></div><strong>' + day.count + '</strong></div>'
    }).join('') + '</div><p class="forecast-total">未来一周预计复习 <strong>' + days.reduce(function (sum, day) { return sum + day.count }, 0) + '</strong> 张次，新卡不计入预测。</p>'
  }

  function mastery() {
    if (!state.decks.length) return '<div class="empty-inline">创建牌组后，这里会展示长期记忆的积累。</div>'
    return '<div class="mastery-list">' + state.decks.map(function (deck) {
      const cards = cardsInDeck(deck.id)
      const mature = masteredCount(deck.id)
      const percent = cards.length ? Math.round(mature / cards.length * 100) : 0
      return '<div class="mastery-row" style="--deck-color:' + esc(deck.color) + '"><div class="mastery-name"><span class="deck-dot"></span><span>' + esc(deck.name) + '</span></div><div class="mastery-track"><div class="mastery-fill" style="width:' + percent + '%"></div></div><div class="mastery-meta"><strong>' + percent + '%</strong> · ' + mature + '/' + cards.length + '</div></div>'
    }).join('') + '</div>'
  }

  function openModal(content, wide) {
    ui.returnFocus = document.activeElement
    const modal = document.getElementById('modal')
    document.getElementById('modalContent').innerHTML = content
    modal.querySelector('.modal-card').classList.toggle('wide', Boolean(wide))
    modal.hidden = false
    document.body.style.overflow = 'hidden'
    window.requestAnimationFrame(function () {
      const first = modal.querySelector('input:not([type="hidden"]), textarea, select') || modal.querySelector('button')
      if (first) first.focus()
    })
  }

  function closeModal() {
    const modal = document.getElementById('modal')
    if (modal.hidden) return
    modal.hidden = true
    document.getElementById('modalContent').innerHTML = ''
    document.body.style.overflow = document.body.classList.contains('sidebar-open') ? 'hidden' : ''
    ui.pendingImport = null
    if (ui.returnFocus && document.contains(ui.returnFocus)) ui.returnFocus.focus({ preventScroll: true })
  }

  function modalHeader(title, subtitle) {
    return '<div class="modal-head"><div><h2 id="modalTitle">' + esc(title) + '</h2><p>' + esc(subtitle) + '</p></div><button class="icon-button" data-action="close-modal" aria-label="关闭窗口">' + icon('x') + '</button></div>'
  }

  function openDeckEditor(deckId) {
    const deck = deckId ? getDeck(deckId) : null
    const color = deck ? deck.color : DECK_COLORS[state.decks.length % DECK_COLORS.length]
    openModal(modalHeader(deck ? '编辑牌组' : '新建牌组', '用主题或目标组织你的学习内容。') +
      '<div class="modal-body"><form id="deckForm" data-deck-id="' + esc(deck ? deck.id : '') + '"><div class="form-grid">' +
        '<div class="field"><label for="deckName">牌组名称</label><input class="input" id="deckName" name="name" required maxlength="60" placeholder="例如：线性代数、日语 N3" value="' + esc(deck ? deck.name : '') + '"></div>' +
        '<div class="field"><label for="deckDescription">简介 <span class="field-hint">（可选）</span></label><textarea class="textarea" id="deckDescription" name="description" maxlength="160" placeholder="这个牌组用来记住什么？">' + esc(deck ? deck.description : '') + '</textarea></div>' +
        '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="field"><span>标记颜色</span></legend><div class="color-options">' + DECK_COLORS.map(function (value) {
          return '<label class="color-option"><input type="radio" name="color" value="' + value + '"' + (value === color ? ' checked' : '') + '><span class="color-swatch" style="--swatch:' + value + '" aria-label="颜色 ' + value + '"></span></label>'
        }).join('') + '</div></fieldset>' +
      '</div><div class="form-actions">' + (deck ? '<button type="button" class="button ghost danger-link" data-action="delete-deck" data-deck-id="' + esc(deck.id) + '">' + icon('trash') + '删除牌组</button>' : '') + '<button type="button" class="button secondary" data-action="close-modal">取消</button><button class="button primary" type="submit">' + (deck ? '保存修改' : '创建牌组') + '</button></div></form></div>')
  }

  function openCardEditor(cardId) {
    if (!state.decks.length) {
      toast('先创建一个牌组，再添加卡片')
      openDeckEditor()
      return
    }
    const card = cardId ? getCard(cardId) : null
    let selectedDeck = card ? card.deckId : (ui.libraryDeck !== 'all' ? ui.libraryDeck : ui.selectedDeck)
    if (!getDeck(selectedDeck)) selectedDeck = state.decks[0].id
    openModal(modalHeader(card ? '编辑卡片' : '添加卡片', '一张卡片只聚焦一个清晰的问题。') +
      '<div class="modal-body"><form id="cardForm" data-card-id="' + esc(card ? card.id : '') + '"><div class="form-grid">' +
        '<div class="field"><label for="cardDeck">所属牌组</label><select class="select" id="cardDeck" name="deckId">' + state.decks.map(function (deck) { return '<option value="' + esc(deck.id) + '"' + (deck.id === selectedDeck ? ' selected' : '') + '>' + esc(deck.name) + '</option>' }).join('') + '</select></div>' +
        '<div class="field"><label for="cardFront">正面 · 问题</label><textarea class="textarea" id="cardFront" name="front" required maxlength="4000" placeholder="例如：什么是间隔效应？">' + esc(card ? card.front : '') + '</textarea></div>' +
        '<div class="field"><label for="cardBack">背面 · 答案</label><textarea class="textarea" id="cardBack" name="back" required maxlength="4000" placeholder="用简洁、能自测的语言写下答案。">' + esc(card ? card.back : '') + '</textarea></div>' +
        (card ? '<div class="card-schedule-note"><span>' + STATUS_LABELS[Scheduler.status(card, new Date().toISOString())] + '</span><span>已复习 ' + card.reps + ' 次</span><span>当前间隔 ' + card.interval + ' 天</span></div>' : '') +
      '</div><div class="form-actions">' + (card ? '<button type="button" class="button ghost danger-link" data-action="delete-card" data-card-id="' + esc(card.id) + '">' + icon('trash') + '删除卡片</button>' : '') + '<button type="button" class="button secondary" data-action="close-modal">取消</button><button class="button primary" type="submit">' + (card ? '保存修改' : '添加卡片') + '</button></div></form></div>', true)
  }

  function openDeleteDeck(deckId) {
    const deck = getDeck(deckId)
    if (!deck) return
    const count = cardsInDeck(deckId).length
    openModal(modalHeader('删除这个牌组？', '此操作会同时移除其中的学习记录。') + '<div class="modal-body"><p class="confirm-copy">将删除 <strong>' + esc(deck.name) + '</strong>，以及其中的 <strong>' + count + ' 张卡片</strong>。此操作无法撤销，建议先导出备份。</p><div class="form-actions"><button class="button secondary" data-action="edit-deck" data-deck-id="' + esc(deck.id) + '">返回</button><button class="button danger" data-action="confirm-delete-deck" data-deck-id="' + esc(deck.id) + '">' + icon('trash') + '确认删除</button></div></div>')
  }

  function openDeleteCard(cardId) {
    const card = getCard(cardId)
    if (!card) return
    openModal(modalHeader('删除这张卡片？', '它的复习记录也会一并移除。') + '<div class="modal-body"><p class="confirm-copy"><strong>' + esc(card.front) + '</strong></p><div class="form-actions"><button class="button secondary" data-action="edit-card" data-card-id="' + esc(card.id) + '">返回</button><button class="button danger" data-action="confirm-delete-card" data-card-id="' + esc(card.id) + '">确认删除</button></div></div>')
  }

  function openBackup() {
    openModal(modalHeader('备份与恢复', '你的数据仅保存在当前浏览器，定期备份更安心。') +
      '<div class="modal-body"><div class="backup-summary"><div class="backup-stat"><strong>' + state.decks.length + '</strong><span>牌组</span></div><div class="backup-stat"><strong>' + state.cards.length + '</strong><span>卡片</span></div><div class="backup-stat"><strong>' + state.reviews.length + '</strong><span>复习记录</span></div></div>' +
      '<div class="backup-actions"><button class="backup-action" data-action="export-backup"><span>' + icon('download') + '</span><span><strong>导出完整备份</strong><small>保存为 JSON 文件，包含所有卡片与学习记录</small></span>' + icon('chevron') + '</button>' +
      '<button class="backup-action" data-action="choose-import"><span>' + icon('upload') + '</span><span><strong>从备份恢复</strong><small>合并到当前数据，或替换整个工作区</small></span>' + icon('chevron') + '</button></div>' +
      '<p class="backup-note">隐私说明：Recall 不上传任何学习内容。清除浏览器数据、更换设备或浏览器前，请先导出备份。</p></div>')
  }

  function exportBackup() {
    const payload = { app: 'Recall', version: 1, exportedAt: new Date().toISOString(), data: state }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'recall-backup-' + localDay(new Date()) + '.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(function () { URL.revokeObjectURL(url) }, 1000)
    toast('完整备份已导出')
  }

  function validIso(value, fallback) {
    const time = Date.parse(value)
    return Number.isFinite(time) ? new Date(time).toISOString() : fallback
  }

  function normalizeImport(raw) {
    const source = raw && raw.data ? raw.data : raw
    if (!source || !Array.isArray(source.decks) || !Array.isArray(source.cards)) throw new Error('这不是有效的 Recall 备份文件')
    if (source.decks.length > 500 || source.cards.length > 10000 || (source.reviews || []).length > 100000) throw new Error('备份规模超出导入限制')
    const now = new Date().toISOString()
    const deckIds = new Set()
    const decks = source.decks.map(function (deck) {
      if (!deck || typeof deck.id !== 'string' || !deck.id || deckIds.has(deck.id) || typeof deck.name !== 'string' || !deck.name.trim()) throw new Error('备份中存在无效牌组')
      deckIds.add(deck.id)
      return { id: deck.id, name: deck.name.trim().slice(0, 60), description: typeof deck.description === 'string' ? deck.description.slice(0, 160) : '', color: DECK_COLORS.includes(deck.color) ? deck.color : DECK_COLORS[0], createdAt: validIso(deck.createdAt, now) }
    })
    const cardIds = new Set()
    const cards = source.cards.map(function (card) {
      if (!card || typeof card.id !== 'string' || !card.id || cardIds.has(card.id) || !deckIds.has(card.deckId) || typeof card.front !== 'string' || !card.front.trim() || typeof card.back !== 'string' || !card.back.trim()) throw new Error('备份中存在无效卡片')
      if (card.front.length > 4000 || card.back.length > 4000) throw new Error('卡片内容超出长度限制')
      cardIds.add(card.id)
      const createdAt = validIso(card.createdAt, now)
      const cardState = ['new', 'learning', 'review'].includes(card.state) ? card.state : 'new'
      return {
        id: card.id, deckId: card.deckId, front: card.front, back: card.back,
        createdAt: createdAt, updatedAt: validIso(card.updatedAt, createdAt), due: validIso(card.due, createdAt),
        state: cardState, ease: Math.min(3, Math.max(1.3, Number(card.ease) || 2.5)),
        interval: Math.max(0, Math.min(36500, Number(card.interval) || 0)),
        reps: Math.max(0, Math.floor(Number(card.reps) || 0)), lapses: Math.max(0, Math.floor(Number(card.lapses) || 0)),
        learningStep: Math.max(0, Math.floor(Number(card.learningStep) || 0)),
        lastReviewedAt: card.lastReviewedAt ? validIso(card.lastReviewedAt, null) : null
      }
    })
    const reviews = Array.isArray(source.reviews) ? source.reviews.filter(function (review) {
      return review && cardIds.has(review.cardId) && deckIds.has(review.deckId) && Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 4 && Number.isFinite(Date.parse(review.reviewedAt))
    }).map(function (review) {
      return {
        id: typeof review.id === 'string' ? review.id : uid('review'), cardId: review.cardId, deckId: review.deckId,
        rating: review.rating, reviewedAt: new Date(review.reviewedAt).toISOString(),
        previousState: ['new', 'learning', 'review'].includes(review.previousState) ? review.previousState : 'review',
        previousInterval: Math.max(0, Number(review.previousInterval) || 0), interval: Math.max(0, Number(review.interval) || 0),
        previousDue: validIso(review.previousDue, review.reviewedAt), due: validIso(review.due, review.reviewedAt)
      }
    }) : []
    return { version: 1, decks: decks, cards: cards, reviews: reviews, settings: { newPerDay: Math.min(100, Math.max(1, Number(source.settings && source.settings.newPerDay) || 20)) }, createdAt: validIso(source.createdAt, now), updatedAt: now }
  }

  function openImportConfirm(imported) {
    ui.pendingImport = imported
    openModal(modalHeader('备份可以恢复', '已验证文件结构，请选择恢复方式。') + '<div class="modal-body"><div class="backup-summary"><div class="backup-stat"><strong>' + imported.decks.length + '</strong><span>牌组</span></div><div class="backup-stat"><strong>' + imported.cards.length + '</strong><span>卡片</span></div><div class="backup-stat"><strong>' + imported.reviews.length + '</strong><span>复习记录</span></div></div>' +
      '<div class="import-options"><div class="import-option"><strong>合并到当前工作区</strong><p>保留现有内容，导入的牌组会获得新的标识，不会覆盖同名牌组。</p><button class="button secondary" data-action="import-merge">合并导入</button></div>' +
      '<div class="import-option"><strong>替换当前工作区</strong><p>删除当前浏览器中的全部 Recall 数据，再恢复此备份。建议先导出当前数据。</p><button class="button danger" data-action="import-replace">替换全部数据</button></div></div></div>')
  }

  function finishImport(mode) {
    const imported = ui.pendingImport
    if (!imported) return
    if (mode === 'replace') {
      state = clone(imported)
    } else {
      const deckIdMap = {}
      const cardIdMap = {}
      imported.decks.forEach(function (deck) {
        const next = clone(deck)
        deckIdMap[deck.id] = uid('deck')
        next.id = deckIdMap[deck.id]
        if (state.decks.some(function (item) { return item.name === next.name })) next.name = (next.name + ' · 导入').slice(0, 60)
        state.decks.push(next)
      })
      imported.cards.forEach(function (card) {
        const next = clone(card)
        cardIdMap[card.id] = uid('card')
        next.id = cardIdMap[card.id]
        next.deckId = deckIdMap[card.deckId]
        state.cards.push(next)
      })
      imported.reviews.forEach(function (review) {
        const next = clone(review)
        next.id = uid('review')
        next.cardId = cardIdMap[review.cardId]
        next.deckId = deckIdMap[review.deckId]
        state.reviews.push(next)
      })
    }
    ui.selectedDeck = 'all'
    ui.libraryDeck = 'all'
    ui.libraryStatus = 'all'
    ui.query = ''
    ui.session = null
    saveState()
    closeModal()
    render()
    toast(mode === 'replace' ? '已恢复整个工作区' : '备份已合并到当前工作区')
  }

  function closeSidebar() {
    document.body.classList.remove('sidebar-open')
    if (document.getElementById('modal').hidden) document.body.style.overflow = ''
  }

  function toggleSidebar() {
    const open = document.body.classList.toggle('sidebar-open')
    if (open) document.body.style.overflow = 'hidden'
    else if (document.getElementById('modal').hidden) document.body.style.overflow = ''
  }

  function navigate(view) {
    ui.view = view
    if (view !== 'today') ui.selectedDeck = 'all'
    closeSidebar()
    render()
    document.getElementById('view').focus({ preventScroll: true })
  }

  document.addEventListener('click', function (event) {
    const viewButton = event.target.closest('[data-view]')
    if (viewButton) {
      if (viewButton.dataset.view === 'today' && viewButton.classList.contains('nav-item')) ui.selectedDeck = 'all'
      navigate(viewButton.dataset.view)
      return
    }
    const deckButton = event.target.closest('[data-select-deck]')
    if (deckButton) {
      ui.selectedDeck = deckButton.dataset.selectDeck
      ui.session = null
      navigate('today')
      return
    }
    const ratingButton = event.target.closest('[data-rating]')
    if (ratingButton) {
      gradeCard(Number(ratingButton.dataset.rating))
      return
    }
    const button = event.target.closest('[data-action]')
    if (!button) return
    const action = button.dataset.action
    if (action === 'toggle-sidebar') toggleSidebar()
    else if (action === 'new-deck') openDeckEditor()
    else if (action === 'edit-deck') openDeckEditor(button.dataset.deckId)
    else if (action === 'delete-deck') openDeleteDeck(button.dataset.deckId)
    else if (action === 'confirm-delete-deck') {
      const id = button.dataset.deckId
      state.decks = state.decks.filter(function (deck) { return deck.id !== id })
      state.cards = state.cards.filter(function (card) { return card.deckId !== id })
      state.reviews = state.reviews.filter(function (review) { return review.deckId !== id })
      if (ui.selectedDeck === id) ui.selectedDeck = 'all'
      if (ui.libraryDeck === id) ui.libraryDeck = 'all'
      ui.session = null
      saveState()
      closeModal()
      render()
      toast('牌组及其学习记录已删除')
    } else if (action === 'new-card') openCardEditor()
    else if (action === 'edit-card') openCardEditor(button.dataset.cardId)
    else if (action === 'delete-card') openDeleteCard(button.dataset.cardId)
    else if (action === 'confirm-delete-card') {
      const id = button.dataset.cardId
      state.cards = state.cards.filter(function (card) { return card.id !== id })
      state.reviews = state.reviews.filter(function (review) { return review.cardId !== id })
      saveState()
      closeModal()
      render()
      toast('卡片已删除')
    } else if (action === 'start-review') startSession(button.dataset.deckId || 'all')
    else if (action === 'exit-session') { ui.session = null; render() }
    else if (action === 'finish-session') { ui.session = null; render() }
    else if (action === 'reveal') revealAnswer()
    else if (action === 'undo-review') undoReview()
    else if (action === 'manage-deck') { ui.libraryDeck = button.dataset.deckId; ui.libraryStatus = 'all'; ui.query = ''; navigate('library') }
    else if (action === 'clear-filters') { ui.libraryDeck = 'all'; ui.libraryStatus = 'all'; ui.query = ''; render() }
    else if (action === 'close-modal') closeModal()
    else if (action === 'backup') openBackup()
    else if (action === 'export-backup') exportBackup()
    else if (action === 'choose-import') document.getElementById('importFile').click()
    else if (action === 'import-merge') finishImport('merge')
    else if (action === 'import-replace') finishImport('replace')
  })

  document.addEventListener('submit', function (event) {
    event.preventDefault()
    const form = event.target
    if (form.id === 'deckForm') {
      const data = new FormData(form)
      const name = String(data.get('name') || '').trim()
      if (!name) return
      const id = form.dataset.deckId
      if (id) {
        const deck = getDeck(id)
        if (!deck) return
        deck.name = name
        deck.description = String(data.get('description') || '').trim()
        deck.color = String(data.get('color') || DECK_COLORS[0])
        toast('牌组信息已更新')
      } else {
        state.decks.push({ id: uid('deck'), name: name, description: String(data.get('description') || '').trim(), color: String(data.get('color') || DECK_COLORS[0]), createdAt: new Date().toISOString() })
        toast('新牌组已创建')
      }
      saveState()
      closeModal()
      render()
    } else if (form.id === 'cardForm') {
      const data = new FormData(form)
      const front = String(data.get('front') || '').trim()
      const back = String(data.get('back') || '').trim()
      const deckId = String(data.get('deckId') || '')
      if (!front || !back || !getDeck(deckId)) return
      const id = form.dataset.cardId
      if (id) {
        const card = getCard(id)
        if (!card) return
        const oldDeckId = card.deckId
        card.front = front
        card.back = back
        card.deckId = deckId
        card.updatedAt = new Date().toISOString()
        if (oldDeckId !== deckId) {
          state.reviews.forEach(function (review) { if (review.cardId === id) review.deckId = deckId })
        }
        toast('卡片已保存')
      } else {
        state.cards.push(Scheduler.createCard({ id: uid('card'), deckId: deckId, front: front, back: back }, new Date().toISOString()))
        toast('卡片已加入今日学习队列')
      }
      saveState()
      closeModal()
      render()
    }
  })

  document.addEventListener('input', function (event) {
    if (event.target.id === 'cardSearch') {
      ui.query = event.target.value
      updateLibraryResults()
    }
  })

  document.addEventListener('change', function (event) {
    if (event.target.id === 'libraryDeck') {
      ui.libraryDeck = event.target.value
      updateLibraryResults()
    } else if (event.target.id === 'libraryStatus') {
      ui.libraryStatus = event.target.value
      updateLibraryResults()
    }
  })

  document.getElementById('importFile').addEventListener('change', async function (event) {
    const file = event.target.files && event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast('备份文件不能超过 5 MB', true)
      return
    }
    try {
      const raw = JSON.parse(await file.text())
      openImportConfirm(normalizeImport(raw))
    } catch (error) {
      toast(error.message || '无法读取这个备份文件', true)
    }
  })

  document.addEventListener('keydown', function (event) {
    const modal = document.getElementById('modal')
    if (!modal.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeModal()
      } else if (event.key === 'Tab') {
        const focusable = Array.from(modal.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]')).filter(function (element) { return element.offsetParent !== null })
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
      return
    }
    if (event.key === 'Escape' && document.body.classList.contains('sidebar-open')) {
      closeSidebar()
      return
    }
    const editing = /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable
    if (editing) return
    if (ui.view === 'library' && (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'))) {
      event.preventDefault()
      document.getElementById('cardSearch').focus()
      return
    }
    if (!ui.session || ui.view !== 'today') return
    if (event.code === 'Space' && !ui.session.revealed) {
      event.preventDefault()
      revealAnswer()
    } else if (/^[1-4]$/.test(event.key) && ui.session.revealed) {
      event.preventDefault()
      gradeCard(Number(event.key))
    } else if (event.key.toLowerCase() === 'u' && ui.session.history.length) {
      event.preventDefault()
      undoReview()
    }
  })

  document.querySelectorAll('[data-icon]').forEach(function (element) {
    element.innerHTML = icon(element.dataset.icon)
  })
  render()
  if (loadWarning) toast('本地数据无法读取，已显示示例内容；请先恢复备份', true)
})()
