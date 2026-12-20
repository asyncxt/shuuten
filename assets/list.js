/* 列表渲染：主页列出所有目录，文件夹页列出该合集里的条目。
   数据仍然来自 sites.js，改站点只动那一处。 */
;(function () {
  'use strict'

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const listEl = document.getElementById('list')
  if (!listEl) return

  const sites = window.SITES || []
  const mode = listEl.dataset.mode || 'home'

  function addRow(href, name, author) {
    const a = document.createElement('a')
    a.className = 'row'
    a.href = href
    a.innerHTML = '<span class="ico"></span><span class="dir">' + esc(name) + '</span>' +
      (author ? '<span class="by">作者：' + esc(author) + '</span>' : '')
    listEl.appendChild(a)
  }

  if (mode === 'home') {
    // 从 href 的第一段取目录名，去重后按出现顺序列出
    const seen = {}
    let count = 0
    for (const c of sites) {
      for (const e of c.entries || []) {
        const href = e.href || ''
        const dir = href.split('/')[0]
        if (!dir || dir === href || seen[dir]) continue
        seen[dir] = true
        addRow(dir + '/', dir + '/')
        count += 1
      }
    }
    if (!count) listEl.innerHTML = '<div class="empty">没有目录。</div>'
  } else {
    const id = listEl.dataset.collection
    const root = listEl.dataset.root || ''
    const c = sites.find((x) => x.id === id)

    // 除主页外，第一栏固定是返回上级
    addRow('../', '../')

    if (!c) {
      const empty = document.createElement('div')
      empty.className = 'empty'
      empty.textContent = '找不到这个合集。'
      listEl.appendChild(empty)
      return
    }

    for (const e of c.entries || []) {
      let href = e.href || ''
      if (root && href.indexOf(root) === 0) href = href.slice(root.length)
      if (href.slice(-'index.html'.length) === 'index.html') href = href.slice(0, -'index.html'.length)
      addRow(href, e.label || href, e.author)
    }
  }
})()
