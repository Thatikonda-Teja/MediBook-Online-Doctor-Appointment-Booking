import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AppointmentPagination as Pagination } from "../../types";

interface AppointmentPaginationProps {
  pagination: Pagination;
  onPageChange: (page: number) => void;
  onPageSizeChange: (limit: number) => void;
}

export default function AppointmentPagination({
  pagination,
  onPageChange,
  onPageSizeChange,
}: AppointmentPaginationProps) {
  const pageCount = Math.max(pagination.totalPages, 1);
  const firstItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const lastItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total,
  );

  return (
    <nav className="appointment-pagination" aria-label="Appointment pages">
      <span className="pagination-summary">
        Showing {firstItem}-{lastItem} of {pagination.total} appointments
      </span>
      <div className="pagination-controls">
        <label>
          Rows
          <select
            aria-label="Rows per page"
            value={pagination.limit}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-label="Previous page"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page <= 1}
        >
          <ChevronLeft size={16} />
        </button>
        <span aria-live="polite">
          Page {pagination.page} of {pageCount}
        </span>
        <button
          type="button"
          aria-label="Next page"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={pagination.page >= pagination.totalPages}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
