"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSubmission, login, markSubmission, removePaymentKeysAction, savePaymentKeysAction, sendToDrive, setOrderStatus, updateSettings } from "@/app/defense/actions";
import { SETTINGS_FIELDS, rupees, type Order, type Settings, type Submission } from "@/lib/schemas";
import { waLink } from "@/lib/whatsapp";
import { FieldInput, btnDanger, btnGhost, btnGold, inputCls } from "./Fields";

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="w-full max-w-sm space-y-5">
      <div>
        <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-bone">
          Username
        </label>
        <input id="username" name="username" type="text" required autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} className={inputCls} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-bone">
          Password
        </label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </div>
      {state?.error && <p className="rounded-sm border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">{state.error}</p>}
      <button type="submit" className={`${btnGold} w-full`} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="max-w-3xl space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setSaved("");
          try {
            await updateSettings(values);
            setSaved("Saved. The site is updated.");
            router.refresh();
          } catch {
            setSaved("That did not save. Reload and sign in again.");
          }
        });
      }}
    >
      {SETTINGS_FIELDS.map((f) => (
        <FieldInput key={f.key} field={f} value={values[f.key]} onChange={(v) => setValues({ ...values, [f.key]: v })} />
      ))}
      <div className="flex items-center gap-4 border-t border-white/15 pt-6">
        <button type="submit" className={btnGold} disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </button>
        {saved && <span className="text-sm text-white/70">{saved}</span>}
      </div>
    </form>
  );
}

export type PaymentInfo = { ready: false } | { ready: true; keyId: string; mode: "test" | "live"; source: "admin" | "env" };

/** Razorpay keys. The secret is write-only: it is sent to the server and never shown again. */
export function PaymentForm({ status }: { status: PaymentInfo }) {
  const router = useRouter();
  const [keyId, setKeyId] = useState(status.ready ? status.keyId : "");
  const [keySecret, setKeySecret] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const sameKey = status.ready && status.source === "admin" && status.keyId === keyId.trim();

  const save = () =>
    start(async () => {
      setNote(null);
      try {
        const res = await savePaymentKeysAction({ keyId, keySecret });
        if ("error" in res && res.error) return setNote({ ok: false, text: res.error });
        setKeySecret("");
        setNote({ ok: true, text: "Razorpay accepted the keys. Online payment is on." });
        router.refresh();
      } catch {
        setNote({ ok: false, text: "That did not save. Reload and sign in again." });
      }
    });

  return (
    <section id="payment" className="max-w-3xl scroll-mt-8 border border-white/15 bg-white/[0.03] p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Online payment (Razorpay)</h2>
        {status.ready ? (
          <span className={`rounded-sm border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${status.mode === "live" ? "border-emerald-400/60 text-emerald-300" : "border-amber-400/60 text-amber-300"}`}>
            Connected · {status.mode === "live" ? "live mode" : "test mode"}
          </span>
        ) : (
          <span className="rounded-sm border border-red-400/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-red-300">Not connected</span>
        )}
      </div>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-white/70">
        The store takes payment only through Razorpay. Paste the two keys from your Razorpay dashboard: <span className="text-bone">Account &amp; Settings → API Keys → Generate Key</span>. Use the <span className="text-bone">Test Mode</span> keys to try the checkout without real money, then replace them with the Live Mode keys when you are ready to sell.
      </p>
      {status.ready && status.mode === "test" && <p className="mt-3 rounded-sm border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">Test mode: the Razorpay window opens and orders are recorded, but no real money moves.</p>}
      {status.ready && status.source === "env" && <p className="mt-3 text-sm text-white/60">These keys come from the server&apos;s .env.local file. Saving keys here replaces them.</p>}

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="rzp-id" className="mb-1.5 block text-sm font-semibold text-bone">
            Key ID
          </label>
          <input id="rzp-id" className={`${inputCls} font-mono`} value={keyId} onChange={(e) => setKeyId(e.target.value)} placeholder="rzp_test_…" autoComplete="off" spellCheck={false} />
        </div>
        <div>
          <label htmlFor="rzp-secret" className="mb-1.5 block text-sm font-semibold text-bone">
            Key Secret
          </label>
          <input id="rzp-secret" type="password" className={`${inputCls} font-mono`} value={keySecret} onChange={(e) => setKeySecret(e.target.value)} placeholder={sameKey ? "Saved. Leave blank to keep it" : "Paste the secret"} autoComplete="new-password" spellCheck={false} />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className={btnGold} disabled={pending || !keyId.trim()} onClick={save}>
          {pending ? "Checking with Razorpay…" : "Check and save keys"}
        </button>
        {status.ready && status.source === "admin" && (
          <button
            type="button"
            className={btnDanger}
            disabled={pending}
            onClick={() => {
              if (!window.confirm("Remove the Razorpay keys? The store will stop taking payments until new keys are saved.")) return;
              start(async () => {
                await removePaymentKeysAction();
                setKeyId("");
                setKeySecret("");
                setNote({ ok: true, text: "Keys removed. Online payment is off." });
                router.refresh();
              });
            }}
          >
            Remove keys
          </button>
        )}
      </div>
      {note && (
        <p role="status" className={`mt-4 rounded-sm border px-4 py-3 text-sm ${note.ok ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-100" : "border-red-500/50 bg-red-500/10 text-red-200"}`}>
          {note.text}
        </p>
      )}
    </section>
  );
}

