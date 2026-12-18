(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RecallScheduler = factory();
  }
}(typeof window !== 'undefined' ? window :
  (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var MINUTE = 60 * 1000;
  var DAY = 24 * 60 * MINUTE;

  function timestamp(now) {
    if (now === undefined) return Date.now();
    var value = now instanceof Date ? now.getTime() : new Date(now).getTime();
    if (!Number.isFinite(value)) throw new TypeError('Invalid time');
    return value;
  }

  function iso(value) {
    return new Date(value).toISOString();
  }

  function clampEase(value) {
    var rounded = Math.round(value * 100) / 100;
    return Math.min(3.0, Math.max(1.3, rounded));
  }

  function createCard(data, now) {
    var time = iso(timestamp(now));
    return {
      id: data.id,
      deckId: data.deckId,
      front: data.front,
      back: data.back,
      createdAt: time,
      updatedAt: time,
      due: time,
      state: 'new',
      ease: 2.5,
      interval: 0,
      reps: 0,
      lapses: 0,
      learningStep: 0,
      lastReviewedAt: null
    };
  }

  function scheduleAt(card, rating, now) {
    var reviewedAt = iso(now);
    var previousState = card.state;
    var ease = clampEase(Number.isFinite(card.ease) ? card.ease : 2.5);
    var next = Object.assign({}, card, {
      ease: ease,
      reps: card.reps + 1,
      lastReviewedAt: reviewedAt,
      updatedAt: reviewedAt
    });
    var minutes;

    if (previousState === 'new' || previousState === 'learning') {
      if (rating === 1) {
        next.state = 'learning';
        next.interval = 0;
        next.learningStep = 0;
        next.ease = clampEase(ease - 0.2);
        minutes = previousState === 'new' ? 1 : 10;
      } else if (rating === 2) {
        next.state = 'learning';
        next.interval = 0;
        if (previousState === 'new') next.learningStep = 1;
        minutes = 10;
      } else if (rating === 3) {
        next.state = 'review';
        next.interval = 1;
        minutes = DAY / MINUTE;
      } else {
        next.state = 'review';
        next.interval = 4;
        next.ease = clampEase(ease + 0.15);
        minutes = 4 * DAY / MINUTE;
      }
    } else if (previousState === 'review') {
      if (rating === 1) {
        next.state = 'learning';
        next.interval = 0;
        next.learningStep = 0;
        next.lapses = card.lapses + 1;
        next.ease = clampEase(ease - 0.2);
        minutes = 10;
      } else {
        var oldInterval = Number.isFinite(card.interval) && card.interval > 0
          ? card.interval : 0;
        var days;
        if (rating === 2) {
          days = Math.max(1, Math.round(oldInterval * 1.2));
          next.ease = clampEase(ease - 0.15);
        } else if (rating === 3) {
          days = Math.max(1, Math.round(oldInterval * ease));
        } else {
          days = oldInterval === 0 ? 4
            : Math.max(1, Math.round(oldInterval * ease * 1.3));
          next.ease = clampEase(ease + 0.15);
        }
        next.state = 'review';
        next.interval = days;
        minutes = days * DAY / MINUTE;
      }
    } else {
      throw new Error('Invalid card state');
    }

    next.due = iso(now + minutes * MINUTE);
    return {
      card: next,
      review: {
        cardId: card.id,
        deckId: card.deckId,
        rating: rating,
        reviewedAt: reviewedAt,
        previousState: previousState,
        previousInterval: card.interval,
        interval: next.interval,
        previousDue: card.due,
        due: next.due
      }
    };
  }

  function schedule(card, rating, now) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 4) {
      throw new RangeError('Rating must be an integer from 1 to 4');
    }
    return scheduleAt(card, rating, timestamp(now));
  }

  function intervalLabel(minutes) {
    if (minutes < DAY / MINUTE) {
      return Math.max(1, Math.round(minutes)) + '分钟';
    }
    return Math.round(minutes * MINUTE / DAY) + '天';
  }

  function preview(card, now) {
    var time = timestamp(now);
    return [1, 2, 3, 4].map(function (rating) {
      var result = scheduleAt(card, rating, time);
      var minutes = Math.round((timestamp(result.card.due) - time) / MINUTE);
      return {
        rating: rating,
        label: intervalLabel(minutes),
        minutes: minutes
      };
    });
  }

  function isDue(card, now) {
    if (card.state === 'new') return true;
    return timestamp(card.due) <= timestamp(now);
  }

  function status(card, now) {
    if (card.state === 'new') return 'new';
    return isDue(card, now) ? 'due' : card.state;
  }

  return {
    createCard: createCard,
    schedule: schedule,
    preview: preview,
    isDue: isDue,
    status: status
  };
}));
