import { and, eq, sql } from "drizzle-orm";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test, vi } from "vitest";
import { groupPath } from "../lib/group-link";
import {
  MAX_EXPENSES,
  MAX_MEMBERS,
  MAX_NEW_GROUPS_PER_DAY,
} from "../lib/validation";
import { db } from "./client";
import {
  deleteExpense,
  deletePayment,
  getGroup,
  insertGroup,
  insertMember,
  insertPayment,
  saveExpense,
} from "./queries";
import { expenses, groups, members } from "./schema";

// Tests use an empty database in memory, never the one in .pglite.
vi.mock("./client", () => ({ db: drizzle() }));

beforeAll(() =>
  migrate(db as PgliteDatabase, { migrationsFolder: "./drizzle" }));

const equal = (ids: string[]) =>
  ids.map((memberId) => ({ memberId, weight: 1 }));

async function createGroup() {
  const id = (await insertGroup({
    name: "Bali",
    members: ["Budi", "Dimas", "Sari"],
  }))!;
  const load = async () => (await getGroup(id))!;
  const [budi, dimas, sari] = (await load()).members.map((item) => item.id);
  return { id, load, budi, dimas, sari, all: [budi, dimas, sari] };
}

test("goes from expenses to debts to paid", async () => {
  const { id, load, budi, dimas, sari, all } = await createGroup();
  const add = (paidBy: string, amount: number) =>
    saveExpense(id, { description: "Makan", amount, paidBy, shares: equal(all) });
  await add(dimas, 600000);
  await add(budi, 240000);
  await add(sari, 60000);

  const sariPays = { from: sari, to: dimas, amount: 240000 };
  const budiPays = { from: budi, to: dimas, amount: 60000 };
  expect((await load()).transfers).toEqual([sariPays, budiPays]);

  // Two clicks at the same time record only one payment.
  const clicks = [insertPayment(id, sariPays), insertPayment(id, sariPays)];
  expect((await Promise.all(clicks)).sort()).toEqual([false, true]);
  expect((await load()).transfers).toEqual([budiPays]);

  await insertPayment(id, budiPays);
  const settled = await load();
  expect(settled.transfers).toEqual([]);

  const payment = settled.payments.find((item) => item.from === sari)!;
  await deletePayment(id, payment.id);
  expect((await load()).transfers).toEqual([sariPays]);
});

test("keeps what each person ordered", async () => {
  const { id, load, budi, dimas, sari } = await createGroup();
  await saveExpense(id, {
    description: "Makan malam",
    amount: 110000,
    paidBy: dimas,
    shares: [
      { memberId: budi, weight: 20000 },
      { memberId: sari, weight: 80000 },
    ],
  });
  const group = await load();
  expect(group.expenses[0].parts).toEqual([
    { memberId: budi, amount: 22000 },
    { memberId: sari, amount: 88000 },
  ]);
  expect(group.transfers).toEqual([
    { from: sari, to: dimas, amount: 88000 },
    { from: budi, to: dimas, amount: 22000 },
  ]);
});

test("replaces an edited expense and its shares", async () => {
  const { id, load, budi, dimas, sari, all } = await createGroup();
  const input = {
    description: "Makan",
    amount: 90000,
    paidBy: dimas,
    shares: equal(all),
  };
  await saveExpense(id, input);
  const [expense] = (await load()).expenses;

  const edited = {
    description: "Makan malam",
    amount: 50000,
    paidBy: budi,
    shares: [{ memberId: sari, weight: 50000 }],
  };
  expect(await saveExpense(id, edited, expense.id)).toBe("saved");
  const group = await load();
  expect(group.expenses).toHaveLength(1);
  expect(group.expenses[0]).toMatchObject({
    id: expense.id,
    description: "Makan malam",
    parts: [{ memberId: sari, amount: 50000 }],
  });
  expect(group.transfers).toEqual([{ from: sari, to: budi, amount: 50000 }]);

  // Another group cannot edit it, and a deleted expense stays deleted.
  const other = await createGroup();
  const theirs = { ...input, paidBy: other.dimas, shares: equal(other.all) };
  expect(await saveExpense(other.id, theirs, expense.id)).toBe("missing");
  await deleteExpense(id, expense.id);
  expect(await saveExpense(id, edited, expense.id)).toBe("missing");
  expect((await load()).expenses).toEqual([]);
});

