'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const scheduler = require('../js/scheduler.js');

const NOW = '2026-01-01T00:00:00.000Z';
const LATER = '2026-01-02T00:00:00.000Z';
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

function after(start, minutes) {
  return new Date(Date.parse(start) + minutes * MINUTE).toISOString();
}

function card(overrides) {
  return Object.assign(scheduler.createCard({
    id: 'card-1',
    deckId: 'deck-1',
    front: '正面',
    back: '背面'
  }, NOW), overrides);
}

function reviewCard(overrides) {
  return card(Object.assign({
    state: 'review',
    interval: 10,
    reps: 7,
    lapses: 2,
    due: NOW
  }, overrides));
}

test('普通 script 加载暴露 window.RecallScheduler', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/scheduler.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox);
  assert.strictEqual(typeof sandbox.window.RecallScheduler.createCard, 'function');
  assert.strictEqual(typeof sandbox.window.RecallScheduler.schedule, 'function');
  assert.strictEqual(typeof sandbox.window.RecallScheduler.preview, 'function');
  assert.strictEqual(typeof sandbox.window.RecallScheduler.isDue, 'function');
  assert.strictEqual(typeof sandbox.window.RecallScheduler.status, 'function');
});

test('createCard 创建完整新卡并使用 ISO 时间', () => {
  assert.deepStrictEqual(card(), {
    id: 'card-1',
    deckId: 'deck-1',
    front: '正面',
    back: '背面',
    createdAt: NOW,
    updatedAt: NOW,
    due: NOW,
    state: 'new',
    ease: 2.5,
    interval: 0,
    reps: 0,
    lapses: 0,
    learningStep: 0,
    lastReviewedAt: null
  });
  assert.strictEqual(scheduler.createCard({ id: 1 }, new Date(NOW)).due, NOW);
});

test('新卡 Again 进入 learning，1 分钟后到期并降低 ease', () => {
  const original = card();
  const result = scheduler.schedule(original, 1, NOW);
  assert.strictEqual(result.card.state, 'learning');
  assert.strictEqual(result.card.due, after(NOW, 1));
  assert.strictEqual(result.card.learningStep, 0);
  assert.strictEqual(result.card.ease, 2.3);
  assert.strictEqual(result.card.interval, 0);
  assert.strictEqual(result.card.reps, 1);
  assert.strictEqual(result.card.lapses, 0);
  assert.strictEqual(result.card.lastReviewedAt, NOW);
  assert.deepStrictEqual(result.review, {
    cardId: 'card-1',
    deckId: 'deck-1',
    rating: 1,
    reviewedAt: NOW,
    previousState: 'new',
    previousInterval: 0,
    interval: 0,
    previousDue: NOW,
    due: after(NOW, 1)
  });
});

test('新卡 Hard 进入 learning step1，10 分钟后到期', () => {
  const result = scheduler.schedule(card(), 2, NOW).card;
  assert.strictEqual(result.state, 'learning');
  assert.strictEqual(result.due, after(NOW, 10));
  assert.strictEqual(result.learningStep, 1);
  assert.strictEqual(result.ease, 2.5);
  assert.strictEqual(result.interval, 0);
});

test('新卡 Good 进入 review，间隔 1 天', () => {
  const result = scheduler.schedule(card(), 3, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 1);
  assert.strictEqual(result.due, after(NOW, DAY / MINUTE));
  assert.strictEqual(result.ease, 2.5);
});

test('新卡 Easy 进入 review，间隔 4 天并提高 ease', () => {
  const result = scheduler.schedule(card(), 4, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 4);
  assert.strictEqual(result.due, after(NOW, 4 * DAY / MINUTE));
  assert.strictEqual(result.ease, 2.65);
});

test('learning Again 回到 step0，10 分钟后到期且不记 lapse', () => {
  const result = scheduler.schedule(card({ state: 'learning', learningStep: 1 }), 1, NOW).card;
  assert.strictEqual(result.state, 'learning');
  assert.strictEqual(result.learningStep, 0);
  assert.strictEqual(result.due, after(NOW, 10));
  assert.strictEqual(result.ease, 2.3);
  assert.strictEqual(result.lapses, 0);
});

test('learning Hard 保持学习状态并在 10 分钟后到期', () => {
  const result = scheduler.schedule(card({ state: 'learning', learningStep: 1 }), 2, NOW).card;
  assert.strictEqual(result.state, 'learning');
  assert.strictEqual(result.learningStep, 1);
  assert.strictEqual(result.interval, 0);
  assert.strictEqual(result.due, after(NOW, 10));
});

test('learning Good 毕业为 1 天 review', () => {
  const result = scheduler.schedule(card({ state: 'learning' }), 3, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 1);
  assert.strictEqual(result.due, after(NOW, DAY / MINUTE));
});

test('learning Easy 毕业为 4 天 review 并提高 ease', () => {
  const result = scheduler.schedule(card({ state: 'learning' }), 4, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 4);
  assert.strictEqual(result.ease, 2.65);
  assert.strictEqual(result.due, after(NOW, 4 * DAY / MINUTE));
});

test('review Again 形成 lapse 并进入 10 分钟重学', () => {
  const original = reviewCard();
  const result = scheduler.schedule(original, 1, LATER);
  assert.strictEqual(result.card.state, 'learning');
  assert.strictEqual(result.card.interval, 0);
  assert.strictEqual(result.card.learningStep, 0);
  assert.strictEqual(result.card.lapses, 3);
  assert.strictEqual(result.card.reps, 8);
  assert.strictEqual(result.card.ease, 2.3);
  assert.strictEqual(result.card.due, after(LATER, 10));
  assert.strictEqual(result.card.lastReviewedAt, LATER);
  assert.strictEqual(result.card.updatedAt, LATER);
  assert.deepStrictEqual(result.review, {
    cardId: 'card-1',
    deckId: 'deck-1',
    rating: 1,
    reviewedAt: LATER,
    previousState: 'review',
    previousInterval: 10,
    interval: 0,
    previousDue: NOW,
    due: after(LATER, 10)
  });
});

