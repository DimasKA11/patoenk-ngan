"use client";

import { useState } from "react";
import { rupiah, thousands } from "@/lib/rupiah";
import { split } from "@/lib/split";
import {
  expenseInput,
  readExpenseForm,
  type ExpenseInput,
} from "@/lib/validation";
import { ActionForm } from "./action-form";

type Props = {
  action: (form: FormData) => Promise<string | undefined>;
  members: { id: string; name: string }[];
  /** The expense to edit. Leave out to add a new one. */
  expense?: ExpenseInput;
};

// The preview only needs these two fields to be filled in correctly.
const previewInput = expenseInput.pick({ amount: true, shares: true });

/** The form to add an expense, or to edit one when expense is given. */
export function ExpenseForm({ action, members, expense }: Props) {
  const [form, setForm] = useState<FormData>();
  // In an equal split every weight is 1.
  const startsByOrder =
    expense?.shares.some((share) => share.weight !== 1) ?? false;
  const byOrder = form ? form.get("split") === "order" : startsByOrder;

  const weightOf = (memberId: string) =>
    expense?.shares.find((share) => share.memberId === memberId)?.weight;
  const orderOf = (memberId: string) => {
    const weight = weightOf(memberId);
    return startsByOrder && weight ? thousands(weight) : "";
  };

  return (
    <div
      // Remember what is filled in after every change, to show the preview.
      onChange={(event) =>
        setForm(new FormData(event.currentTarget.querySelector("form")!))
      }
      onReset={() => setForm(undefined)}
    >
      <ActionForm action={action} className="mt-4 space-y-5">
        <label className="block font-medium">
          Untuk apa
          <input
            name="description"
            required
            maxLength={100}
            defaultValue={expense?.description}
            placeholder="Makan malam"
            className="field"
          />
        </label>
        <label className="block font-medium">
          Total yang dibayar (Rp)
          <input
            name="amount"
            required
            inputMode="numeric"
            autoComplete="off"
            placeholder="150.000"
            defaultValue={expense && thousands(expense.amount)}
            className="field font-mono"
          />
        </label>
        <label className="block font-medium">
          Siapa yang bayar
          <select
            name="paidBy"
            required
            defaultValue={expense?.paidBy ?? ""}
            className="field"
          >
            <option value="" disabled>
              Pilih nama
            </option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="font-medium">Cara membagi</legend>
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-gray-200 p-1">
            <label className="cursor-pointer rounded-md py-2 text-center font-medium has-checked:bg-white has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-ink">
              <input
                type="radio"
                name="split"
                value="equal"
                defaultChecked={!startsByOrder}
                className="sr-only"
              />
              Bagi rata
            </label>
            <label className="cursor-pointer rounded-md py-2 text-center font-medium has-checked:bg-white has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-ink">
              <input
                type="radio"
                name="split"
                value="order"
                defaultChecked={startsByOrder}
                className="sr-only"
              />
              Sesuai pesanan
            </label>
          </div>
        </fieldset>

        {members.map((member) => (
          <input
            key={member.id}
            type="hidden"
            name="member"
            value={member.id}
          />
        ))}

        {/* Both lists stay on the page, so switching keeps what was typed. */}
        <fieldset hidden={byOrder}>
          <legend className="font-medium">Dibagi ke siapa saja</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {members.map((member) => (
              <label key={member.id} className="flex cursor-pointer items-center gap-2 rounded-full border border-gray-400 py-1.5 pr-4 pl-3 has-checked:border-desk has-checked:bg-desk/10">
                <input
                  type="checkbox"
                  name={`joins-${member.id}`}
                  defaultChecked={!expense || weightOf(member.id) !== undefined}
                  className="size-4 accent-desk"
                />
                {member.name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset hidden={!byOrder}>
          <legend className="font-medium">Harga pesanan tiap orang (Rp)</legend>
          <p className="text-sm text-gray-600">
            Kosongkan kalau tidak ikut. Pajak, ongkir, dan diskon dibagi
            otomatis sesuai besar pesanan.
          </p>
          {members.map((member) => (
            <label key={member.id} className="flex items-center gap-3 py-1">
              <span className="flex-1">{member.name}</span>
              <input
                name={`order-${member.id}`}
                defaultValue={orderOf(member.id)}
                inputMode="numeric"
                autoComplete="off"
                className="field w-36 text-right font-mono"
              />
            </label>
          ))}
        </fieldset>

        {form && <Preview form={form} members={members} />}
        <button className="button w-full">Simpan pengeluaran</button>
      </ActionForm>
    </div>
  );
}

/** Shows what everyone will pay, before the expense is saved. */
function Preview({
  form,
  members,
}: {
  form: FormData;
  members: Props["members"];
}) {
  const input = previewInput.safeParse(readExpenseForm(form));
  if (!input.success) return null;

  const { amount, shares } = input.data;
  const parts = split(
    members.map((member) => member.id),
    amount,
    shares,
  );
  const ordered = shares.reduce((sum, share) => sum + share.weight, 0);
  const difference = amount - ordered;

  return (
    <div className="border-y-2 border-dashed border-gray-300 py-3 text-sm">
      <p className="mb-1 font-semibold">Yang ditanggung</p>
      <ul>
        {parts.map((part) => (
          <li key={part.memberId} className="flex justify-between gap-4">
            <span>
              {members.find((member) => member.id === part.memberId)?.name}
            </span>
            <span className="font-mono">{rupiah(part.amount)}</span>
          </li>
        ))}
      </ul>
      {form.get("split") === "order" && difference !== 0 && (
        <p className="mt-2 text-gray-600">
          Total pesanan {rupiah(ordered)}.{" "}
          {difference > 0
            ? `Tambahan ${rupiah(difference)} (pajak, ongkir)`
            : `Potongan ${rupiah(-difference)} (diskon)`}{" "}
          sudah dibagi sesuai pesanan.
        </p>
      )}
    </div>
  );
}
