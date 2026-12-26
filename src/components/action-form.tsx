"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";

type Props = {
  /** Returns an error message, or undefined when it worked. */
  action: (form: FormData) => Promise<string | undefined>;
  /** Asked before the form is sent, for actions that delete something. */
  confirmText?: string;
  className?: string;
  children: React.ReactNode;
};

/** A form that shows errors and keeps what was typed when saving fails. */
export function ActionForm({
  action,
  confirmText,
  className,
  children,
}: Props) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmText && !confirm(confirmText)) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      try {
        const message = await action(data);
        setError(message);
        if (!message) form.reset();
      } catch (thrown) {
        // redirect() works by throwing, so let Next.js handle that one.
        unstable_rethrow(thrown);
        setError("Gagal menyimpan. Coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* Disabled while saving, so a double click cannot send it twice. */}
      <fieldset disabled={pending} className={className}>
        {children}
      </fieldset>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
