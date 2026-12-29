import {
  createColumnHelper,
  functionalUpdate,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import Link from "next/link";
import {
  REQUEST_SORT_FIELDS,
  type RequestListQuery,
  type RequestView,
} from "@/domain/request-list";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "./request-status";

const features = tableFeatures({ rowSortingFeature });
const helper = createColumnHelper<typeof features, RequestView>();

const columns = helper.columns([
  helper.accessor("id", {
    header: "Request ID",
    cell: (info) => (
      <Link
        href={`/requests/${info.getValue()}`}
        className="font-medium text-blue-700 underline-offset-2 hover:underline"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  helper.accessor("customerName", { header: "Customer" }),
  helper.accessor("providerName", {
    header: "Provider",
    cell: (info) =>
      info.getValue() ?? <span className="text-slate-600">Unassigned</span>,
  }),
  helper.accessor("status", {
    header: "Status",
    cell: (info) => <StatusBadge status={info.getValue()} />,
  }),
  helper.accessor("createdAt", {
    header: "Created",
    sortDescFirst: true,
    cell: (info) => formatDateTime(info.getValue()),
  }),
  helper.accessor("updatedAt", {
    header: "Last updated",
    sortDescFirst: true,
    cell: (info) => formatDateTime(info.getValue()),
  }),
]);

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;
const SORT_ICONS = { asc: "↑", desc: "↓" } as const;

type Sort = Pick<RequestListQuery, "sortBy" | "sortDir">;

interface RequestTableProps {
  requests: RequestView[];
  sort: Sort;
  onSortChange: (sort: Sort) => void;
  isUpdating: boolean;
}

export function RequestTable({
  requests,
  sort,
  onSortChange,
  isUpdating,
}: RequestTableProps) {
  const sorting: SortingState = [
    { id: sort.sortBy, desc: sort.sortDir === "desc" },
  ];

  const table = useTable({
    features,
    columns,
    data: requests,
    getRowId: (request) => request.id,
    // The API sorts the full list. The table only tracks the selected column.
    manualSorting: true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    state: { sorting },
    onSortingChange: (updater) => {
      const [next] = functionalUpdate(updater, sorting);
      const sortBy = REQUEST_SORT_FIELDS.find((field) => field === next?.id);
      if (sortBy) onSortChange({ sortBy, sortDir: next.desc ? "desc" : "asc" });
    },
  });

  return (
    <div
      role="region"
      aria-label="Service requests"
      aria-busy={isUpdating}
      tabIndex={0}
      className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-blue-700"
    >
      <table
        className={`w-full min-w-4xl text-left text-sm transition-opacity ${isUpdating ? "opacity-60" : ""}`}
      >
        <thead className="border-b border-slate-200 bg-slate-100">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const direction = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={direction ? ARIA_SORT[direction] : "none"}
                    className="p-0"
                  >
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className="flex w-full items-center gap-1 px-4 py-3 font-semibold hover:bg-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700"
                    >
                      <table.FlexRender header={header} />
                      <span aria-hidden="true" className="w-3">
                        {direction && SORT_ICONS[direction]}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-slate-100 last:border-0"
            >
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
