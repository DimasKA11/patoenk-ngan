import { ActionForm } from "@/components/action-form";
import { ExampleReceipt } from "@/components/example-receipt";
import { RecentGroups } from "@/components/recent-groups";
import { createGroup } from "./actions";

/** The home page: opened groups, the form for a new group, and an example. */
export default function Home() {
  return (
    <main className="mx-auto max-w-md px-4 py-12 wrap-anywhere lg:grid lg:max-w-5xl lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-12 lg:py-24">
      <div>
        <h1 className="text-5xl font-extrabold tracking-tight text-white lg:text-6xl">
          Patoenk-ngan
        </h1>
        <p className="mt-3 text-lg text-white lg:mt-5 lg:text-2xl">
          Catat pengeluaran bareng dan lihat{" "}
          <span className="font-semibold text-sun">siapa bayar ke siapa.</span>
        </p>
      </div>

      <div className="mt-10 space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
        <RecentGroups />
        <section className="receipt">
          <h2 className="receipt-title">Buat grup</h2>
          <ActionForm action={createGroup} className="mt-4 space-y-5">
            <label className="block font-medium">
              Nama grup
              <input
                name="name"
                required
                maxLength={50}
                placeholder="Liburan Bali"
                className="field"
              />
            </label>
            <label className="block font-medium">
              Anggota, satu nama per baris
              <textarea
                name="members"
                required
                rows={4}
                placeholder={"Dimas\nBudi\nSari"}
                className="field"
              />
            </label>
            <button className="button w-full">Buat grup</button>
          </ActionForm>
        </section>
      </div>

      {/* Below the form on phones, below the title on laptops. */}
      <div className="mt-12 lg:col-start-1 lg:mt-0">
        <ExampleReceipt />
      </div>
    </main>
  );
}
