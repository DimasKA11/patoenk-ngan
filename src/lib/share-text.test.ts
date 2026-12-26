import { expect, test } from "vitest";
import { shareText } from "./share-text";

const url = "https://example.com/g/1";
// Intl puts a non-breaking space after Rp. Use a normal one to compare.
const text = (...input: Parameters<typeof shareText>) =>
  shareText(...input).replaceAll("\u00a0", " ");

test("lists who pays whom", () => {
  const debts = [
    { from: "Sari", to: "Dimas", amount: 240000 },
    { from: "Budi", to: "Dimas", amount: 60000 },
  ];
  expect(text({ groupName: "Bali", total: 900000, debts }, url)).toBe(
    `*Bali*
Total Rp 900.000

Sari bayar ke Dimas: Rp 240.000
Budi bayar ke Dimas: Rp 60.000

Rinciannya:
${url}`,
  );
});

test("says so when everything is paid", () => {
  expect(text({ groupName: "Bali", total: 900000, debts: [] }, url)).toContain(
    "Semua sudah lunas.",
  );
});

test("invites people to a group without expenses", () => {
  expect(text({ groupName: "Bali", total: 0, debts: [] }, url)).toBe(
    `*Bali*\nCatat pengeluaran bareng di sini:\n${url}`,
  );
});
