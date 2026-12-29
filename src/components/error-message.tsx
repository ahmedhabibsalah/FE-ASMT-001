import { Button } from "./button";

interface ErrorMessageProps {
  title: string;
  error: Error;
  onRetry: () => void;
  isRetrying: boolean;
}

export function ErrorMessage({
  title,
  error,
  onRetry,
  isRetrying,
}: ErrorMessageProps) {
  return (
    <div role="alert" className="p-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 mb-4 text-sm text-slate-600">{error.message}</p>
      <Button variant="secondary" disabled={isRetrying} onClick={onRetry}>
        {isRetrying ? "Retrying…" : "Try again"}
      </Button>
    </div>
  );
}
