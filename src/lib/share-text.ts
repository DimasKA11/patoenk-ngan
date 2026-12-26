import { rupiah } from "./rupiah";

type Summary = {
  groupName: string;
  /** All expenses together, in rupiah. */
  total: number;
  /** Names, not ids. */
  debts: { from: string; to: string; amount: number }[];
};

/** The message for a chat group. WhatsApp shows *text* in bold. */
export function shareText({ groupName, total, debts }: Summary, url: string) {
  const lines = [`*${groupName}*`];
  if (total === 0) {
    lines.push("Catat pengeluaran bareng di sini:");
  } else {
    lines.push(`Total ${rupiah(total)}`, "");
    if (debts.length === 0) lines.push("Semua sudah lunas.");
    for (const { from, to, amount } of debts) {
      lines.push(`${from} bayar ke ${to}: ${rupiah(amount)}`);
    }
    lines.push("", "Rinciannya:");
  }
  return [...lines, url].join("\n");
}
