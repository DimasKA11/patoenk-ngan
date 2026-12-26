import { z } from "zod";

// These keep the free online database from filling up.
export const MAX_MEMBERS = 50;
export const MAX_EXPENSES = 500;
// All visitors together.
export const MAX_NEW_GROUPS_PER_DAY = 100;

// The messages below are shown to the user.

export const memberName = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(50, "Nama maksimal 50 huruf");

export const groupInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama grup wajib diisi")
    .max(50, "Nama grup maksimal 50 huruf"),
  // One name per line. Empty lines are skipped.
  members: z
    .string()
    .transform((text) => text.split("\n").filter((line) => line.trim()))
    .pipe(
      z
        .array(memberName)
        .min(2, "Isi minimal 2 nama")
        .max(MAX_MEMBERS, `Maksimal ${MAX_MEMBERS} orang`)
        .refine((names) => new Set(names).size === names.length, {
          message: "Ada nama yang sama",
        }),
    ),
});

// Accepts 50000 and 50.000. Anything else, like 50.5, is refused.
const rupiahText = z
  .string()
  .trim()
  .regex(/^(\d+|\d{1,3}(\.\d{3})+)$/, "Jumlah harus angka, contoh: 50.000")
  .transform((text) => Number(text.replaceAll(".", "")))
  .pipe(
    z
      .number()
      .min(1, "Jumlah harus lebih dari 0")
      .max(1_000_000_000, "Jumlah maksimal 1 miliar"),
  );

export const expenseInput = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Keterangan wajib diisi")
    .max(100, "Keterangan maksimal 100 huruf"),
  amount: rupiahText,
  paidBy: z.uuid("Pilih siapa yang bayar"),
  shares: z
    .array(z.object({ memberId: z.uuid(), weight: rupiahText }))
    .min(1, "Isi minimal satu orang yang ikut"),
});

/** Collects the fields of the expense form, ready for expenseInput. */
export function readExpenseForm(form: FormData) {
  const members = form.getAll("member").map(String);
  const byOrder = form.get("split") === "order";
  return {
    description: form.get("description"),
    amount: form.get("amount"),
    paidBy: form.get("paidBy"),
    shares: members
      .map((memberId) => ({
        memberId,
        weight: byOrder
          ? String(form.get(`order-${memberId}`) ?? "").trim()
          : form.has(`joins-${memberId}`)
            ? "1"
            : "",
      }))
      // Empty means this person does not share the expense.
      .filter((share) => share.weight !== ""),
  };
}

export type GroupInput = z.output<typeof groupInput>;
export type ExpenseInput = z.output<typeof expenseInput>;
