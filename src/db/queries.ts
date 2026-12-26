import { and, asc, between, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { idRange } from "../lib/group-link";
import { settle, type Transfer } from "../lib/settle";
import { split } from "../lib/split";
import {
  MAX_EXPENSES,
  MAX_MEMBERS,
  MAX_NEW_GROUPS_PER_DAY,
  type ExpenseInput,
  type GroupInput,
} from "../lib/validation";
import { db } from "./client";
import { expenses, expenseShares, groups, members, payments } from "./schema";

/**
 * Everything the group page shows, or undefined if the group does not exist.
 * Accepts the code from the link or the whole id.
 */
export async function getGroup(
  link: string,
  // Inside a transaction, pass the transaction here instead of db.
  connection: Pick<typeof db, "select"> = db,
) {
  // Postgres refuses text that is not a valid id, so check it first.
  const range = idRange(link);
  if (!range) return undefined;

  const [group] = await connection
    .select()
    .from(groups)
    .where(between(groups.id, range[0], range[1]));
  if (!group) return undefined;
  const groupId = group.id;

  // One by one, because a transaction can only run one query at a time.
  const memberRows = await connection
    .select()
    .from(members)
    .where(eq(members.groupId, groupId))
    .orderBy(asc(members.createdAt), asc(members.name));
  const expenseRows = await connection
    .select()
    .from(expenses)
    .where(eq(expenses.groupId, groupId))
    .orderBy(desc(expenses.createdAt));
  const shareRows = await connection
    .select({
      expenseId: expenseShares.expenseId,
      memberId: expenseShares.memberId,
      weight: expenseShares.weight,
    })
    .from(expenseShares)
    .innerJoin(expenses, eq(expenses.id, expenseShares.expenseId))
    .where(eq(expenses.groupId, groupId));
  const paymentRows = await connection
    .select()
    .from(payments)
    .where(eq(payments.groupId, groupId))
    .orderBy(desc(payments.createdAt));

  const memberIds = memberRows.map((member) => member.id);
  const expensesWithShares = expenseRows.map((expense) => {
    const shares = shareRows.filter((share) => share.expenseId === expense.id);
    // parts: what each person carries of this expense, in rupiah.
    const parts = split(memberIds, expense.amount, shares);
    return { ...expense, shares, parts };
  });

  // Paying a debt has the same effect as an expense that only the receiver
  // shares, so both go into the same calculation.
  const transfers = settle(memberIds, [
    ...expensesWithShares,
    ...paymentRows.map(({ from, to, amount }) => ({
      paidBy: from,
      amount,
      shares: [{ memberId: to, weight: 1 }],
    })),
  ]);

  return {
    ...group,
    members: memberRows,
    expenses: expensesWithShares,
    payments: paymentRows,
    transfers,
  };
}

/** Returns the id, or undefined if too many groups were made in 24 hours. */
export async function insertGroup(input: GroupInput) {
  // shortcut: one limit for everyone, so one person can use it up for a day.
  // Limit per visitor once that happens.
  const newGroups = await db.$count(
    groups,
    gt(groups.createdAt, sql`now() - interval '24 hours'`),
  );
  if (newGroups >= MAX_NEW_GROUPS_PER_DAY) return undefined;

  return db.transaction(async (tx) => {
    const [group] = await tx
      .insert(groups)
      .values({ name: input.name })
      .returning();
    await tx
      .insert(members)
      .values(input.members.map((name) => ({ groupId: group.id, name })));
    return group.id;
  });
}

/** Makes changes to the same group wait for each other until tx is done. */
async function lockGroup(tx: Pick<typeof db, "select">, groupId: string) {
  await tx.select().from(groups).where(eq(groups.id, groupId)).for("update");
}

/** Adds a member. Returns "saved", "duplicate" or "full". */
export async function insertMember(groupId: string, name: string) {
  return db.transaction(async (tx) => {
    await lockGroup(tx, groupId);
    const count = await tx.$count(members, eq(members.groupId, groupId));
    if (count >= MAX_MEMBERS) return "full";

    const rows = await tx
      .insert(members)
      .values({ groupId, name })
      .onConflictDoNothing()
      .returning();
    return rows.length > 0 ? "saved" : "duplicate";
  });
}

/**
 * Adds an expense, or replaces an existing one when expenseId is given.
 * Returns "saved", "full", or "missing" if that expense no longer exists.
 */
export async function saveExpense(
  groupId: string,
  input: ExpenseInput,
  expenseId?: string,
) {
  const { shares, ...expense } = input;
  const people = [
    ...new Set([expense.paidBy, ...shares.map((share) => share.memberId)]),
  ];

  return db.transaction(async (tx) => {
    // The ids come from the browser, so check that they belong to this group.
    const found = await tx
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.groupId, groupId), inArray(members.id, people)));
    if (found.length !== people.length) {
      throw new Error("Payer and sharers must be group members");
    }

    if (!expenseId) {
      await lockGroup(tx, groupId);
      const count = await tx.$count(expenses, eq(expenses.groupId, groupId));
      if (count >= MAX_EXPENSES) return "full";
    }

    const [saved] = expenseId
      ? await tx
          .update(expenses)
          .set(expense)
          .where(and(eq(expenses.id, expenseId), eq(expenses.groupId, groupId)))
          .returning()
      : await tx
          .insert(expenses)
          .values({ ...expense, groupId })
          .returning();
    if (!saved) return "missing";

    // A new expense has no shares yet, so this only clears edited ones.
    await tx.delete(expenseShares).where(eq(expenseShares.expenseId, saved.id));
    await tx
      .insert(expenseShares)
      .values(shares.map((share) => ({ ...share, expenseId: saved.id })));
    return "saved";
  });
}

/** Deletes an expense. The database deletes its shares along with it. */
export async function deleteExpense(groupId: string, expenseId: string) {
  await db
    .delete(expenses)
    .where(and(eq(expenses.id, expenseId), eq(expenses.groupId, groupId)));
}

/** Returns false if this debt no longer exists, for example after a double click. */
export async function insertPayment(groupId: string, transfer: Transfer) {
  return db.transaction(async (tx) => {
    // So two clicks at the same time are handled one by one.
    await lockGroup(tx, groupId);

    const group = await getGroup(groupId, tx);
    const { from, to, amount } = transfer;
    const stillOwed = group?.transfers.some(
      (item) => item.from === from && item.to === to && item.amount === amount,
    );
    if (!stillOwed) return false;

    await tx.insert(payments).values({ groupId, from, to, amount });
    return true;
  });
}

/** Deletes a payment, so the debt counts again. */
export async function deletePayment(groupId: string, paymentId: string) {
  await db
    .delete(payments)
    .where(and(eq(payments.id, paymentId), eq(payments.groupId, groupId)));
}
