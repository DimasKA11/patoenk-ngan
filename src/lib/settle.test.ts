import { expect, test } from "vitest";
import { settle } from "./settle";

const members = ["Dimas", "Budi", "Sari"];
const equal = (names: string[]) =>
  names.map((memberId) => ({ memberId, weight: 1 }));

test("settles three people who each paid something", () => {
  const expenses = [
    { paidBy: "Dimas", amount: 600000, shares: equal(members) },
    { paidBy: "Budi", amount: 240000, shares: equal(members) },
    { paidBy: "Sari", amount: 60000, shares: equal(members) },
  ];
  expect(settle(members, expenses)).toEqual([
    { from: "Sari", to: "Dimas", amount: 240000 },
    { from: "Budi", to: "Dimas", amount: 60000 },
  ]);
});

test("uses a different amount for each person", () => {
  const shares = [
    { memberId: "Budi", weight: 20000 },
    { memberId: "Sari", weight: 80000 },
  ];
  expect(settle(members, [{ paidBy: "Dimas", amount: 110000, shares }])).toEqual([
    { from: "Sari", to: "Dimas", amount: 88000 },
    { from: "Budi", to: "Dimas", amount: 22000 },
  ]);
});

test("charges only the members who share the expense", () => {
  expect(
    settle(members, [
      { paidBy: "Dimas", amount: 50000, shares: equal(["Dimas", "Sari"]) },
    ]),
  ).toEqual([{ from: "Sari", to: "Dimas", amount: 25000 }]);
});

test("pays back in full a payer who is not a sharer", () => {
  expect(
    settle(members, [
      { paidBy: "Dimas", amount: 50000, shares: equal(["Budi", "Sari"]) },
    ]),
  ).toEqual([
    { from: "Budi", to: "Dimas", amount: 25000 },
    { from: "Sari", to: "Dimas", amount: 25000 },
  ]);
});

test("returns nothing when everyone is already even", () => {
  const expenses = members.map((paidBy) => ({
    paidBy,
    amount: 30000,
    shares: equal(members),
  }));
  expect(settle(members, expenses)).toEqual([]);
});

test("returns nothing without expenses", () => {
  expect(settle(members, [])).toEqual([]);
  expect(settle([], [])).toEqual([]);
});

test("leaves every balance at 0 in at most n-1 transfers", () => {
  const group = ["A", "B", "C", "D", "E"];
  const expenses = [
    { paidBy: "A", amount: 100001, shares: equal(group) },
    { paidBy: "B", amount: 77777, shares: equal(["C", "D", "E"]) },
    { paidBy: "C", amount: 1, shares: equal(["A", "B"]) },
    { paidBy: "A", amount: 33334, shares: equal(["E", "B", "D"]) },
  ];
  const transfers = settle(group, expenses);
  expect(transfers.length).toBeLessThanOrEqual(group.length - 1);

  // Worked out by hand: paid minus owed for each member.
  const left: Record<string, number> = {
    A: 133335 - 20002,
    B: 77777 - 20000 - 11112,
    C: 1 - 20000 - 25926,
    D: -20000 - 25926 - 11111,
    E: -20000 - 25925 - 11111,
  };
  for (const { from, to, amount } of transfers) {
    left[from] += amount;
    left[to] -= amount;
  }
  expect(Object.values(left)).toEqual([0, 0, 0, 0, 0]);
});

test("rejects a payer who is not a member", () => {
  expect(() =>
    settle(members, [
      { paidBy: "Orang lain", amount: 1000, shares: equal(members) },
    ]),
  ).toThrow();
});
