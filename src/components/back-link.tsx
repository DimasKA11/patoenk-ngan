import Link from "next/link";

/** The "Kembali" button at the top of a page. */
export function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="group inline-block rounded-lg border-2 border-white/70 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white hover:text-ink focus-visible:outline-white active:scale-95"
    >
      <span
        aria-hidden
        className="inline-block transition group-hover:-translate-x-1"
      >
        ←
      </span>{" "}
      Kembali
    </Link>
  );
}
