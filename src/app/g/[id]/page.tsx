import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  addExpense,
  addMember,
  markPaid,
  removeExpense,
  undoPayment,
} from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { ExpenseForm } from "@/components/expense-form";
import { RememberGroup } from "@/components/recent-groups";
import { ShareButtons } from "@/components/share-buttons";
import { getGroup } from "@/db/queries";
import { groupPath } from "@/lib/group-link";
import { rupiah } from "@/lib/rupiah";

// Groups are private links, so keep them out of search engines.
export const metadata: Metadata = { robots: { index: false } };

/** The page /g/<link>: debts, expenses, payments and members of one group. */
export default async function GroupPage({ params }: PageProps<"/g/[id]">) {
  const { id } = await params;
  const group = await getGroup(id);
  if (!group) notFound();

  // Old, long links move on to the short one.
  const path = groupPath(group.id);
  if (path !== `/g/${id}`) redirect(path);

  const names = new Map(group.members.map((item) => [item.id, item.name]));
  const total = group.expenses.reduce((sum, item) => sum + item.amount, 0);

  /** The colored circle and name of a member. */
  function person(memberId: string) {
    const index = group!.members.findIndex((item) => item.id === memberId);
    const { name } = group!.members[index];
    return (
      <span className="flex min-w-0 items-center gap-2 font-semibold">
        <Avatar name={name} index={index} />
        <span className="min-w-0">{name}</span>
      </span>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 wrap-anywhere lg:max-w-5xl lg:py-12">
      <RememberGroup id={group.id} name={group.name} />
      <header className="text-white lg:flex lg:items-end lg:justify-between lg:gap-10">
        <div>
          <Link
            href="/"
            className="font-semibold text-sun underline-offset-4 hover:underline focus-visible:outline-sun"
          >
            Patoenk-ngan
          </Link>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
            {group.name}
          </h1>
          <p className="mt-3 max-w-md text-sm text-white/85">
            Simpan link halaman ini. Siapa pun yang membukanya bisa melihat dan
            mengubah grup ini.
          </p>
        </div>
        <ShareButtons
          summary={{
            groupName: group.name,
            total,
            debts: group.transfers.map(({ from, to, amount }) => ({
              from: names.get(from)!,
              to: names.get(to)!,
              amount,
            })),
          }}
        />
      </header>

      {/* One column on phones. On laptops the form moves to the right, next to
          the other parts. The last row takes the space the form has left. */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:grid-rows-[auto_auto_auto_auto_1fr]">
        <section className="receipt lg:col-start-1">
          <h2 className="receipt-title">Siapa bayar ke siapa</h2>
          {group.transfers.length === 0 &&
            (group.expenses.length === 0 ? (
              <p className="mt-4 text-gray-600">
                Belum ada utang. Catat dulu pengeluaran pertamanya.
              </p>
            ) : (
              <div className="py-6 text-center">
                <p className="stamp px-4 py-1 text-3xl">LUNAS</p>
                <p className="mt-4 text-gray-600">
                  Semua utang di grup ini sudah beres.
                </p>
              </div>
            ))}
          <ul className="receipt-rows">
            {group.transfers.map((transfer) => (
              <li key={`${transfer.from}-${transfer.to}`} className="py-4">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  {person(transfer.from)}
                  <span aria-hidden className="arrow">
                    →
                  </span>
                  <span className="sr-only">bayar ke</span>
                  {person(transfer.to)}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p
                    key={transfer.amount}
                    className="highlight -mx-1 rounded px-1 font-mono text-xl font-medium"
                  >
                    {rupiah(transfer.amount)}
                  </p>
                  <ActionForm action={markPaid.bind(null, group.id, transfer)}>
                    <button className="stamp-button">Tandai lunas</button>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="receipt lg:col-start-2 lg:row-span-5 lg:row-start-1">
          <h2 className="receipt-title">Tambah pengeluaran</h2>
          <ExpenseForm
            action={addExpense.bind(null, group.id)}
            members={group.members.map(({ id, name }) => ({ id, name }))}
          />
        </section>

        {group.expenses.length > 0 && (
          <section className="receipt lg:col-start-1">
            <h2 className="receipt-title">Daftar pengeluaran</h2>
            <ul className="receipt-rows">
              {group.expenses.map((expense) => (
                <li key={expense.id} className="py-4">
                  <div className="flex justify-between gap-4 font-semibold">
                    <h3>{expense.description}</h3>
                    <p className="shrink-0 font-mono font-medium">
                      {rupiah(expense.amount)}
                    </p>
                  </div>
                  <p className="text-sm text-gray-600">
                    Dibayar {names.get(expense.paidBy)}
                  </p>
                  <ul className="mt-2 text-sm">
                    {expense.parts.map((part) => (
                      <li
                        key={part.memberId}
                        className="flex justify-between gap-4"
                      >
                        <span>{names.get(part.memberId)}</span>
                        <span className="shrink-0 font-mono">
                          {rupiah(part.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex gap-5">
                    <Link
                      href={`${path}/edit/${expense.id}`}
                      className="text-button"
                    >
                      Edit
                    </Link>
                    <ActionForm
                      action={removeExpense.bind(null, group.id, expense.id)}
                      confirm={{
                        question: `Yakin mau hapus "${expense.description}"?`,
                        yes: "Ya, hapus",
                      }}
                    >
                      <button className="text-button">Hapus</button>
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ul>
            <p className="flex justify-between gap-4 border-t-2 border-dashed border-gray-300 pt-4 text-lg font-bold">
              Total
              <span className="font-mono font-medium">{rupiah(total)}</span>
            </p>
          </section>
        )}

        {group.payments.length > 0 && (
          <section className="receipt lg:col-start-1">
            <h2 className="receipt-title">Sudah dibayar</h2>
            <ul className="receipt-rows">
              {group.payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="font-semibold">
                      {names.get(payment.from)} ke {names.get(payment.to)}
                    </p>
                    <p className="font-mono">{rupiah(payment.amount)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="stamp text-sm">LUNAS</span>
                    <ActionForm
                      action={undoPayment.bind(null, group.id, payment.id)}
                      confirm={{
                        question: "Yakin mau batalkan tanda lunas ini?",
                        yes: "Ya, batalkan",
                      }}
                    >
                      <button className="text-button mt-1">Batalkan</button>
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="receipt lg:col-start-1">
          <h2 className="receipt-title">Anggota</h2>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
            {group.members.map((member) => (
              <li key={member.id}>{person(member.id)}</li>
            ))}
          </ul>
          <ActionForm
            action={addMember.bind(null, group.id)}
            className="mt-6 flex items-end gap-3"
          >
            <label className="block min-w-0 grow font-medium">
              Tambah anggota
              <input name="name" required maxLength={50} className="field" />
            </label>
            <button className="button">Tambah</button>
          </ActionForm>
        </section>
      </div>
    </main>
  );
}
