/**
 * See You Soon Fall 2026: RSVP receiver for the admin's sheet.
 *
 * Paste into the sheet (Extensions > Apps Script), then
 * Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 *
 * Columns in "Form responses 1" (table Form_Responses):
 * A Timestamp | B Name | C Study Program | D Buddy GE | E Dietary
 * F Memory wall link | G Attending | H Note
 */

var SHEET_NAME = 'Form responses 1';

// Order of the columns, A to H.
var ORDER = ['submittedAt', 'name', 'studyProgram', 'buddy', 'dietary', 'memory', 'attending', 'note'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!data.name) return json_({ ok: false, error: 'Missing name' });

    var row = ORDER.map(function (key) {
      return key === 'submittedAt' ? new Date() : clean_(data[key]);
    });

    var sheet = sheet_();
    var next = lastRow_(sheet) + 1;
    if (next > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
    sheet.getRange(next, 1, 1, row.length).setValues([row]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Open the /exec URL in a browser to check it's live.
function doGet() {
  return json_({ ok: true, sheet: sheet_().getName() });
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
}

// Last row with a name in column B, so empty table rows get filled first.
function lastRow_(sheet) {
  var values = sheet.getRange(1, 2, sheet.getMaxRows(), 1).getValues();
  for (var i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0]).trim() !== '') return i + 1;
  }
  return 1;
}

// Stops a cell from being read as a formula.
function clean_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) && s !== '-' ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
