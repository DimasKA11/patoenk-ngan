import { split, type Share } from "./split";

export type Expense = {
  paidBy: string;
  /** Whole rupiah, never decimals. */
  amount: number;
  shares: Share[];
};

export type Transfer = { from: string; to: string; amount: number };

/** Returns who should pay whom so that everyone in the group is even. */
export function settle(members: string[], expenses: Expense[]): Transfer[] {
  const balances = getBalances(members, expenses);
  const transfers: Transfer[] = [];

  // The largest debtor pays the largest creditor until all balances are 0.
  // Every round clears at least one person, so n members need at most n-1
  // transfers. That is short, but not always the fewest possible.
  while (true) {
    let from = members[0];
    let to = members[0];
    for (const member of members) {
      if (balances[member] < balances[from]) from = member;
      if (balances[member] > balances[to]) to = member;
    }
    if (from === to) return transfers;

    const amount = Math.min(-balances[from], balances[to]);
    balances[from] += amount;
    balances[to] -= amount;
    transfers.push({ from, to, amount });
  }
}

/** Positive: gets money back. Negative: still owes money. All add up to 0. */
function getBalances(members: string[], expenses: Expense[]) {
  const balances = Object.fromEntries(members.map((member) => [member, 0]));

  for (const { paidBy, amount, shares } of expenses) {
    if (!members.includes(paidBy)) {
      throw new Error("Payer must be a group member");
    }
    balances[paidBy] += amount;
    for (const part of split(members, amount, shares)) {
      balances[part.memberId] -= part.amount;
    }
  }

  return balances;
}
