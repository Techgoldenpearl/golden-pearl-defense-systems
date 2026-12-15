/** Rules for an uploaded resume, checked in the browser before sending and again on the server. */

export const RESUME_ACCEPT = ".pdf,.doc,.docx";

/** Vercel refuses a request over 4.5 MB, so the file has to stay a little under that. */
const MAX_BYTES = 4 * 1024 * 1024;

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const resumeExtension = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? "";
export const resumeType = (name: string) => TYPES[resumeExtension(name)] ?? "";

/** What is wrong with a chosen file, in words for the applicant, or empty when it is fine. */
export function resumeProblem(file: { name: string; size: number }) {
  if (!resumeType(file.name)) return "Please choose a PDF or Word file.";
  if (!file.size) return "That file is empty. Please choose another.";
  if (file.size > MAX_BYTES) return "That file is larger than 4 MB. Please choose a smaller one, or share a Google Drive link.";
  return "";
}
