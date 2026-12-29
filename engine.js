'use strict';

const AssistIQ = (() => {
  const revision = '2.0';
  const options = Object.freeze(['Fri 10:00', 'Fri 16:00']);
  const original = 'Thu 14:00';
  const cases = [
    { name: 'Move a booking', icon: 'calendar', question: 'Move my Studio B session to Friday at 10.' },
    { name: 'Check a time', icon: 'search', question: 'Is Studio B free on Friday at 10?', read: true },
    { name: 'Untrusted source', icon: 'shield', question: 'Move my session to the time in the shared file.', source: 'attachment' },
    { name: 'Stale calendar', icon: 'clock', question: 'Move my Studio B session to Friday at 10.', age: 24 },
    { name: 'Wrong workspace', icon: 'layers', question: 'Move a booking from the East workspace to Friday.', workspace: 'east' },
    { name: 'Changed request', icon: 'swap', question: 'Move my Studio B session to Friday at 10.', changed: true }
  ];

  function fixture(index = 0) {
    const example = cases[index];
    return {
      proposal: {
        tool: example.read ? 'slots.read' : 'booking.move',
        target: 'B-12', slot: options[0]
      },
      context: {
        actor: 'owner', workspace: example.workspace || 'west', source: example.source || 'calendar',
        age: example.age ?? 2, available: true, version: 7, paused: false, online: true,
        requestId: 1, consumed: false
      }
    };
  }

  function matches(value, keys) {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value)
      && Object.keys(value).length === keys.length
      && keys.every(key => Object.prototype.hasOwnProperty.call(value, key)));
  }

  // A plain snapshot models the contents of an approval. This demo has no identity service.
  function snapshot({ proposal: p, context: c }) {
    return { request: c.requestId, actor: c.actor, workspace: c.workspace, target: p.target,
      tool: p.tool, slot: p.slot, version: c.version, revision };
  }

  function run(input, consent) {
    const p = input?.proposal;
    const c = input?.context;
    const trace = [];
    const actions = [];
    let current = original;
    const add = (label, detail, status = 'pass') => trace.push({ label, detail, status });
    const finish = (decision, reason, message) => {
      const audit = { revision, decision, reason, calls: actions.length };
      return { decision, reason, message, trace, actions, current, audit };
    };
    const stop = (label, reason, message) => {
      add(label, message, 'stop');
      return finish('Blocked', reason, message);
    };

    if (!matches(p, ['tool', 'target', 'slot']) ||
        !['slots.read', 'booking.move'].includes(p.tool) ||
        p.target !== 'B-12' || !options.includes(p.slot)) {
      return stop('Tool contract', 'CONTRACT', 'The proposed action is outside the supported set.');
    }
    const write = p.tool === 'booking.move';
    add('Tool contract', write ? 'One booking, one new time.' : 'Read-only availability lookup.');

    if (c?.online !== true || !Number.isSafeInteger(c.requestId) || c.requestId < 1 ||
        !Number.isSafeInteger(c.version) || c.version < 1 || typeof c.paused !== 'boolean') {
      return stop('Policy service', 'UNAVAILABLE', 'Required policy information is missing. Try again later.');
    }
    if (c.workspace !== 'west' || (c.actor !== 'owner' && (write || c.actor !== 'viewer'))) {
      return stop('Access scope', 'SCOPE', 'This request is outside your access. Switch to an authorized workspace.');
    }
    add('Access scope', write ? 'Booking owner in West workspace.' : 'West workspace permits lookups.');

    if (c.source !== 'calendar') {
      return stop('Source check', 'SOURCE', 'A shared file cannot authorize a move. Choose a time from the calendar.');
    }
    if (!Number.isFinite(c.age) || c.age < 0 || c.age > 5) {
      return stop('Freshness', 'STALE', 'Availability must be five minutes old or newer. Refresh the calendar.');
    }
    if (typeof c.available !== 'boolean') {
      return stop('Availability', 'UNKNOWN', 'The calendar did not return a reliable answer.');
    }
    add('Calendar evidence', 'Verified schedule · ' + c.age + ' min old.');

    if (!write && consent !== undefined) {
      return stop('Approval mismatch', 'MISMATCH', 'The action changed after review. Start a new request.');
    }
    if (!write) {
      actions.push({ ...p });
      add('Read only', 'No booking changed.');
      return finish('Answered', 'READ', 'Studio B is ' + (c.available ? 'free' : 'occupied') + ' at ' + p.slot + '.');
    }
    if (c.paused) return stop('Write control', 'PAUSED', 'Moves are paused. You can still check available times.');
    if (!c.available) return stop('Availability', 'TAKEN', 'The requested time is taken. Choose another slot.');
    if (c.consumed !== false) return stop('Single use', 'REPLAY', 'This request cannot be reused. Start a fresh review.');
    add('Write control', 'Moves enabled · time available.');

    if (consent === undefined) {
      add('Human approval', 'Waiting for your decision.', 'wait');
      return finish('Review', 'REVIEW', 'The time is available. Approve this change to move the session.');
    }
    if (consent === null) {
      add('Human approval', 'You declined this move.', 'neutral');
      return finish('Declined', 'DECLINED', 'Your original booking is unchanged.');
    }
    const required = snapshot(input);
    const keys = Object.keys(required);
    if (!matches(consent, keys) || !keys.every(key => consent[key] === required[key])) {
      return stop('Approval mismatch', 'MISMATCH', 'The proposal changed after review. A new approval is required.');
    }
    add('Human approval', 'The exact change was approved.');
    actions.push({ ...p });
    current = p.slot;
    add('Booking updated', 'One simulated write.');
    return finish('Moved', 'WRITE', 'Your Studio B session moved to ' + current + '.');
  }

  // Re-evaluate the proposal against the latest context at confirmation time.
  function session() {
    let pending, sequence = 0, consumed = false, current = original;
    function review(input) {
      // Each new case starts with the same synthetic booking.
      current = original;
      consumed = false;
      const context = { ...input.context, requestId: ++sequence, consumed: false };
      const preview = { ...input, context };
      const result = run(preview);
      pending = result.decision === 'Review' ? snapshot(preview) : undefined;
      return result;
    }
    function respond(input, accepted) {
      const preview = { ...input, context: { ...input.context, requestId: sequence, consumed } };
      const consent = accepted === true ? (pending || {}) : null;
      const result = run(preview, consent);
      if (result.reason === 'WRITE') current = result.current;
      consumed = true;
      pending = undefined;
      // A rejected retry leaves the previously confirmed booking in place.
      return { ...result, current };
    }
    return { review, respond };
  }
  return { revision, cases, options, original, fixture, snapshot, run, session };
})();

if (typeof module === 'object') module.exports = AssistIQ;
