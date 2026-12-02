import type { CSSProperties } from "react";
import type { Org, TeamMember } from "@/lib/schemas";
import { Arrow, Reveal } from "./ui";

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** The team split into tiers, top of the company first: Leadership, then the other groups in the order they first appear. */
export function tiersOf(team: TeamMember[]) {
  const groupOf = (m: TeamMember) => m.group || "Team";
  const names = [...new Set(team.map(groupOf))].sort((a, b) => Number(b === "Leadership") - Number(a === "Leadership"));
  return names.map((name) => ({ name, members: team.filter((m) => groupOf(m) === name) }));
}

const LINE = "bg-gold/55";

/**
 * A person in the chart: portrait photo (or initials when none is uploaded) over a caption with name, post and focus.
 * `drop` draws the short line from the rail above down to this card: "all" at every width, "wide" on desktop only.
 */
export function PersonCard({ m, i, lead = false, drop, nameAs: Name = "h3" }: { m: TeamMember; i: number; lead?: boolean; drop?: "all" | "wide"; nameAs?: "h3" | "h4" }) {
  return (
    <Reveal as="li" delay={(i % 4) * 90} className="group relative flex flex-col">
      {drop && <span aria-hidden="true" className={`absolute -top-6 left-1/2 h-6 w-px lg:-top-8 lg:h-8 ${LINE} ${drop === "wide" ? "hidden lg:block" : ""}`} />}
      <div className="bracket flex flex-1 flex-col bg-coal ring-1 ring-white/14 transition-shadow duration-500 group-hover:ring-gold/60">
        <div className="relative aspect-[4/5] overflow-hidden">
          {m.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={m.photo}
              alt={m.name}
              loading="lazy"
              className="h-full w-full object-cover object-[50%_20%] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_25%,rgba(246,217,138,0.22),rgba(212,164,55,0.06)_60%,transparent)]">
              <span className="display gold-text text-5xl">{initials(m.name)}</span>
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
        </div>
        <div className="flex flex-1 flex-col border-t border-white/14 p-3.5 md:p-5">
          <Name className={`display leading-[1.1] ${lead ? "text-[0.95rem] md:text-[1.1rem]" : "text-[0.9rem] md:text-[1.02rem]"}`}>{m.name}</Name>
          <p className="label mt-2.5 !text-[0.66rem] leading-relaxed !tracking-[0.12em] text-gold md:!text-[0.72rem]">{m.role}</p>
          {m.focus && <p className="mt-2 text-[0.82rem] leading-snug text-ash md:text-sm">{m.focus}</p>}
        </div>
      </div>
    </Reveal>
  );
}

/**
 * The team as an organisation chart. Each group is a level: a title plate, a rail, and a drop to every person on
 * the first row; a trunk joins one level to the next. Phones show two people a row, desktop up to four.
 * `level` is the heading level of the title plates, so the outline stays right on both the home page and /team.
 */
export function TeamHierarchy({ team, level = 2 }: { team: TeamMember[]; level?: 2 | 3 }) {
  const tiers = tiersOf(team);
  const Title = level === 2 ? "h2" : "h3";
  return (
    <div>
      {tiers.map((tier, t) => {
        const n = tier.members.length;
        const wide = Math.min(n, 4); // columns on desktop
        const narrow = Math.min(n, 2); // columns on phones and tablets
        // The rail runs from the middle of the first card to the middle of the last one on the row.
        const inset = (cols: number, gapRem: number) => `calc((100% - ${(cols - 1) * gapRem}rem) / ${2 * cols})`;
        return (
          <div key={tier.name}>
            <div className="flex flex-col items-center">
              {t > 0 && <span aria-hidden="true" className="h-10 w-px bg-gradient-to-b from-transparent to-gold/55 md:h-14" />}
              <Title className="label flex items-center gap-3 border border-gold/55 bg-ink px-5 py-3 text-bone">
                <span className="text-gold">{String(t + 1).padStart(2, "0")}</span>
                <span aria-hidden="true" className="h-3 w-px bg-gold/60" />
                {tier.name}
              </Title>
              <span aria-hidden="true" className={`h-6 w-px lg:h-8 ${LINE}`} />
            </div>
            <div
              className="relative mx-auto w-full max-w-[calc(var(--narrow)*16rem)] pt-6 lg:max-w-[calc(var(--wide)*var(--unit))] lg:pt-8"
              style={{ "--narrow": narrow, "--wide": wide, "--unit": t === 0 ? "18.5rem" : "17rem" } as CSSProperties}
            >
              {narrow > 1 && <span aria-hidden="true" className={`absolute top-0 h-px lg:hidden ${LINE}`} style={{ left: inset(narrow, 0.75), right: inset(narrow, 0.75) }} />}
              {wide > 1 && <span aria-hidden="true" className={`absolute top-0 hidden h-px lg:block ${LINE}`} style={{ left: inset(wide, 1.5), right: inset(wide, 1.5) }} />}
              <ul className={`grid gap-x-3 gap-y-3 lg:grid-cols-[repeat(var(--wide),minmax(0,1fr))] lg:gap-6 ${narrow === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {tier.members.map((m, i) => (
                  <PersonCard key={m.id} m={m} i={i} lead={t === 0} drop={i < narrow ? "all" : i < wide ? "wide" : undefined} nameAs={level === 2 ? "h3" : "h4"} />
                ))}
              </ul>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** An institution or partner: logo on a light plate (logos are drawn for white), photo, and description. */
export function OrgCard({ o, i, detailed = false }: { o: Org; i: number; detailed?: boolean }) {
  return (
    <Reveal delay={i * 130} className="bracket group relative flex flex-col overflow-hidden bg-coal">
      {detailed && o.image && (
        <div className="relative aspect-[16/9] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={o.image} alt={`${o.name}, ${o.city}`} className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-t from-coal via-coal/10 to-transparent" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-7 md:p-10">
        <div className="flex h-24 w-full max-w-[22rem] items-center justify-center rounded-sm bg-[#fff] px-5 py-3">
          {o.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={o.logo} alt={`${o.name} logo`} className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="display text-2xl text-black">{o.short || o.name}</span>
          )}
        </div>
        <p className="label mt-8 text-gold">
          {[o.kind, o.city].filter(Boolean).join(" · ")}
        </p>
        <h3 className="display mt-3 text-2xl leading-tight md:text-[1.75rem]">{o.name}</h3>
        {detailed && o.about && <p className="mt-4 leading-relaxed text-bone/95">{o.about}</p>}
        {o.url && (
          <a href={o.url} target="_blank" rel="noopener noreferrer" className="label mt-auto inline-flex items-center gap-2 pt-8 text-bone hover:text-gold">
            Visit website <Arrow />
          </a>
        )}
      </div>
    </Reveal>
  );
}
