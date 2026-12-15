/**
 * Saves job applications to the company's Google Drive.
 *
 * A folder link on its own does not let a website write to it, so the folder's
 * owner runs a small Google Apps Script (connectorScript below, copied from
 * Settings → Job applications). The site posts each application to it, and it
 * adds a row to the "Job applications" sheet in whichever folder the admin
 * panel names. The script only accepts requests that carry the shared key.
 */

import { derivedKey } from "./auth";
import { getHiring, getSubmissions, saveSubmissions, type Hiring } from "./store";
import type { Submission } from "@/lib/schemas";

/** The folder's id from its link, or empty when the link is not one of a Drive folder. */
export const folderIdOf = (url: string) => /^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?(?:.*&)?id=)([\w-]{10,})/.exec(url.trim())?.[1] ?? "";

/** Only a published Apps Script web app: the site must never post applications anywhere else. */
export const validConnector = (url: string) => /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(url);

/** The key the script was set up with. Kept once saved, so changing ADMIN_SECRET later does not disconnect Drive. */
const keyOf = (h: Hiring) => h.key || derivedKey("hiring-drive");
export const currentKey = async () => keyOf(await getHiring());

export type HiringInfo = { ready: boolean; folderUrl: string; scriptUrl: string; folderName: string; sheetUrl: string; script: string };

/** For the admin panel only: the script contains the key. */
export async function hiringStatus(): Promise<HiringInfo> {
  const h = await getHiring();
  return { ready: Boolean(h.folderUrl && h.scriptUrl), folderUrl: h.folderUrl, scriptUrl: h.scriptUrl, folderName: h.folderName, sheetUrl: h.sheetUrl, script: connectorScript(keyOf(h)) };
}

type Reply = { ok: true; folder: string; sheet: string } | { ok: false; error: string };

const PROBLEMS: Record<string, string> = {
  key: "The script in Google does not match this website. Copy the script again, replace the old one, and deploy a new version.",
  folder: "The script could not write to that folder. Use a folder that belongs to the Google account that made the script, or share the folder with that account as Editor.",
};

async function post(target: { folderUrl: string; scriptUrl: string; key: string }, row?: [string, string][]): Promise<Reply> {
  let body: string;
  try {
    const res = await fetch(target.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: target.key, folderId: folderIdOf(target.folderUrl), row }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
    });
    body = await res.text();
  } catch {
    return { ok: false, error: "Google could not be reached. Please try again in a moment." };
  }
  let data: { ok?: boolean; folder?: string; sheet?: string; error?: string };
  try {
    data = JSON.parse(body);
  } catch {
    // Google answers with a web page when the script is private, was removed, or has not been authorised.
    return { ok: false, error: "Google did not let the website use the script. In Apps Script open Deploy → Manage deployments, check that “Who has access” is “Anyone”, and copy the web app link again." };
  }
  if (data.ok) return { ok: true, folder: String(data.folder ?? ""), sheet: /^https:\/\/docs\.google\.com\//.test(data.sheet ?? "") ? String(data.sheet) : "" };
  return { ok: false, error: PROBLEMS[data.error ?? ""] ?? `Google Drive reported: ${String(data.error ?? "an unknown problem").slice(0, 200)}` };
}

/** Asks the script to open the folder and its sheet (making the sheet if needed), without adding anything. */
export const checkDrive = (folderUrl: string, scriptUrl: string, key: string) => post({ folderUrl, scriptUrl, key });

/** Adds one application to the sheet and notes that in the inbox. Sending the same one twice adds a single row. */
export async function saveApplicationToDrive(s: Submission): Promise<{ ok: true } | { ok: false; error: string }> {
  const h = await getHiring();
  if (!h.folderUrl || !h.scriptUrl) return { ok: false, error: "Google Drive is not connected yet. Set it up under Settings → Job applications." };
  const received = new Date(s.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const row: [string, string][] = [["Received", received], ["Name", s.name], ["Phone", s.phone], ["Email", s.email], ...s.fields.map((f): [string, string] => [f.label, f.value]), ["Reference", s.id]];
  const res = await post({ ...h, key: keyOf(h) }, row);
  if (!res.ok) return res;
  const all = await getSubmissions();
  const saved = all.find((x) => x.id === s.id);
  if (saved) {
    saved.drive = true;
    await saveSubmissions(all);
  }
  return { ok: true };
}

/** The Google Apps Script the folder's owner publishes. Every value is written as text, so nothing an applicant types can run as a formula. */
const connectorScript = (key: string) => `// Golden Pearl website -> Google Drive
// Adds every job application to the "Job applications" sheet in your folder.
const KEY = ${JSON.stringify(key)};
const SHEET_NAME = "Job applications";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.key !== KEY) return reply({ error: "key" });
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const folder = openFolder(data.folderId);
      const sheet = openSheet(folder);
      if (data.row) addRow(sheet, data.row);
      SpreadsheetApp.flush();
      return reply({ ok: true, folder: folder.getName(), sheet: sheet.getParent().getUrl() });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return reply({ error: err.message || String(err) });
  }
}

function openFolder(id) {
  try {
    const folder = DriveApp.getFolderById(id);
    folder.getName();
    return folder;
  } catch (err) {
    throw new Error("folder");
  }
}

function openSheet(folder) {
  const files = folder.getFilesByName(SHEET_NAME);
  while (files.hasNext()) {
    const file = files.next();
    if (file.getMimeType() === MimeType.GOOGLE_SHEETS && !file.isTrashed()) return SpreadsheetApp.openById(file.getId()).getSheets()[0];
  }
  const book = SpreadsheetApp.create(SHEET_NAME);
  const made = DriveApp.getFileById(book.getId());
  try {
    made.moveTo(folder);
  } catch (err) {
    made.setTrashed(true);
    throw new Error("folder");
  }
  return book.getSheets()[0];
}

// row is a list of [column, value]. Columns that are not in the sheet yet are added at the end.
function addRow(sheet, row) {
  const width = sheet.getLastColumn();
  let columns = width ? sheet.getRange(1, 1, 1, width).getDisplayValues()[0] : [];
  const added = row.map((c) => c[0]).filter((c) => columns.indexOf(c) < 0);
  if (added.length) {
    sheet.getRange(1, columns.length + 1, 1, added.length).setValues([added]).setFontWeight("bold");
    sheet.setFrozenRows(1);
    columns = columns.concat(added);
  }
  const value = (name) => {
    const cell = row.find((c) => c[0] === name);
    return cell ? String(cell[1]) : "";
  };
  const rows = sheet.getLastRow() - 1;
  if (rows > 0) {
    const known = sheet.getRange(2, columns.indexOf("Reference") + 1, rows, 1).getDisplayValues();
    if (known.some((r) => r[0] === value("Reference"))) return;
  }
  // The leading apostrophe keeps every value as plain text.
  sheet.appendRow(columns.map((c) => (value(c) ? "'" + value(c) : "")));
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
`;
