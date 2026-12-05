/**
 * 静态模式（github.io 用）
 *
 * 页面本身是纯静态的，没有后端。这个脚本做两件事：
 *   1. 拦下 /api/questionnaire/* 和 /api/survey/start，用仓库里的 bundle-aigal.json 顶上
 *   2. 拦下提交接口，把答案直接写进 Supabase（只有插入权限，没有读取权限）
 *
 * 不再依赖隧道，也不再依赖任何人的电脑开着。
 */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://uoundrhzlqdsgslrfnks.supabase.co';
  var SUPABASE_KEY = 'sb_publishable__0L9jcfFKmTK-XjI5qZFzA_Lakv9gJY';
  var TABLE = 'survey_submissions';
  var BUNDLE_URL = './bundle-aigal.json'; // 兼容老代码，实际按 key 拼

  // 本地跑（127.0.0.1 / localhost）时完全不启用：那是有真后端的，别让这个壳子拦了真实接口。
  if (/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname)) {
    console.info('[静态模式] 本地环境，跳过');
    return;
  }

  var realFetch = window.fetch ? window.fetch.bind(window) : null;

  function jsonResponse(data, status) {
    return new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function deviceHash() {
    try {
      var id = localStorage.getItem('neko-device-id') || '';
      if (!id) return null;
      var h = 0;
      for (var i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) | 0;
      return 'd' + (h >>> 0).toString(36);
    } catch (e) {
      return null;
    }
  }

  function surveyKeyFrom(pathname) {
    var parts = pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || 'aigal';
  }

  async function submit(pathname, init) {
    var payload = {};
    try {
      payload = JSON.parse((init && init.body) || '{}');
    } catch (e) {
      return jsonResponse({ ok: false, error: { message: '提交内容不是合法 JSON' } }, 400);
    }
    var row = {
      id: newId(),
      questionnaire_key: surveyKeyFrom(pathname),
      questionnaire_version: payload.questionnaireVersion || 'unknown',
      source: payload.source || 'static',
      answers: payload.answers || [],
      consent: payload.consent || null,
      total_duration_ms: payload.totalDurationMs || null,
      device_hash: deviceHash(),
    };
    var res = await realFetch(SUPABASE_URL + '/rest/v1/' + TABLE, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        'content-type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      var detail = '';
      try { detail = (await res.text()).slice(0, 200); } catch (e) { /* ignore */ }
      return jsonResponse(
        { ok: false, error: { message: '写入失败 HTTP ' + res.status + (detail ? '：' + detail : '') } },
        res.status
      );
    }
    var now = new Date();
    return jsonResponse({
      ok: true,
      data: {
        submissionId: row.id,
        submittedAt: now.toLocaleString('zh-CN'),
        message: '已收到（静态模式，答案已存进数据库）',
        qualityScore: 1,
        isValid: true,
        qualityReasons: [],
        openTextQueuedForReview: false,
        sampleNote: '这份问卷现在跑在 GitHub Pages 上，答案直接写入数据库，没有中间服务。',
      },
    });
  }

  window.fetch = async function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var parsed;
    try {
      parsed = new URL(url, location.href);
    } catch (e) {
      return realFetch(input, init);
    }
    if (parsed.origin !== location.origin || !parsed.pathname.startsWith('/api/')) {
      return realFetch(input, init);
    }
    if (parsed.pathname.indexOf('/api/questionnaire/') === 0) {
      var key = parsed.pathname.split('/').filter(Boolean).pop() || 'aigal';
      var bundleRes = await realFetch('./bundle-' + key + '.json', { cache: 'no-store' });
      if (!bundleRes.ok) return jsonResponse({ ok: false, error: { message: '题目数据读取失败：' + key } }, 500);
      return jsonResponse(await bundleRes.json());
    }
    if (parsed.pathname === '/api/survey/start') {
      return jsonResponse({ ok: true, data: { startToken: 'static-mode' } });
    }
    if (parsed.pathname === '/api/stats/overview') {
      var ov = await realFetch('./stats-data/overview.json', { cache: 'no-store' });
      if (!ov.ok) return jsonResponse({ ok: false, error: { message: '统计数据还没生成' } }, 503);
      return jsonResponse(await ov.json());
    }
    if (parsed.pathname === '/api/stats/by-version') {
      var ver = parsed.searchParams.get('version') || '';
      var vr = await realFetch('./stats-data/version-' + encodeURIComponent(ver) + '.json', { cache: 'no-store' });
      if (!vr.ok) return jsonResponse({ ok: false, error: { message: '这个版本还没有统计数据：' + ver } }, 404);
      return jsonResponse(await vr.json());
    }
    if (parsed.pathname.indexOf('/api/survey/submissions/') === 0) {
      if ((init && init.method || 'GET').toUpperCase() !== 'POST') {
        return jsonResponse({ ok: false, error: { message: '方法不允许' } }, 405);
      }
      return submit(parsed.pathname, init);
    }
    return jsonResponse({ ok: false, error: { message: '静态模式没有这个接口' } }, 404);
  };

  console.info('[静态模式] 问卷页不依赖后端，提交直接写数据库');
})();
