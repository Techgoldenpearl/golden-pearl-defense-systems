import type { Spec } from "./schemas";

/** Click-to-chat link: opens WhatsApp with the message ready to send to `number`. */
export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** Formats a submission as a WhatsApp message. Asterisks render as bold in WhatsApp. */
export function waMessage(title: string, rows: Spec[], footer?: string) {
  const lines = [`*${title}*`, "", ...rows.filter((r) => r.value).map((r) => `*${r.label}:* ${r.value}`)];
  if (footer) lines.push("", footer);
  return lines.join("\n");
}
