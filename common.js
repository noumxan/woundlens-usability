// Shared helpers: local storage, upload, scoring, CSV
(function () {
  const CFG = window.WL_CONFIG || {};
  const KEY = 'wl_sessions_v1';

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function saveAll(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { console.warn('localStorage full or blocked', e); } }
  function upsert(session) {
    const list = load(); const i = list.findIndex(s => s.sessionId === session.sessionId);
    if (i >= 0) list[i] = session; else list.push(session);
    saveAll(list);
  }
  function remove(sessionId) { saveAll(load().filter(s => s.sessionId !== sessionId)); }

  // Apps Script: send as text/plain so the browser skips the CORS preflight.
  async function upload(session) {
    if (!CFG.endpoint) return { ok: false, reason: 'No endpoint set in config.js' };
    try {
      const r = await fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'session', session }) });
      const j = await r.json().catch(() => ({}));
      if (j && j.ok) return { ok: true };
      return { ok: false, reason: (j && j.error) || ('HTTP ' + r.status) };
    } catch (e) { return { ok: false, reason: String(e) }; }
  }

  async function fetchAll(key) {
    if (!CFG.endpoint) throw new Error('No endpoint set in config.js');
    const r = await fetch(CFG.endpoint + '?action=sessions&key=' + encodeURIComponent(key));
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Could not load results');
    return j.sessions;
  }

  // SUS (Brooke, 1996): odd items score x-1, even items 5-x, sum x 2.5
  function susScore(a) {
    if (!a || a.length !== 10 || a.some(v => !v)) return null;
    let s = 0; a.forEach((v, i) => { s += (i % 2 === 0) ? v - 1 : 5 - v; });
    return s * 2.5;
  }
  // Adjective ratings, Bangor, Kortum and Miller (2009)
  function susAdjective(x) {
    if (x == null) return '';
    if (x > 84.0) return 'Excellent'; if (x > 71.4) return 'Good'; if (x > 50.9) return 'OK';
    if (x > 35.7) return 'Poor'; return 'Awful';
  }

  function csvCell(v) { if (v == null) return ''; const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function toCSV(rows) { return rows.map(r => r.map(csvCell).join(',')).join('\n'); }
  function download(name, text, type) {
    const b = new Blob([text], { type: type || 'text/csv' }); const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // Flatten sessions into the tables that go in the report appendix
  function tables(sessions) {
    const S = [['participant', 'mode', 'pilot', 'date', 'device', 'age_band', 'occupation', 'smartphone_use', 'app_confidence', 'wound_doc_experience', 'glasses_voice_experience', 'accessibility_settings', 'sus_score', 'sus_adjective', 'sus_q1', 'sus_q2', 'sus_q3', 'sus_q4', 'sus_q5', 'sus_q6', 'sus_q7', 'sus_q8', 'sus_q9', 'sus_q10', 'recording_consent']];
    const T = [['participant', 'task', 'outcome', 'auto_detected', 'time_s', 'taps', 'misclicks', 'screens_visited', 'optimal_screens', 'extra_screens', 'backtracks', 'hints', 'validation_messages', 'seq', 'unmet_criteria', 'path', 'facilitator_notes', 'participant_comment']];
    const I = [['participant', 'question', 'answer']];
    sessions.forEach(s => {
      const d = s.demographics || {}; const sus = (s.sus && s.sus.answers) || [];
      S.push([s.participant, s.mode || 'moderated', s.pilot ? 'yes' : 'no', (s.startedAt || '').slice(0, 10), s.device && s.device.kind, d.age, d.occupation, d.phoneUse, d.confidence, d.woundDoc, d.glasses, d.access,
        s.sus && s.sus.score, susAdjective(s.sus && s.sus.score)].concat(sus.concat(Array(10 - sus.length).fill(''))).concat([s.consent && (s.consent.recording || s.consent.logging) ? 'yes' : 'no']));
      (s.tasks || []).forEach(t => T.push([s.participant, t.id, t.outcome, t.auto ? 'yes' : 'no', t.timeMs != null ? (t.timeMs / 1000).toFixed(1) : '', t.taps, t.misclicks, t.screenCount, t.optimal, t.extraScreens, t.backtracks, t.hints, (t.toasts || []).join(' | '), t.seq, (t.unmet || []).join(' | '), (t.screens || []).join(' > '), t.notes, t.comment]));
      Object.entries(s.interview || {}).forEach(([q, a]) => { if (a) I.push([s.participant, q, a]); });
      if (s.closingNotes) I.push([s.participant, 'Facilitator closing notes', s.closingNotes]);
    });
    return { participants: S, tasks: T, interview: I };
  }

  window.WLC = { CFG, load, saveAll, upsert, remove, upload, fetchAll, susScore, susAdjective, toCSV, download, tables };
})();