const STATUS_LABEL: Record<Order["status"], string> = {
  "awaiting-payment": "Awaiting payment",
  paid: "Paid",
  whatsapp: "WhatsApp request (old)",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const STATUS_TONE: Record<Order["status"], string> = {
  "awaiting-payment": "border-white/30 text-white/70",
  paid: "border-emerald-400/60 text-emerald-300",
  whatsapp: "border-amber-400/60 text-amber-300",
  shipped: "border-sky-400/60 text-sky-300",
  delivered: "border-emerald-400/60 text-emerald-300",
  cancelled: "border-red-400/60 text-red-300",
};

export function OrdersList({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (!orders.length) return <p className="rounded-sm border border-dashed border-white/20 p-10 text-center text-white/60">No orders yet.</p>;
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.id} className="border border-white/15 bg-white/[0.03] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-lg font-bold text-bone">{o.number}</p>
              <p className="text-sm text-white/60">{when(o.at)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-sm border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${STATUS_TONE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
              <select
                className={`${inputCls} !w-auto`}
                value={o.status}
                disabled={pending}
                aria-label={`Status of order ${o.number}`}
                onChange={(e) =>
                  start(async () => {
                    await setOrderStatus(o.id, e.target.value);
                    router.refresh();
                  })
                }
              >
                {(Object.keys(STATUS_LABEL) as Order["status"][]).map((s) => (
                  <option key={s} value={s} className="bg-[#16171c]">
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <ul className="space-y-1.5 text-[0.95rem] text-bone/90">
              {o.items.map((i) => (
                <li key={i.slug} className="flex justify-between gap-4">
                  <span>
                    {i.qty} × {i.name}
                  </span>
                  <span className="tabular-nums">{rupees(i.price * i.qty)}</span>
                </li>
              ))}
              <li className="flex justify-between gap-4 text-white/60">
                <span>Shipping</span>
                <span>{o.shipping ? rupees(o.shipping) : "Free"}</span>
              </li>
              <li className="flex justify-between gap-4 border-t border-white/15 pt-2 font-bold text-gold-hi">
                <span>Total</span>
                <span className="tabular-nums">{rupees(o.total)}</span>
              </li>
            </ul>
            <div className="text-[0.95rem] leading-relaxed text-bone/90">
              <p className="font-semibold">{o.customer.name}</p>
              <p>
                <a className="text-gold hover:underline" href={`tel:${o.customer.phone}`}>
                  {o.customer.phone}
                </a>
                {o.customer.email && ` · ${o.customer.email}`}
              </p>
              <p className="text-white/70">{[o.customer.address, o.customer.city, o.customer.state, o.customer.pincode].filter(Boolean).join(", ")}</p>
              {o.customer.note && <p className="mt-1 text-white/60">Note: {o.customer.note}</p>}
              {o.razorpayPaymentId && <p className="mt-1 font-mono text-xs text-white/50">Razorpay payment {o.razorpayPaymentId}</p>}
              {o.customer.phone && (
                <a className={`${btnGhost} mt-3`} target="_blank" rel="noopener noreferrer" href={waLink(o.customer.phone.replace(/\D/g, "").length === 10 ? `91${o.customer.phone.replace(/\D/g, "")}` : o.customer.phone, `Hello ${o.customer.name}, this is Golden Pearl Defense Systems about your order ${o.number}.`)}>
                  Message customer on WhatsApp
                </a>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** `drive`: Google Drive is connected, so applications that are not in the sheet yet can be saved to it. */
export function Inbox({ items, drive }: { items: Submission[]; drive: boolean }) {
  const router = useRouter();
  const [failed, setFailed] = useState<{ id: string; text: string } | null>(null);
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      router.refresh();
    });
  if (!items.length) return <p className="rounded-sm border border-dashed border-white/20 p-10 text-center text-white/60">No enquiries or applications yet.</p>;
  return (
    <ul className="space-y-4">
      {items.map((s) => (
        <li key={s.id} className={`border p-5 ${s.read ? "border-white/12 bg-white/[0.02]" : "border-gold/50 bg-gold/[0.06]"}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">
                {s.kind === "application" ? "Job application" : "Enquiry"}
                {!s.read && " · new"}
              </p>
              <p className="mt-1 text-lg font-bold text-bone">{s.name}</p>
              <p className="text-sm text-white/60">
                {when(s.at)}
                {s.drive && " · saved in Google Drive"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {s.kind === "application" && drive && !s.drive && (
                <button
                  type="button"
                  className={btnGhost}
                  disabled={pending}
                  onClick={() =>
                    act(async () => {
                      setFailed(null);
                      const res = await sendToDrive(s.id);
                      if ("error" in res) setFailed({ id: s.id, text: res.error ?? "That did not save." });
                    })
                  }
                >
                  Save to Google Drive
                </button>
              )}
              <button type="button" className={btnGhost} disabled={pending} onClick={() => act(() => markSubmission(s.id, !s.read))}>
                {s.read ? "Mark unread" : "Mark read"}
              </button>
              <button
                type="button"
                className={btnDanger}
                disabled={pending}
                onClick={() => {
                  if (window.confirm(`Delete the message from ${s.name}? This cannot be undone.`)) act(() => deleteSubmission(s.id));
                }}
              >
                Delete
              </button>
            </div>
          </div>
          {(failed?.id === s.id || s.driveError) && (
            <p role="alert" className="mt-4 rounded-sm border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              Not in Google Drive yet. {failed?.id === s.id ? failed.text : s.driveError}
            </p>
          )}
          <dl className="mt-4 grid gap-x-8 gap-y-2 text-[0.95rem] md:grid-cols-[10rem_1fr]">
            {[{ label: "Phone", value: s.phone }, { label: "Email", value: s.email }, ...s.fields]
              .filter((r) => r.value)
              .map((r, i) => (
                <div key={i} className="contents">
                  <dt className="text-white/55">{r.label}</dt>
                  <dd className="whitespace-pre-wrap break-words text-bone/90">
                    {/^https?:\/\/\S+$/i.test(r.value) ? (
                      <a href={r.value} target="_blank" rel="noopener noreferrer" className="text-gold underline hover:text-gold-hi">
                        {r.value}
                      </a>
                    ) : (
                      r.value
                    )}
                  </dd>
                </div>
              ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
