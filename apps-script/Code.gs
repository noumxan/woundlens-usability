/**
 * WoundLens usability study: Google Sheets backend.
 * Paste this into Extensions > Apps Script in a new Google Sheet, then deploy it as a web app.
 * Steps are in README.md.
 *
 * Sheets it creates and fills:
 *   Participants: one row per session (demographics, SUS)
 *   Tasks: one row per task (outcome, time, taps, misclicks, SEQ, notes)
 *   Interview: one row per answer
 *   Events: every logged tap/screen/message, with a time in ms from task start
 *   Raw: the full session JSON (backup)
 */

// Choose a key. The results page asks for it before it shows any data.
const RESULTS_KEY = 'change-me';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action !== 'session' || !body.session) return out({ ok: false, error: 'Bad request' });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { saveSession(body.session); } finally { lock.releaseLock(); }
    return out({ ok: true });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'sessions') {
    if (p.key !== RESULTS_KEY) return out({ ok: false, error: 'Wrong results key' });
    const sh = sheet('Raw', ['sessionId', 'participant', 'savedAt', 'json']);
    const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues() : [];
    const byId = {};
    rows.forEach(r => { try { byId[r[0]] = JSON.parse(r[3]); } catch (x) {} }); // latest copy wins
    return out({ ok: true, sessions: Object.keys(byId).map(k => byId[k]) });
  }
  return out({ ok: true, message: 'WoundLens study endpoint is running.' });
}

function saveSession(s) {
  // If a session is re-uploaded, remove its old rows first so nothing is counted twice
  ['Participants', 'Tasks', 'Interview', 'Events', 'Raw'].forEach(n => deleteRowsFor(n, s.sessionId));

  const d = s.demographics || {}; const sus = (s.sus && s.sus.answers) || [];
  sheet('Participants', ['sessionId', 'participant', 'pilot', 'startedAt', 'finishedAt', 'device', 'age', 'occupation', 'phoneUse', 'confidence', 'woundDoc', 'glassesVoice', 'accessibility', 'recordingConsent', 'susScore', 'sus1', 'sus2', 'sus3', 'sus4', 'sus5', 'sus6', 'sus7', 'sus8', 'sus9', 'sus10'])
    .appendRow([s.sessionId, s.participant, !!s.pilot, s.startedAt, s.finishedAt, s.device && s.device.kind, d.age, d.occupation, d.phoneUse, d.confidence, d.woundDoc, d.glasses, d.access,
      !!(s.consent && s.consent.recording), s.sus && s.sus.score].concat(sus));

  const tasks = sheet('Tasks', ['sessionId', 'participant', 'pilot', 'task', 'outcome', 'autoDetected', 'timeSeconds', 'taps', 'misclicks', 'screensVisited', 'optimalScreens', 'extraScreens', 'backtracks', 'hints', 'seq', 'unmetCriteria', 'messagesShown', 'path', 'facilitatorNotes', 'endReason']);
  const ev = sheet('Events', ['sessionId', 'participant', 'task', 'ms', 'type', 'detail']);
  const evRows = [];
  (s.tasks || []).forEach(t => {
    tasks.appendRow([s.sessionId, s.participant, !!s.pilot, t.id, t.outcome, !!t.auto, t.timeMs != null ? t.timeMs / 1000 : '', t.taps, t.misclicks, t.screenCount, t.optimal, t.extraScreens, t.backtracks, t.hints, t.seq,
      (t.unmet || []).join(' | '), (t.toasts || []).join(' | '), (t.screens || []).join(' > '), t.notes, t.endReason]);
    (t.events || []).forEach(x => evRows.push([s.sessionId, s.participant, t.id, x.t, x.type, x.d == null ? '' : String(x.d)]));
  });
  if (evRows.length) ev.getRange(ev.getLastRow() + 1, 1, evRows.length, 6).setValues(evRows);

  const iv = sheet('Interview', ['sessionId', 'participant', 'question', 'answer']);
  Object.keys(s.interview || {}).forEach(q => { if (s.interview[q]) iv.appendRow([s.sessionId, s.participant, q, s.interview[q]]); });
  if (s.closingNotes) iv.appendRow([s.sessionId, s.participant, 'Facilitator closing notes', s.closingNotes]);

  sheet('Raw', ['sessionId', 'participant', 'savedAt', 'json']).appendRow([s.sessionId, s.participant, new Date(), JSON.stringify(s)]);
}

function sheet(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); sh.getRange(1, 1, 1, header.length).setFontWeight('bold'); }
  return sh;
}

function deleteRowsFor(name, sessionId) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (ids[i][0] === sessionId) sh.deleteRow(i + 2);
}

function out(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
