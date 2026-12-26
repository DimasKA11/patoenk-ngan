/**
 * How much of an expense one person carries, compared to the others.
 * Equal split: 1 for everyone. By order: the price of what they ordered.
 */
export type Share = { memberId: string; weight: number };

/**
 * Splits an amount by weight into whole rupiah that always add up to it.
 * With orders as weights, tax, delivery and discounts are spread by order size.
 */
export function split(members: string[], amount: number, shares: Share[]) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Amount must be whole rupiah above 0");
  }
  if (shares.some(({ weight }) => !Number.isSafeInteger(weight) || weight <= 0)) {
    throw new Error("Weights must be whole numbers above 0");
  }
  // Going through members gives one fixed order, whatever order shares has.
  const sharers = members.flatMap(
    (member) => shares.find((share) => share.memberId === member) ?? [],
  );
  if (sharers.length === 0 || sharers.length !== shares.length) {
    throw new Error("Sharers must be group members, each listed once");
  }

  const totalWeight = sharers.reduce((sum, { weight }) => sum + weight, 0);
  const parts = sharers.map(({ memberId, weight }) => ({
    memberId,
    // BigInt, because amount * weight can be too large for a normal number.
    amount: Number(
      (BigInt(amount) * BigInt(weight)) / BigInt(totalWeight),
    ),
  }));

  // Rounding down leaves fewer rupiah than there are sharers. The first ones in
  // member order pay 1 more each: 100 shared by 3 becomes 34, 33, 33.
  const leftover = amount - parts.reduce((sum, part) => sum + part.amount, 0);
  return parts.map((part, index) => ({
    ...part,
    amount: part.amount + (index < leftover ? 1 : 0),
  }));
}