test("deletes an expense together with its shares", async () => {
  const { id, load, dimas, all } = await createGroup();
  await saveExpense(id, {
    description: "Bensin",
    amount: 100,
    paidBy: dimas,
    shares: equal(all),
  });
  const [expense] = (await load()).expenses;
  expect(expense.shares).toHaveLength(3);

  const other = await createGroup();
  await deleteExpense(other.id, expense.id);
  expect((await load()).expenses).toHaveLength(1);

  await deleteExpense(id, expense.id);
  const after = await load();
  expect(after.expenses).toEqual([]);
  expect(after.transfers).toEqual([]);
});

test("refuses people from another group", async () => {
  const { id, load, dimas } = await createGroup();
  const other = await createGroup();
  const expense = { description: "Tiket", amount: 100 };
  await expect(
    saveExpense(id, { ...expense, paidBy: other.dimas, shares: equal([dimas]) }),
  ).rejects.toThrow();
  await expect(
    saveExpense(id, { ...expense, paidBy: dimas, shares: equal([other.dimas]) }),
  ).rejects.toThrow();
  expect((await load()).expenses).toEqual([]);
});

test("adds a member once", async () => {
  const { id, load } = await createGroup();
  expect(await insertMember(id, "Rina")).toBe("saved");
  expect(await insertMember(id, "Rina")).toBe("duplicate");
  expect((await load()).members.map((item) => item.name)).toEqual([
    "Budi",
    "Dimas",
    "Sari",
    "Rina",
  ]);
});

test("stops at the limits of a group", async () => {
  const { id, dimas, all } = await createGroup();
  const input = {
    description: "Parkir",
    amount: 1000,
    paidBy: dimas,
    shares: equal(all),
  };
  // Fill the group up to one below each limit.
  await db.insert(members).values(
    Array.from({ length: MAX_MEMBERS - 4 }, (_, index) => ({
      groupId: id,
      name: `Teman ${index}`,
    })),
  );
  await db.insert(expenses).values(
    Array.from({ length: MAX_EXPENSES - 1 }, () => ({
      groupId: id,
      description: "Isi",
      amount: 1000,
      paidBy: dimas,
    })),
  );

  expect(await insertMember(id, "Terakhir")).toBe("saved");
  expect(await insertMember(id, "Kelebihan")).toBe("full");
  expect(await saveExpense(id, input)).toBe("saved");
  expect(await saveExpense(id, input)).toBe("full");

  // A full group can still be edited, and other groups are not affected.
  const [last] = await db
    .select()
    .from(expenses)
    .where(
      and(eq(expenses.groupId, id), eq(expenses.description, "Parkir")),
    );
  expect(await saveExpense(id, input, last.id)).toBe("saved");
  const other = await createGroup();
  expect(await insertMember(other.id, "Rina")).toBe("saved");
});

test("stops new groups at the daily limit", async () => {
  const input = { name: "Baru", members: ["Budi", "Sari"] };
  // Make all groups from the other tests old, so they no longer count.
  await db
    .update(groups)
    .set({ createdAt: sql`now() - interval '25 hours'` });
  await db.insert(groups).values(
    Array.from({ length: MAX_NEW_GROUPS_PER_DAY - 1 }, () => ({ name: "Isi" })),
  );

  const last = await insertGroup(input);
  expect(last).toBeDefined();
  expect(await insertGroup(input)).toBeUndefined();
  // Existing groups keep working.
  expect(await insertMember(last!, "Rina")).toBe("saved");

  await db
    .update(groups)
    .set({ createdAt: sql`now() - interval '25 hours'` });
  expect(await insertGroup(input)).toBeDefined();
});

test("finds a group by its short link", async () => {
  const { id } = await createGroup();
  await createGroup();
  expect((await getGroup(groupPath(id).slice("/g/".length)))?.id).toBe(id);
});

test("returns undefined for an unknown group", async () => {
  expect(
    await getGroup("00000000-0000-4000-8000-000000000000"),
  ).toBeUndefined();
  expect(await getGroup("000000000000")).toBeUndefined();
  expect(await getGroup("salah")).toBeUndefined();
});
