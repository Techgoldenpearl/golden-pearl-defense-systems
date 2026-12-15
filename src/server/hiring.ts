/**
 * Saves job applications to the company's Google Drive.
 *
 * A folder link on its own does not let a website write to it, so the folder's
 * owner runs a small Google Apps Script (connectorScript below, copied from
 * Settings → Job applications). The site posts each application to it, and it
 * adds a row to the "Job applications" sheet in whichever folder the admin
 * panel names. Resume files go into a "Resumes" folder next to the sheet. The
 * script only accepts requests that carry the shared key.
 */

import { derivedKey } from "./auth";
import { getHiring, getSubmissions, saveSubmissions, type Hiring } from "./store";
import { resumeExtension, resumeProblem, resumeType } from "@/lib/resume";
import type { Submission } from "@/lib/schemas";

/** The folder's id from its link, or empty when the link is not one of a Drive folder. */
export const folderIdOf = (url: string) => /^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?(?:.*&)?id=)([\w-]{10,})/.exec(url.trim())?.[1] ?? "";

/** The id of the sheet the script reported, so it keeps using that one even when Drive's search is slow to list it. */
const sheetIdOf = (url: string) => /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/.exec(url)?.[1] ?? "";

/** Only a published Apps Script web app: the site must never post applications anywhere else. */
export const validConnector = (url: string) => /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(url);

/** The key the script was set up with. Kept once saved, so changing ADMIN_SECRET later does not disconnect Drive. */
const keyOf = (h: Hiring) => h.key || derivedKey("hiring-drive");
export const currentKey = async () => keyOf(await getHiring());

export type HiringInfo = { ready: boolean; files: boolean; folderUrl: string; scriptUrl: string; folderName: string; sheetUrl: string; script: string };

/** For the admin panel only: the script contains the key. */
export async function hiringStatus(): Promise<HiringInfo> {
  const h = await getHiring();
  return { ready: Boolean(h.folderUrl && h.scriptUrl), files: Boolean(h.files), folderUrl: h.folderUrl, scriptUrl: h.scriptUrl, folderName: h.folderName, sheetUrl: h.sheetUrl, script: connectorScript(keyOf(h)) };
}

/** Whether applicants can be offered a file upload: a script set up before resume files existed would drop them. */
export async function acceptsResumes() {
  const h = await getHiring();
  return Boolean(h.folderUrl && h.scriptUrl && h.files);
}

type Reply = { ok: true; folder: string; sheet: string; files: boolean; file: string } | { ok: false; error: string };

const PROBLEMS: Record<string, string> = {
  key: "The script in Google does not match this website. Copy the script again, replace the old one, and deploy a new version.",
  folder: "The script could not write to that folder. Use a folder that belongs to the Google account that made the script, or share the folder with that account as Editor.",
};

async function post(target: { folderUrl: string; scriptUrl: string; key: string; sheetUrl: string }, send: { row?: [string, string][]; file?: { name: string; type: string; data: string } } = {}): Promise<Reply> {
  let body: string;
  try {
    const res = await fetch(target.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: target.key, folderId: folderIdOf(target.folderUrl), sheetId: sheetIdOf(target.sheetUrl), ...send }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
    });
    body = await res.text();
  } catch {
    return { ok: false, error: "Google could not be reached. Please try again in a moment." };
  }
  let data: { ok?: boolean; folder?: string; sheet?: string; files?: boolean; file?: string; error?: string };
  try {
    data = JSON.parse(body);
  } catch {
    // Google answers with a web page when the script is private, was removed, or has not been authorised.
    return { ok: false, error: "Google did not let the website use the script. In Apps Script open Deploy → Manage deployments, check that “Who has access” is “Anyone”, and copy the web app link again." };
  }
  if (data.ok) return { ok: true, folder: String(data.folder ?? ""), sheet: /^https:\/\/docs\.google\.com\//.test(data.sheet ?? "") ? String(data.sheet) : "", files: data.files === true, file: /^https:\/\/drive\.google\.com\//.test(data.file ?? "") ? String(data.file) : "" };
  return { ok: false, error: PROBLEMS[data.error ?? ""] ?? `Google Drive reported: ${String(data.error ?? "an unknown problem").slice(0, 200)}` };
}

/** Asks the script to open the folder and its sheet (making the sheet if needed), without adding anything. */
export async function checkDrive(folderUrl: string, scriptUrl: string, key: string) {
  const h = await getHiring();
  // The known sheet belongs to the old folder once the link changes.
  return post({ folderUrl, scriptUrl, key, sheetUrl: folderIdOf(h.folderUrl) === folderIdOf(folderUrl) ? h.sheetUrl : "" });
}

