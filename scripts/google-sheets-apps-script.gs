/**
 * Google Apps Script — lets the LeadTrack CRM delete a row from the sheet.
 *
 * WHY THIS EXISTS
 * The CRM reads the sheet through the public CSV export URL, which is
 * read-only. Apps Script, however, runs as YOU and can call the Spreadsheet
 * API with write access. Exposing it as a web app gives the CRM a write
 * channel without handing over your Google credentials.
 *
 * SETUP (one time, ~2 minutes)
 *  1. Open your Google Sheet.
 *  2. Extensions -> Apps Script.
 *  3. Delete the sample code, paste this file in, and Save.
 *  4. Set SPREADSHEET_ID below to the ID from your sheet URL:
 *     https://docs.google.com/spreadsheets/d/<THIS_PART>/edit
 *  5. Set SHEET_NAME to your worksheet tab name (e.g. "Leads" or "sheet 1").
 *  6. Set SECRET to a long random string (this is the shared password).
 *  7. Deploy -> New deployment -> type "Web app"
 *       - Execute as: Me
 *       - Who has access: Anyone
 *  8. Copy the /exec URL into your .env as GOOGLE_SHEETS_WRITE_URL,
 *     and put the same string in SECRET below and in
 *     GOOGLE_SHEETS_WRITE_SECRET.
 *
 * Note: Apps Script deployments cap calls at roughly 6/minute per user, which
 * is fine for admin deletions.
 */

var SPREADSHEET_ID = 'PASTE_SPREADSHEET_ID_HERE';
var SHEET_NAME = 'Leads';
var SECRET = 'PASTE_THE_SAME_SECRET_AS_IN_YOUR_ENV_FILE';

function doPost(e) {
  var out;
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Shared-secret check so nobody else can delete rows.
    if (!SECRET || SECRET === 'PASTE_THE_SAME_SECRET_AS_IN_YOUR_ENV_FILE') {
      throw new Error('Set SECRET in this script before deploying.');
    }
    if (String(payload.secret || '') !== SECRET) {
      return json({ deleted: false, reason: 'Invalid secret' });
    }

    if (payload.action === 'deleteRow') {
      out = deleteRow(payload.id_value, payload.name);
    } else if (payload.action === 'ping') {
      out = { deleted: false, reason: 'ok', sheet: SHEET_NAME };
    } else {
      out = { deleted: false, reason: 'Unknown action' };
    }
  } catch (err) {
    out = { deleted: false, reason: String(err && err.message ? err.message : err) };
  }
  return json(out);
}

function doGet() {
  return json({ ok: true, hint: 'POST {action:"ping", secret:...} to verify connectivity.' });
}

/**
 * Deletes the matching data row. Prefers the ID column (stable across
 * re-sorts), and falls back to the lead name.
 */
function deleteRow(idValue, leadName) {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2) {
    return { deleted: false, reason: 'Sheet has no data rows.' };
  }

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var header = values[0].map(function (h) {
    return String(h).toLowerCase().replace(/[^a-z]/g, '');
  });

  var idIdx = -1;
  var nameIdx = -1;
  for (var i = 0; i < header.length; i++) {
    if (idIdx === -1 && header[i].indexOf('id') !== -1) idIdx = i;
    if (nameIdx === -1 && header[i].indexOf('name') !== -1) nameIdx = i;
  }

  var target = -1;
  if (idValue) {
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][idIdx]).trim() === String(idValue).trim()) { target = r; break; }
    }
  }
  if (target === -1 && leadName) {
    var needle = String(leadName).trim().toLowerCase();
    for (var r2 = 1; r2 < values.length; r2++) {
      if (String(values[r2][nameIdx]).trim().toLowerCase() === needle) { target = r2; break; }
    }
  }

  if (target === -1) {
    return { deleted: false, reason: 'No matching row found for "' + (idValue || leadName) + '".' };
  }

  // target is 0-indexed against `values`; sheet row number is target + 1.
  sheet.deleteRow(target + 1);
  return { deleted: true, reason: 'Deleted row ' + (target + 1), row: target + 1 };
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}