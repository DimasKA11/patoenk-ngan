import { expect, test } from "vitest";
import { split } from "./split";

const members = ["Dimas", "Budi", "Sari"];
const amounts = (amount: number, weights: Record<string, number>) =>
  split(
    members,
    amount,
    Object.entries(weights).map(([memberId, weight]) => ({ memberId, weight })),
  ).map((part) => [part.memberId, part.amount]);

test("charges everyone their own order when there are no extra costs", () => {
  expect(amounts(75000, { Dimas: 25000, Budi: 50000 })).toEqual([
    ["Dimas", 25000],
    ["Budi", 50000],
  ]);
});

test("spreads tax and discounts by order size", () => {
  // 10% tax on top of 100000.
  expect(amounts(110000, { Dimas: 20000, Budi: 30000, Sari: 50000 })).toEqual([
    ["Dimas", 22000],
    ["Budi", 33000],
    ["Sari", 55000],
  ]);
  // 20% discount.
  expect(amounts(80000, { Dimas: 25000, Sari: 75000 })).toEqual([
    ["Dimas", 20000],
    ["Sari", 60000],
  ]);
});

test("gives leftover rupiah to the first sharers in member order", () => {
  const expected = [
    ["Dimas", 34],
    ["Budi", 34],
    ["Sari", 33],
  ];
  expect(amounts(101, { Dimas: 1, Budi: 1, Sari: 1 })).toEqual(expected);
  expect(amounts(101, { Sari: 1, Budi: 1, Dimas: 1 })).toEqual(expected);
});

test("always adds up to the amount, also for very large numbers", () => {
  for (const amount of [1, 2, 99999, 123457, 999_999_999]) {
    const parts = amounts(amount, {
      Dimas: 999_999_937,
      Budi: 333_333_331,
      Sari: 7,
    });
    expect(parts.reduce((sum, [, part]) => sum + Number(part), 0)).toBe(amount);
  }
});

test("rejects data that would make the totals wrong", () => {
  const dimas = { memberId: "Dimas", weight: 1 };
  expect(() => split(members, 10.5, [dimas])).toThrow();
  expect(() => split(members, 0, [dimas])).toThrow();
  expect(() => split(members, 100, [])).toThrow();
  expect(() => split(members, 100, [dimas, dimas])).toThrow();
  expect(() => split(members, 100, [{ ...dimas, weight: 0 }])).toThrow();
  expect(() => split(members, 100, [{ ...dimas, weight: 1.5 }])).toThrow();
  expect(() =>
    split(members, 100, [{ memberId: "Orang lain", weight: 1 }]),
  ).toThrow();
});