/** Adds one application to the sheet and notes in the inbox whether it got there. Sending the same one twice adds a single row. */
export async function saveApplicationToDrive(s: Submission): Promise<{ ok: true } | { ok: false; error: string }> {
  const h = await getHiring();
  if (!h.folderUrl || !h.scriptUrl) return { ok: false, error: "Google Drive is not connected yet. Set it up under Settings → Job applications." };
  const received = new Date(s.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const row: [string, string][] = [["Received", received], ["Name", s.name], ["Phone", s.phone], ["Email", s.email], ...s.fields.map((f): [string, string] => [f.label, f.value]), ["Reference", s.id]];
  const res = await post({ ...h, key: keyOf(h) }, { row });
  const all = await getSubmissions();
  const entry = all.find((x) => x.id === s.id);
  if (entry) {
    entry.drive = res.ok;
    entry.driveError = res.ok ? undefined : res.error;
    await saveSubmissions(all);
  }
  return res.ok ? { ok: true } : res;
}

// The first bytes of a PDF, a .docx (a zip) and an old .doc.
const SIGNATURES: Record<string, string> = { pdf: "25504446", docx: "504b0304", doc: "d0cf11e0" };

/** Saves an applicant's resume to the "Resumes" folder in Drive and returns its link. `title` names the file. */
export async function uploadResume(file: File, title: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const wrong = resumeProblem(file);
  if (wrong) return { ok: false, error: wrong };
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = resumeExtension(file.name);
  if (!bytes.subarray(0, 4).toString("hex").startsWith(SIGNATURES[ext])) return { ok: false, error: "That file could not be read as a PDF or Word file. Please choose another." };
  const h = await getHiring();
  const name = `${title.replace(/[\\/:*?"<>|\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 150)}.${ext}`;
  const res = (await acceptsResumes()) ? await post({ ...h, key: keyOf(h) }, { file: { name, type: resumeType(file.name), data: bytes.toString("base64") } }) : null;
  if (!res?.ok || !res.file) return { ok: false, error: "Your resume could not be uploaded just now. Please try again, or share a Google Drive link instead." };
  return { ok: true, url: res.file };
}

/** The Google Apps Script the folder's owner publishes. Every value is written as text, so nothing an applicant types can run as a formula. */
const connectorScript = (key: string) => `// Golden Pearl website -> Google Drive
// Adds every job application to the "Job applications" sheet in your folder, and saves resume files in "Resumes".
const KEY = ${JSON.stringify(key)};
const SHEET_NAME = "Job applications";
const RESUMES_NAME = "Resumes";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.key !== KEY) return reply({ error: "key" });
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const folder = openFolder(data.folderId);
      if (data.file) return reply({ ok: true, files: true, file: saveFile(folder, data.file) });
      const sheet = openSheet(folder, data.sheetId);
      if (data.row) addRow(sheet, data.row);
      SpreadsheetApp.flush();
      return reply({ ok: true, files: true, folder: folder.getName(), sheet: sheet.getParent().getUrl() });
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

function saveFile(folder, file) {
  let home = null;
  const folders = folder.getFoldersByName(RESUMES_NAME);
  while (!home && folders.hasNext()) {
    const found = folders.next();
    if (!found.isTrashed()) home = found;
  }
  if (!home) home = folder.createFolder(RESUMES_NAME);
  return home.createFile(Utilities.newBlob(Utilities.base64Decode(file.data), file.type, file.name)).getUrl();
}

// The sheet used last time, if it is still there; otherwise the one in the folder; otherwise a new one.
function openSheet(folder, id) {
  if (id) {
    try {
      if (!DriveApp.getFileById(id).isTrashed()) return SpreadsheetApp.openById(id).getSheets()[0];
    } catch (err) {
      // Deleted or no longer shared with this account: look in the folder.
    }
  }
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
  // This column was first written with accents; rename it rather than starting a second one.
  const accented = columns.indexOf("Résumé / portfolio link");
  if (accented >= 0 && columns.indexOf("Resume / portfolio link") < 0) {
    columns[accented] = "Resume / portfolio link";
    sheet.getRange(1, accented + 1, 1, 1).setValues([[columns[accented]]]);
  }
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
  SpreadsheetApp.flush();
  // Read it back, so the website is only told "saved" when the row is really there.
  const last = sheet.getRange(sheet.getLastRow(), columns.indexOf("Reference") + 1, 1, 1).getDisplayValues()[0][0];
  if (last !== value("Reference")) throw new Error("the row was not written to the sheet");
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
`;
