"use client";

import { unstable_rethrow } from "next/navigation";
import { useId, useRef, useState, useTransition, type SubmitEvent } from "react";

type Props = {
  /** Returns an error message, or undefined when it worked. */
  action: (form: FormData) => Promise<string | undefined>;
  /** Asked in a popup before the form is sent, for example to delete. */
  confirm?: { question: string; yes: string };
  className?: string;
  children: React.ReactNode;
};

/** A form that shows errors and keeps what was typed when saving fails. */
export function ActionForm({
  action,
  confirm,
  className,
  children,
}: Props) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const popup = useRef<HTMLDialogElement>(null);
  const questionId = useId();

  /** Runs when the button in the form is clicked. Asks first if needed. */
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirm) popup.current!.showModal();
    else send(event.currentTarget);
  }

  /** Sends the form to the server and shows the error, if there is one. */
  function send(form: HTMLFormElement) {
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
      {confirm && (
        <dialog
          ref={popup}
          aria-labelledby={questionId}
          // A click outside the popup closes it too.
          closedby="any"
          className="receipt popup"
        >
          <p id={questionId} className="text-lg font-bold">
            {confirm.question}
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => popup.current!.close()}
              className="button"
            >
              Tidak
            </button>
            <button
              type="button"
              onClick={(event) => {
                popup.current!.close();
                send(event.currentTarget.form!);
              }}
              className="stamp-button"
            >
              {confirm.yes}
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
