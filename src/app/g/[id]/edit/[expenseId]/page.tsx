import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editExpense } from "@/app/actions";
import { BackLink } from "@/components/back-link";
import { ExpenseForm } from "@/components/expense-form";
import { getGroup } from "@/db/queries";
import { groupPath } from "@/lib/group-link";

export const metadata: Metadata = { robots: { index: false } };

/** The page /g/<link>/edit/<expense id>: the expense form, already filled in. */
export default async function EditExpensePage({
  params,
}: PageProps<"/g/[id]/edit/[expenseId]">) {
  const { id, expenseId } = await params;
  const group = await getGroup(id);
  const expense = group?.expenses.find((item) => item.id === expenseId);
  if (!group || !expense) notFound();

  return (
    <main className="mx-auto max-w-md px-4 py-8 wrap-anywhere">
      <BackLink href={groupPath(group.id)} />
      <p className="mt-5 font-semibold text-sun">{group.name}</p>
      <section className="receipt mt-4">
        <h1 className="receipt-title">Edit pengeluaran</h1>
        <ExpenseForm
          action={editExpense.bind(null, group.id, expense.id)}
          members={group.members.map(({ id, name }) => ({ id, name }))}
          expense={{
            description: expense.description,
            amount: expense.amount,
            paidBy: expense.paidBy,
            shares: expense.shares,
          }}
        />
        <p className="mt-3 text-center">
          <Link href={groupPath(group.id)} className="text-button">
            Batal
          </Link>
        </p>
      </section>
    </main>
  );
}
