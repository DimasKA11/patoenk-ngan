import { rupiah } from "@/lib/rupiah";
import { settle } from "@/lib/settle";

// A dinner for three: the orders add up to 100.000, tax makes it 110.000.
const orders = [
  { memberId: "Dimas", weight: 40000 },
  { memberId: "Budi", weight: 35000 },
  { memberId: "Sari", weight: 25000 },
];
const total = 110000;
const ordered = orders.reduce((sum, order) => sum + order.weight, 0);
const debts = settle(
  orders.map((order) => order.memberId),
  [{ paidBy: "Dimas", amount: total, shares: orders }],
);

/** Shows new visitors what the app does. Uses the real calculation. */
export function ExampleReceipt() {
  return (
    <section className="receipt mx-auto max-w-sm -rotate-2 text-sm transition-[rotate] duration-300 motion-safe:hover:rotate-0">
      <h2 className="receipt-title">Contoh: makan malam bertiga</h2>
      <ul className="mt-3 space-y-1">
        {orders.map((order) => (
          <Row key={order.memberId} label={`Pesanan ${order.memberId}`}>
            {rupiah(order.weight)}
          </Row>
        ))}
        <Row label="Pajak">{rupiah(total - ordered)}</Row>
      </ul>
      <p className="mt-3 flex justify-between gap-4 border-t-2 border-dashed border-gray-300 pt-3 text-base font-bold">
        Dibayar Dimas
        <span className="font-mono font-medium">{rupiah(total)}</span>
      </p>

      <h3 className="mt-6 font-bold">Hasilnya</h3>
      <ul className="receipt-rows">
        {debts.map((debt, index) => (
          <li
            key={debt.from}
            className="flex items-center justify-between gap-4 py-3"
          >
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {debt.from} bayar ke {debt.to}
              {/* The first one is shown as paid, stamped after printing. */}
              {index === 0 && (
                <span className="stamp text-xs [animation-delay:1s]">LUNAS</span>
              )}
            </span>
            <span className="shrink-0 font-mono text-base font-medium">
              {rupiah(debt.amount)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One line of the receipt: a name on the left, an amount on the right. */
function Row({ label, children }: { label: string; children: string }) {
  return (
    <li className="flex justify-between gap-4">
      {label}
      <span className="shrink-0 font-mono">{children}</span>
    </li>
  );
}
