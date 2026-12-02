import Link from "next/link";

export default function NotFound() {
  return (
    <section className="grid-bg flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
      <p className="label text-gold">// Signal lost</p>
      <h1 className="display mt-6 text-[clamp(4rem,16vw,12rem)] text-white/10">404</h1>
      <p className="mt-2 text-bone/95">This page is not on the map.</p>
      <Link href="/" className="btn btn-gold mt-10">
        Return to base
      </Link>
    </section>
  );
}
