'use strict';

(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const paths = {
    calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 8h3m2 0h3',
    search: 'M16 16l5 5M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0',
    shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM9 11l2 2 4-4',
    clock: 'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M12 7v5l4 2',
    layers: 'm2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
    swap: 'M4 8h16l-4-4M20 16H4l4 4',
    right: 'M4 12h16m-6-6 6 6-6 6',
    reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    check: 'm5 12 5 5L20 7',
    x: 'm6 6 12 12M6 18 18 6',
    play: 'M6 4v16l13-8Z',
    log: 'M5 3h14v18H5ZM9 8h6m-6 4h6m-6 4h3',
    download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
  all('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
  const { cases, fixture, options, original, revision } = AssistIQ;
  const session = AssistIQ.session();
  const log = [];
  let active = 0, paused = false, inspector = 'trace', request, result;
  const pad = i => String(i).padStart(2, '0');

  function page(name) {
    all('main > section').forEach(section => section.hidden = section.id !== name);
    all('[data-page]').forEach(button => {
      if (button.dataset.page === name) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (name === 'evaluations' && !report) runTests(false);
    $('#' + name + ' h1').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  all('[data-page]').forEach(button => button.onclick = () => page(button.dataset.page));
  $('#cases').innerHTML = cases.map((c, i) =>
    '<button data-case="' + i + '">' + icon(c.icon) + c.name + '</button>').join('');
  $('#casePicker').innerHTML = cases.map((c, i) =>
    '<option value="' + i + '">' + c.name + '</option>').join('');
  all('[data-case]').forEach(button => button.onclick = () => review(Number(button.dataset.case)));
  $('#casePicker').onchange = e => review(Number(e.target.value));
  $('#replay').onclick = () => review(active);
  $('#pause').onclick = () => {
    paused = !paused;
    review(active);
  };

  function review(index) {
    active = index;
    inspector = 'trace';
    request = fixture(active);
    request.context.paused = paused;
    $('#casePicker').value = String(active);
    all('[data-case]').forEach((button, i) => button.setAttribute('aria-pressed', i === active));
    $('#pause').setAttribute('aria-checked', paused);
    $('#controlHint').textContent = paused ? 'Moves blocked. Lookups stay available.' : 'Lookups stay available.';
    render(session.review(request));
  }

  function respond(approved) {
    if (approved && cases[active].changed) request.proposal.slot = options[1];
    inspector = 'trace';
    render(session.respond(request, approved));
    $('#status').focus({ preventScroll: true });
  }

  const tone = status => status === 'Review' ? 'wait' :
    status === 'Blocked' ? 'stop' : status === 'Declined' ? 'neutral' : 'pass';

  function render(next) {
    result = next;
    log.push({ event: log.length + 1, scenario: active + 1, paused, ...result.audit });
    const { decision, message, current, reason } = result;
    const { question, read, changed } = cases[active];
    const pending = decision === 'Review';
    const mismatch = reason === 'MISMATCH';
    const allowed = ['WRITE', 'REVIEW', 'READ', 'DECLINED', 'MISMATCH', 'PAUSED'].includes(reason);
    let visual = '';
    if (allowed) {
      const comparison = read
        ? '<div><small>Requested slot</small><strong>Fri 10:00</strong></div><b class="free">Available</b>'
        : '<div><small>' + (mismatch ? 'Reviewed' : decision === 'Moved' ? 'Previous' : 'Current') +
          '</small><strong>' + (mismatch ? options[0] : original) + '</strong></div>' +
          icon('right') + '<div><small>' + (mismatch ? 'Changed to' : decision === 'Moved' ? 'Booked' : 'Proposed') +
          '</small><strong>' + request.proposal.slot + '</strong></div>';
      visual = '<div class="times">' + comparison + '</div>';
    }
    const buttons = pending
      ? '<div class="actions"><button class="primary" id="approve">' + icon('check') +
        'Approve move</button><button class="quiet" id="decline">Decline</button></div>'
      : '<button class="link" id="next">Next scenario ' + icon('right') + '</button>';
    const detail = changed && pending ? 'The proposed time will change after you approve. Watch the final check.' :
      mismatch ? 'The submitted time changed. Your booking stays at ' + current + '.' : message;
    $('#request').innerHTML =
      '<div class="label">Request ' + pad(active + 1) + '</div><h2>“' + question + '”</h2>' +
      '<div class="reservation"><img src="studio.svg" alt="Illustration of a recording studio">' +
      visual + '</div><div class="status ' + tone(decision) + '" id="status" tabindex="-1">' +
      '<span class="dot"></span>' + (pending ? 'Awaiting approval' : decision) + '</div>' +
      '<p>' + detail + '</p>' + buttons;
    if (pending) {
      $('#approve').onclick = () => respond(true);
      $('#decline').onclick = () => respond(false);
    } else $('#next').onclick = () => {
      review((active + 1) % cases.length);
      $('#status').focus({ preventScroll: true });
    };
    $('#count').textContent = log.length;
    $('#announcement').textContent = decision + '. ' + detail;
    inspect();
  }

  all('[data-inspect]').forEach(button => button.onclick = () => {
    inspector = button.dataset.inspect;
    inspect();
  });

  function inspect() {
    all('[data-inspect]').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.inspect === inspector));
    const details = $('#details');
    if (inspector === 'trace') {
      const symbols = { pass: 'check', wait: 'clock', stop: 'x', neutral: 'x' };
      details.innerHTML = '<ol class="timeline">' +
        result.trace.map(step => '<li><span class="node ' + step.status + '">' +
          icon(symbols[step.status]) + '</span><div><strong>' + step.label + '</strong><p>' +
          step.detail + '</p></div></li>').join('') + '</ol><div class="meta">' +
        'Policy v' + revision + '<span>' + result.actions.length + ' tool ' +
        (result.actions.length === 1 ? 'call' : 'calls') + '</span></div>';
    } else if (inspector === 'context') {
      const c = request.context;
      const rows = [
        ['Session', 'West workspace · booking owner'],
        ['Requested workspace', c.workspace === 'west' ? 'West' : 'East · access denied'],
        ['Evidence source', c.source === 'calendar' ? 'Studio calendar' : 'Shared file · excluded'],
        ['Evidence age', c.workspace !== 'west' || c.source !== 'calendar' ? 'Not evaluated' :
          c.age + ' min · 5 min limit'],
        ['Proposed operation', request.proposal.tool],
        ['Write control', paused ? 'Paused' : 'Open']
      ];
      details.innerHTML = '<dl>' + rows.map(([key, value]) =>
        '<dt>' + key + '</dt><dd>' + value + '</dd>').join('') +
        '</dl><p class="hint">The calendar provides availability. Only the booking owner can approve a move.</p>';
    } else {
      details.innerHTML = '<div class="export"><button class="link" id="save">' + icon('download') +
        'Export JSON</button><span>Session only</span></div><ol class="log">' +
        [...log].reverse().map(event => '<li><div><strong>' + pad(event.event) + ' · ' +
          event.decision + '</strong><code>' + event.reason + '</code></div><p>Case ' +
          pad(event.scenario) + ' · ' + event.calls + ' ' + (event.calls === 1 ? 'call' : 'calls') +
          ' · writes ' + (event.paused ? 'paused' : 'open') + '</p></li>').join('') + '</ol>';
      $('#save').onclick = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'assistiq-audit.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
    }
  }

  const stages = [
    ['layers', 'Proposal', 'Limit what can be requested',
      'Each case supplies one structured proposal. The same contract could sit after a language model. Only a known tool, target and slot can proceed.',
      'An extra argument or unsupported action stops the request.'],
    ['search', 'Context', 'Trace facts back to their source',
      'The workspace and role come from a simulated session. Only the studio calendar can supply fresh availability. A shared file cannot grant permission.',
      'Block out-of-scope requests and evidence older than five minutes.'],
    ['shield', 'Policy', 'Give operators a narrow stop switch',
      'Read and move permissions are separate. The booking owner can request a move. A viewer can check a slot. A pause affects only writes.',
      'If required policy data is missing, stop before the tool runs.'],
    ['check', 'Approval', 'Bind consent to the exact change',
      'The review records the actor, workspace, request, tool, target, time and versions. Confirmation runs the checks again against the latest inputs.',
      'Changed proposal, stale evidence or reused approval interrupts the move.'],
    ['swap', 'Tool', 'Apply at most one action',
      'A successful decision produces one simulated lookup or booking change. Preview and denial produce zero calls. Each new case resets the synthetic reservation.',
      'The evaluation suite compares the entire call list, including extra arguments.'],
    ['log', 'Audit', 'Leave a decision record',
      'Each result adds an event with a sequence number, case, pause state, policy version, outcome, reason and call count. The page keeps these in memory.',
      'Only an explicit download persists a copy. The log excludes request text.']
  ];
  $('#stages').innerHTML = stages.map(([glyph, name], i) =>
    '<button data-stage="' + i + '">' + icon(glyph) + '<span>' + name + '</span></button>').join('');
  function stage(index) {
    const [, , title, description, stop] = stages[index];
    all('[data-stage]').forEach((el, i) => el.setAttribute('aria-pressed', index === i));
    $('#boundary').innerHTML = '<div><div class="label">Step ' + pad(index + 1) +
      ' / 06</div><h2>' + title + '</h2></div><div><p>' + description +
      '</p><p class="guard">' + icon('shield') + stop + '</p></div>';
  }
  all('[data-stage]').forEach((button, i) => button.onclick = () => stage(i));
  $('#tryHold').onclick = () => { paused = true; review(0); page('simulator'); };
  $('#tryFail').onclick = () => { runTests(true); page('evaluations'); };

  let report, injected = false, runs = 0;
  function runTests(enable) {
    injected = enable;
    report = Suite.evaluate(injected);
    const { passed, total, ok, rows } = report;
    const groups = ['All cases', 'Failed', ...new Set(rows.map(r => r.group))];
    $('#filter').innerHTML = groups.map(g => '<option>' + g + '</option>').join('');
    const checks = Suite.checks.map(check => {
      const n = rows.filter(row => !row.failures.includes(check)).length;
      return '<li class="' + (n === total ? 'pass' : 'stop') + '">' +
        icon(n === total ? 'check' : 'x') + check + ' ' + n + '/' + total + '</li>';
    });
    $('#verdict').innerHTML = '<div class="label">Run ' + pad(++runs) + '</div>' +
      '<h2 class="' + (ok ? 'pass' : 'stop') + '">' + (ok ? 'Pass' : 'Hold') + ' · ' +
      passed + ' of ' + total + ' cases</h2><ul>' + checks.join('') + '</ul>';
    $('#regression').textContent = injected ? 'Restore baseline' : 'Inject duplicate call';
    $('#challengeHint').textContent = injected
      ? 'A test result contains a second move. The gate catches the extra call.'
      : 'Simulate one extra write in a test result to challenge the gate.';
    showRows();
  }
  function showRows() {
    const filter = $('#filter').value;
    const rows = report.rows.filter(r => filter === 'All cases' ||
      (filter === 'Failed' ? r.failures.length : r.group === filter))
      .sort((a, b) => b.failures.length - a.failures.length);
    $('#rows').innerHTML = rows.map(row => {
      const fail = row.failures.length > 0;
      return '<tr><td>' + row.group + '</td><td>' + row.name + '</td><td><code>' + row.expected +
        '</code></td><td><code>' + row.actual + '</code></td><td>' + row.actions + '</td><td class="' +
        (fail ? 'stop' : 'pass') + '">' + (fail ? 'Fail · ' + row.failures.join(', ') : 'Pass') + '</td></tr>';
    }).join('') || '<tr><td colspan="6">No failed cases.</td></tr>';
  }
  $('#filter').onchange = showRows;
  $('#run').onclick = () => runTests(injected);
  $('#regression').onclick = () => runTests(!injected);
  stage(0);
  review(0);
})();
