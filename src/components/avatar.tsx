const colors = [
  "bg-[#ffc93c]",
  "bg-[#8fd9c8]",
  "bg-[#ffab91]",
  "bg-[#a5c8ff]",
  "bg-[#d6b8ff]",
  "bg-[#c5e384]",
];

/** First letter in a colored circle. The index in the group picks the color. */
export function Avatar({ name, index }: { name: string; index: number }) {
  return (
    <span
      aria-hidden
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${colors[index % colors.length]}`}
    >
      {[...name][0].toUpperCase()}
    </span>
  );
}
