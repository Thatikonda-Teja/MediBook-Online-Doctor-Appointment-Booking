import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import type { AppointmentQuery } from "../../types";
import AppointmentFilters from "./AppointmentFilters";

interface AppointmentFilterSidebarProps {
  filters: AppointmentQuery;
  onApply: (filters: AppointmentQuery) => void;
}

export default function AppointmentFilterSidebar({
  filters,
  onApply,
}: AppointmentFilterSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const hasOpened = useRef(false);
  const activeCount = [
    filters.dateFrom,
    filters.dateTo,
    filters.timeFrom,
    filters.timeTo,
    filters.doctorName,
    filters.departmentName,
    filters.status,
    filters.sortBy && filters.sortBy !== "appointmentDate",
    filters.sortOrder && filters.sortOrder !== "DESC",
  ].filter(Boolean).length;

  useEffect(() => {
    if (isOpen) {
      hasOpened.current = true;
      closeRef.current?.focus();
    } else if (hasOpened.current) {
      toggleRef.current?.focus();
    }
  }, [isOpen]);

  function applyFilters(appliedFilters: AppointmentQuery) {
    onApply(appliedFilters);
    setIsOpen(false);
  }

  function handleDrawerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (event.key !== "Tab") return;

    const focusableElements =
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled])',
      );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    if (!firstElement || !lastElement) return;

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  return (
    <aside className="appointment-filter-sidebar">
      <button
        ref={toggleRef}
        type="button"
        className="appointment-filter-toggle"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span>
          <SlidersHorizontal size={17} aria-hidden="true" />
          Filters and sorting
        </span>
        {activeCount > 0 && (
          <span className="filter-active-count">
            {activeCount} applied
          </span>
        )}
        <ChevronDown
          className={isOpen ? "filter-chevron is-open" : "filter-chevron"}
          size={17}
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <div className="appointment-filter-layer">
          <button
            type="button"
            className="appointment-filter-backdrop"
            aria-label="Close appointment filters"
            onClick={() => setIsOpen(false)}
          />
          <div
            id={panelId}
            className="appointment-filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${panelId}-title`}
            onKeyDown={handleDrawerKeyDown}
          >
            <header className="appointment-filter-drawer-heading">
              <h2 id={`${panelId}-title`}>Filters and sorting</h2>
              <button
                ref={closeRef}
                type="button"
                className="appointment-filter-close"
                aria-label="Close appointment filters"
                onClick={() => setIsOpen(false)}
              >
                <X size={19} />
              </button>
            </header>
            <AppointmentFilters filters={filters} onApply={applyFilters} />
          </div>
        </div>
      )}
    </aside>
  );
}
