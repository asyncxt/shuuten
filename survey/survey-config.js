/**
 * 页面运行期配置。
 *
 * ⚠️ 这是【传统脚本】，不是 ES 模块 —— 这一点是硬要求，不能改回 export。
 *
 * 原因（实测报错，来自浏览器控制台）：
 *   Access to script at 'file:///…/survey-config.js' from origin 'null'
 *   has been blocked by CORS policy: Cross origin requests are only supported
 *   for protocol schemes: chrome-extension, …, edge, http, https, isolated-app
 *
 * 浏览器不允许 file:// 页面加载 ES 模块：`<script type="module">` 里的 import
 * 会被当成跨域请求直接拦掉，页面连配置都拿不到，于是白屏。
 * 传统脚本（无 type 属性）不受这个限制，所以这里把配置挂到全局变量上。
 *
 * 页面用法（顺序不能反）：
 *   <script src="./survey-config.js"></script>
 *   <script> ... 直接用 window.SURVEY_CONFIG ... </script>
 *
 * 要同时支持两种打开方式：
 *   1. http://127.0.0.1:8787/survey   → 与服务端同源，接口用相对路径
 *   2. file:///…/survey.html          → 同源是本地磁盘，接口必须显式指向本地服务
 *
 * 想要别的接口地址可以用 ?api=http://192.168.1.5:8787 覆盖（例如让手机连电脑）。
 */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);

  // 本地服务默认端口，与根目录 site.config.json 的 defaultPort 保持一致
  var DEFAULT_PORT = 8787;
  var LOCAL_SERVER = 'http://127.0.0.1:' + DEFAULT_PORT;

  function resolveApiBase() {
    var override = params.get('api');
    if (override) return override;
    // http/https 打开的页面与服务端同源（服务端自己托管静态页）
    if (/^https?:$/.test(location.protocol)) return '';
    // file:// 打开的页面必须显式指向本地服务
    return LOCAL_SERVER;
  }

  window.SURVEY_CONFIG = {
    /** 接口地址前缀。空串 = 同源（http 打开时） */
    apiBase: resolveApiBase(),
    defaultPort: DEFAULT_PORT,
    localServer: LOCAL_SERVER,
    /** 是否处于「本地文件」模式，页面据此把提示文案写得更具体 */
    isLocalFile: location.protocol === 'file:',
    /** 服务端 URL 前缀，用于在错误提示里给出「换这个地址打开」 */
    servedBase: (function () {
      // 静态托管（github.io 之类）时，页面自己和「服务端」在同一个目录里
      if (/^https?:$/.test(location.protocol) && !/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) {
        return location.origin + location.pathname.replace(/\/[^/]*$/, '');
      }
      return LOCAL_SERVER;
    })(),
    /** 接口请求超时（毫秒）。测试脚本会调小它，所以做成可配置 */
    requestTimeoutMs: 6000,
  };

  /** 简短别名，页面里读起来顺一点 */
  window.CONFIG = window.SURVEY_CONFIG;
})();
