import Link from "next/link";

/** Shown for a wrong link, or a group that does not exist. */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="receipt">
        <h1 className="text-2xl font-extrabold">Halaman tidak ditemukan</h1>
        <p className="mt-2 mb-6">
          Cek lagi link-nya. Mungkin ada huruf yang terpotong.
        </p>
        <Link href="/" className="button inline-block">
          Ke halaman utama
        </Link>
      </div>
    </main>
  );
}
