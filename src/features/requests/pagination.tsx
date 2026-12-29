import { Button } from "@/components/button";
import type { RequestPage } from "@/domain/request-list";

interface PaginationProps {
  result: RequestPage;
  onPageChange: (page: number) => void;
}

export function Pagination({ result, onPageChange }: PaginationProps) {
  const { page, pageSize, totalItems, totalPages } = result;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);

  return (
    <nav
      aria-label="Request pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3"
    >
      <p role="status" className="text-sm text-slate-600">
        Showing {first}–{last} of {totalItems}
      </p>
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
