/**
 * See You Soon Fall 2026: RSVP receiver.
 *
 * Paste this into the response sheet (Extensions > Apps Script), then
 * Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 *
 * It does not change the sheet's columns. It reads the header row and puts
 * each answer under the column whose title matches, so the admin's sheet
 * works as it is. Columns it can't match are left empty.
 */

// Leave empty to use the first tab, or set the tab name, for example 'RSVP'.
var SHEET_NAME = '';

// Words that identify each column, checked against the header text (lower case).
var COLUMNS = [
  { key: 'submittedAt', words: ['timestamp', 'waktu', 'submitted'] },
  { key: 'attending', words: ['attend', 'coming', 'hadir', 'datang'] },
  { key: 'buddy', words: ['buddy'] },
  { key: 'dietary', words: ['dietary', 'diet', 'food', 'makan'] },
  { key: 'memory', words: ['memory', 'photo', 'foto', 'drive'] },
  { key: 'studyProgram', words: ['study', 'program', 'prodi', 'department', 'major'] },
  { key: 'note', words: ['message', 'note', 'pesan', 'catatan'] },
  { key: 'submissionId', words: ['submission id', 'submission'] },
  { key: 'name', words: ['name', 'nama'] },
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!data.name) return json_({ ok: false, error: 'Missing name' });

    var sheet = sheet_();
    var lastCol = Math.max(sheet.getLastColumn(), 1);
    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var row = headers.map(function () { return ''; });
    var used = {};

    headers.forEach(function (h, i) {
      var text = String(h || '').toLowerCase();
      if (!text) return;
      for (var c = 0; c < COLUMNS.length; c++) {
        var col = COLUMNS[c];
        if (used[col.key]) continue;
        var hit = col.words.some(function (w) { return text.indexOf(w) !== -1; });
        if (hit) {
          used[col.key] = true;
          row[i] = col.key === 'submittedAt' ? new Date() : clean_(data[col.key]);
          break;
        }
      }
    });

    if (!used.name) return json_({ ok: false, error: 'No "Name" column found in row 1' });
    sheet.appendRow(row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Open the web app URL in a browser to check it's live.
function doGet() {
  return json_({ ok: true, sheet: sheet_().getName() });
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return (SHEET_NAME && ss.getSheetByName(SHEET_NAME)) || ss.getSheets()[0];
}

// Stops a cell from being read as a formula.
function clean_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) && s !== '-' ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