test('review Hard 使用 1.2 倍间隔并降低 ease', () => {
  const result = scheduler.schedule(reviewCard(), 2, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 12);
  assert.strictEqual(result.ease, 2.35);
  assert.strictEqual(result.lapses, 2);
  assert.strictEqual(result.due, after(NOW, 12 * DAY / MINUTE));
});

test('review Good 使用旧间隔乘 ease', () => {
  const result = scheduler.schedule(reviewCard(), 3, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 25);
  assert.strictEqual(result.ease, 2.5);
  assert.strictEqual(result.due, after(NOW, 25 * DAY / MINUTE));
});

test('review Easy 使用 ease 与 1.3 倍奖励并提高 ease', () => {
  const result = scheduler.schedule(reviewCard(), 4, NOW).card;
  assert.strictEqual(result.state, 'review');
  assert.strictEqual(result.interval, 33);
  assert.strictEqual(result.ease, 2.65);
  assert.strictEqual(result.due, after(NOW, 33 * DAY / MINUTE));
});

test('异常 0 review 间隔仍保证基本间隔', () => {
  const zero = reviewCard({ interval: 0 });
  assert.strictEqual(scheduler.schedule(zero, 2, NOW).card.interval, 1);
  assert.strictEqual(scheduler.schedule(zero, 3, NOW).card.interval, 1);
  const easy = scheduler.schedule(zero, 4, NOW).card;
  assert.strictEqual(easy.interval, 4);
  assert.strictEqual(easy.due, after(NOW, 4 * DAY / MINUTE));
});

test('ease 始终限制在 1.3 到 3.0', () => {
  const low = scheduler.schedule(reviewCard({ ease: 1.3 }), 1, NOW).card;
  const high = scheduler.schedule(reviewCard({ ease: 3.0 }), 4, NOW).card;
  assert.strictEqual(low.ease, 1.3);
  assert.strictEqual(high.ease, 3.0);
});

test('schedule 是纯函数且不修改输入卡片', () => {
  const original = reviewCard();
  const snapshot = JSON.parse(JSON.stringify(original));
  const result = scheduler.schedule(original, 3, LATER);
  assert.deepStrictEqual(original, snapshot);
  assert.notStrictEqual(result.card, original);
  assert.strictEqual(original.due, NOW);
  assert.strictEqual(original.reps, 7);
});

test('schedule 拒绝所有非法评分', () => {
  const original = card();
  [0, 5, -1, 1.5, '3', null, undefined, NaN].forEach(rating => {
    assert.throws(() => scheduler.schedule(original, rating, NOW), RangeError);
  });
  assert.strictEqual(original.reps, 0);
});

test('isDue 对 new 始终可学习，对其他状态比较 due', () => {
  const future = after(NOW, 10);
  assert.strictEqual(scheduler.isDue(card({ due: future }), NOW), true);
  assert.strictEqual(scheduler.isDue(card({ state: 'learning', due: future }), NOW), false);
  assert.strictEqual(scheduler.isDue(card({ state: 'learning', due: future }), future), true);
  assert.strictEqual(scheduler.isDue(card({ state: 'review', due: NOW }), LATER), true);
  assert.strictEqual(scheduler.isDue(card({ state: 'review', due: future }), NOW), false);
});

test('status 保留 new 优先并将到期学习或复习卡标为 due', () => {
  const future = after(NOW, 10);
  assert.strictEqual(scheduler.status(card({ due: future }), LATER), 'new');
  assert.strictEqual(scheduler.status(card({ state: 'learning', due: future }), NOW), 'learning');
  assert.strictEqual(scheduler.status(card({ state: 'learning', due: future }), future), 'due');
  assert.strictEqual(scheduler.status(card({ state: 'review', due: future }), NOW), 'review');
  assert.strictEqual(scheduler.status(card({ state: 'review', due: NOW }), LATER), 'due');
});

test('新卡 preview 恰好按 1 到 4 返回分钟和中文标签', () => {
  const original = card();
  const snapshot = JSON.parse(JSON.stringify(original));
  assert.deepStrictEqual(scheduler.preview(original, NOW), [
    { rating: 1, label: '1分钟', minutes: 1 },
    { rating: 2, label: '10分钟', minutes: 10 },
    { rating: 3, label: '1天', minutes: DAY / MINUTE },
    { rating: 4, label: '4天', minutes: 4 * DAY / MINUTE }
  ]);
  assert.deepStrictEqual(original, snapshot);
});

test('learning preview 使用 10 分钟重学及毕业间隔', () => {
  assert.deepStrictEqual(scheduler.preview(card({ state: 'learning' }), NOW), [
    { rating: 1, label: '10分钟', minutes: 10 },
    { rating: 2, label: '10分钟', minutes: 10 },
    { rating: 3, label: '1天', minutes: DAY / MINUTE },
    { rating: 4, label: '4天', minutes: 4 * DAY / MINUTE }
  ]);
});

test('review preview 反映各评分计算后的间隔', () => {
  assert.deepStrictEqual(scheduler.preview(reviewCard(), NOW), [
    { rating: 1, label: '10分钟', minutes: 10 },
    { rating: 2, label: '12天', minutes: 12 * DAY / MINUTE },
    { rating: 3, label: '25天', minutes: 25 * DAY / MINUTE },
    { rating: 4, label: '33天', minutes: 33 * DAY / MINUTE }
  ]);
});

console.log(`\n${passed} tests passed`);
