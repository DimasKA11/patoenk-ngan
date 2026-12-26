import { expect, test } from "vitest";
import { expenseInput, groupInput, readExpenseForm } from "./validation";

const amount = expenseInput.shape.amount;

test("reads amounts with or without thousand separators", () => {
  expect(amount.parse("50000")).toBe(50000);
  expect(amount.parse("50.000")).toBe(50000);
  expect(amount.parse(" 1.250.000 ")).toBe(1250000);
});

test("refuses amounts that could be misread", () => {
  for (const text of ["", "0", "-5", "50.5", "50,000", "1.0000", "5e3"]) {
    expect(amount.safeParse(text).success).toBe(false);
  }
});

test("reads one member per line and refuses repeated names", () => {
  const parse = (members: string) =>
    groupInput.safeParse({ name: "Bali", members });
  expect(parse("Dimas\r\n Budi \n\nSari").data?.members).toEqual([
    "Dimas",
    "Budi",
    "Sari",
  ]);
  expect(parse("Dimas\nDimas ").success).toBe(false);
  expect(parse("Dimas").success).toBe(false);
});

test("reads equal shares or orders from the expense form", () => {
  const form = new FormData();
  for (const id of ["a", "b", "c"]) form.append("member", id);
  form.set("joins-a", "on");
  form.set("joins-c", "on");
  form.set("order-a", "");
  form.set("order-b", " 25.000 ");

  form.set("split", "equal");
  expect(readExpenseForm(form).shares).toEqual([
    { memberId: "a", weight: "1" },
    { memberId: "c", weight: "1" },
  ]);
  form.set("split", "order");
  expect(readExpenseForm(form).shares).toEqual([
    { memberId: "b", weight: "25.000" },
  ]);
});
