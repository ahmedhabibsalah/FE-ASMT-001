import { useId, useRef } from "react";
import { Button } from "@/components/button";

interface CancelRequestDialogProps {
  requestId: string;
  error: Error | null;
  isPending: boolean;
  onOpen: () => void;
  onConfirm: () => void;
}

export function CancelRequestDialog({
  requestId,
  error,
  isPending,
  onOpen,
  onConfirm,
}: CancelRequestDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  function openDialog() {
    onOpen();
    dialogRef.current?.showModal();
  }

  return (
    <>
      <Button variant="danger" onClick={openDialog}>
        Cancel request
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        // Escape closes the dialog, except while the request is being processed.
        onCancel={(event) => {
          if (isPending) event.preventDefault();
        }}
        className="m-auto w-full max-w-md rounded-lg p-6 shadow-xl backdrop:bg-slate-900/50"
      >
        <h2 id={titleId} className="text-lg font-semibold">
          Cancel {requestId}?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          The customer&apos;s request will be closed. This can&apos;t be undone.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error.message}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="secondary"
            disabled={isPending}
            onClick={() => dialogRef.current?.close()}
          >
            Keep request
          </Button>
          <Button variant="danger" disabled={isPending} onClick={onConfirm}>
            {isPending ? "Cancelling…" : "Yes, cancel it"}
          </Button>
        </div>
      </dialog>
    </>
  );
}
