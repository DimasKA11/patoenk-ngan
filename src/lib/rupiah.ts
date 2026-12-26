const format = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 150000 becomes "Rp 150.000". */
export const rupiah = (amount: number) => format.format(amount);

/** 150000 becomes "150.000", to fill in a text field. */
export const thousands = (amount: number) => amount.toLocaleString("id-ID");
