/**
 * Optional server-side WhatsApp notification through Meta's Cloud API.
 *
 * The site works without this: every form already opens WhatsApp with the
 * message addressed to the company number. Setting WHATSAPP_TOKEN and
 * WHATSAPP_PHONE_ID additionally pushes the message from the server, so it
 * arrives even if the visitor closes WhatsApp without pressing send.
 * Meta only delivers free-text messages inside an open 24-hour conversation;
 * outside one, an approved message template is required.
 */
export async function notifyWhatsApp(to: string, text: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  if (!token || !phoneId || !to) return false;
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: to.replace(/\D/g, ""), type: "text", text: { body: text.slice(0, 3900) } }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    // A failed notification must never fail the visitor's submission.
    return false;
  }
}
