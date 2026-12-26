"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as queries from "@/db/queries";
import type { Transfer } from "@/lib/settle";
import {
  expenseInput,
  groupInput,
  MAX_EXPENSES,
  MAX_MEMBERS,
  memberName,
  readExpenseForm,
} from "@/lib/validation";

// Every action returns an error message to show, or undefined when it worked.

export async function createGroup(form: FormData) {
  const input = groupInput.safeParse({
    name: form.get("name"),
    members: form.get("members"),
  });
  if (!input.success) return input.error.issues[0].message;

  const id = await queries.insertGroup(input.data);
  if (!id) return "Hari ini sudah terlalu banyak grup baru. Coba lagi besok.";
  redirect(`/g/${id}`);
}

export async function addMember(groupId: string, form: FormData) {
  const name = memberName.safeParse(form.get("name"));
  if (!name.success) return name.error.issues[0].message;

  const result = await queries.insertMember(groupId, name.data);
  if (result === "duplicate") return "Nama itu sudah ada di grup";
  if (result === "full") return `Satu grup maksimal ${MAX_MEMBERS} orang`;
  revalidatePath(`/g/${groupId}`);
}

export async function addExpense(groupId: string, form: FormData) {
  const input = expenseInput.safeParse(readExpenseForm(form));
  if (!input.success) return input.error.issues[0].message;

  const result = await queries.saveExpense(groupId, input.data);
  if (result === "full") {
    return `Satu grup maksimal ${MAX_EXPENSES} pengeluaran`;
  }
  revalidatePath(`/g/${groupId}`);
}

export async function editExpense(
  groupId: string,
  expenseId: string,
  form: FormData,
) {
  const input = expenseInput.safeParse(readExpenseForm(form));
  if (!input.success) return input.error.issues[0].message;

  const result = await queries.saveExpense(groupId, input.data, expenseId);
  if (result === "missing") return "Pengeluaran ini sudah dihapus";
  revalidatePath(`/g/${groupId}`);
  redirect(`/g/${groupId}`);
}

export async function removeExpense(
  groupId: string,
  expenseId: string,
): Promise<undefined> {
  await queries.deleteExpense(groupId, expenseId);
  revalidatePath(`/g/${groupId}`);
}

export async function markPaid(groupId: string, transfer: Transfer) {
  const saved = await queries.insertPayment(groupId, transfer);
  revalidatePath(`/g/${groupId}`);
  if (!saved) return "Datanya sudah berubah. Cek lagi daftarnya.";
}

export async function undoPayment(
  groupId: string,
  paymentId: string,
): Promise<undefined> {
  await queries.deletePayment(groupId, paymentId);
  revalidatePath(`/g/${groupId}`);
}
