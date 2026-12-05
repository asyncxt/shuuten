/* theme.js —— 全站白天 / 夜间模式（2026-12-03 补）
 *
 * 放在 <head> 里同步执行：先把 data-theme 设上，页面渲染出来就是对的颜色，
 * 不会先闪一下深色再变白。
 * 选择记在 localStorage 的 ustc-love-theme（和 ai.html 用同一个 key，
 * 所以在任意一页切换，其它页都跟着变）。
 */
(function () {
  var KEY = 'ustc-love-theme';
  var root = document.documentElement;

  function stored() {
    try {
      var v = localStorage.getItem(KEY) || '';
      if (v === 'light' || v === 'dark') return v;
    } catch (e) { /* 隐私模式 */ }
    return '';
  }

  function systemTheme() {
    try {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    } catch (e) { return 'dark'; }
  }

  function apply(t) {
    var light = t === 'light';
    root.setAttribute('data-theme', light ? 'light' : 'dark');
    var btn = document.getElementById('btn-theme');
    if (btn) {
      btn.textContent = light ? '☾ 夜间' : '☀ 白天';
      btn.setAttribute('aria-pressed', light ? 'true' : 'false');
      btn.setAttribute('title', light ? '切到夜间模式' : '切到白天模式');
    }
  }

  // 尽早设上（此时 <body> 还没解析，先作用于 <html>）
  apply(stored() || systemTheme());
  // 用户没主动选过时，跟着系统变
  try {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
      if (!stored()) apply(e.matches ? 'light' : 'dark');
    });
  } catch (e) { /* 老浏览器忽略 */ }

  function mount() {
    if (document.getElementById('btn-theme')) return;
    // 放在页头：有 header.site 就塞进它的 .inner/.eyebrow，没有就放 body 顶部
    var host = document.querySelector('header.site .eyebrow') || document.querySelector('header.site .inner') || document.querySelector('header.site');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-theme';
    btn.className = 'theme-toggle';
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) { /* 隐私模式忽略 */ }
    });
    if (host) {
      host.appendChild(btn);
    } else {
      btn.style.position = 'fixed';
      btn.style.top = '10px';
      btn.style.right = '12px';
      btn.style.zIndex = '60';
      (document.body || root).appendChild(btn);
    }
    apply(stored() || systemTheme());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
