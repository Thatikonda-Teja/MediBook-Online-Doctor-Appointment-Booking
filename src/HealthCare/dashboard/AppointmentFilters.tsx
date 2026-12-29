import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Filter, RotateCcw } from "lucide-react";
import type {
  AppointmentQuery,
  AppointmentSortBy,
  AppointmentSortOrder,
} from "../../types";
import useAppointmentFilterOptions from "./useAppointmentFilterOptions";

interface AppointmentFiltersProps {
  filters: AppointmentQuery;
  onApply: (filters: AppointmentQuery) => void;
}

interface AppointmentFilterDraft {
  dateFrom: string;
  dateTo: string;
  timeFrom: string;
  timeTo: string;
  doctorName: string;
  departmentName: string;
  status: string;
  sortBy: AppointmentSortBy;
  sortOrder: AppointmentSortOrder;
}

const EMPTY_FILTERS: AppointmentFilterDraft = {
  dateFrom: "",
  dateTo: "",
  timeFrom: "",
  timeTo: "",
  doctorName: "",
  departmentName: "",
  status: "",
  sortBy: "appointmentDate",
  sortOrder: "DESC",
};

function toDraft(filters: AppointmentQuery): AppointmentFilterDraft {
  return {
    dateFrom: filters.dateFrom ?? "",
    dateTo: filters.dateTo ?? "",
    timeFrom: filters.timeFrom ?? "",
    timeTo: filters.timeTo ?? "",
    doctorName: filters.doctorName ?? "",
    departmentName: filters.departmentName ?? "",
    status: filters.status ?? "",
    sortBy: filters.sortBy ?? "appointmentDate",
    sortOrder: filters.sortOrder ?? "DESC",
  };
}

function toQuery(draft: AppointmentFilterDraft): AppointmentQuery {
  return {
    ...(draft.dateFrom ? { dateFrom: draft.dateFrom } : {}),
    ...(draft.dateTo ? { dateTo: draft.dateTo } : {}),
    ...(draft.timeFrom ? { timeFrom: draft.timeFrom } : {}),
    ...(draft.timeTo ? { timeTo: draft.timeTo } : {}),
    ...(draft.doctorName.trim()
      ? { doctorName: draft.doctorName.trim() }
      : {}),
    ...(draft.departmentName.trim()
      ? { departmentName: draft.departmentName.trim() }
      : {}),
    ...(draft.status ? { status: draft.status } : {}),
    sortBy: draft.sortBy,
    sortOrder: draft.sortOrder,
  };
}

export default function AppointmentFilters({
  filters,
  onApply,
}: AppointmentFiltersProps) {
  const [draft, setDraft] = useState(() => toDraft(filters));
  const {
    doctors,
    departments,
    statuses,
    loading: optionsLoading,
    error,
  } = useAppointmentFilterOptions();

  useEffect(() => {
    setDraft(toDraft(filters));
  }, [filters]);

  function updateDraft<K extends keyof AppointmentFilterDraft>(
    key: K,
    value: AppointmentFilterDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply(toQuery(draft));
  }

  function handleReset() {
    setDraft(EMPTY_FILTERS);
    onApply(toQuery(EMPTY_FILTERS));
  }

  return (
    <form className="appointment-filters" onSubmit={handleSubmit}>
      <label className="appointment-filter-field" htmlFor="appointment-date-from">
        <span>From date</span>
        <input
          id="appointment-date-from"
          type="date"
          value={draft.dateFrom}
          onChange={(event) => updateDraft("dateFrom", event.target.value)}
        />
      </label>
      <label className="appointment-filter-field" htmlFor="appointment-date-to">
        <span>To date</span>
        <input
          id="appointment-date-to"
          type="date"
          value={draft.dateTo}
          onChange={(event) => updateDraft("dateTo", event.target.value)}
        />
      </label>
      <label className="appointment-filter-field" htmlFor="appointment-time-from">
        <span>From time</span>
        <input
          id="appointment-time-from"
          type="time"
          value={draft.timeFrom}
          onChange={(event) => updateDraft("timeFrom", event.target.value)}
        />
      </label>
      <label className="appointment-filter-field" htmlFor="appointment-time-to">
        <span>To time</span>
        <input
          id="appointment-time-to"
          type="time"
          value={draft.timeTo}
          onChange={(event) => updateDraft("timeTo", event.target.value)}
        />
      </label>
      <label className="appointment-filter-field" htmlFor="appointment-doctor-name">
        <span>Doctor name</span>
        <select
          id="appointment-doctor-name"
          value={draft.doctorName}
          onChange={(event) => updateDraft("doctorName", event.target.value)}
          disabled={optionsLoading || Boolean(error)}
        >
          <option value="">All doctors</option>
          {doctors.map((doctor) => (
            <option key={doctor.id} value={doctor.name}>
              {doctor.name}
            </option>
          ))}
        </select>
      </label>
      <label
        className="appointment-filter-field"
        htmlFor="appointment-department"
      >
        <span>Department</span>
        <select
          id="appointment-department"
          value={draft.departmentName}
          onChange={(event) => updateDraft("departmentName", event.target.value)}
          disabled={optionsLoading || Boolean(error)}
        >
          <option value="">All departments</option>
          {departments.map((department) => (
            <option key={department.id} value={department.departmentName}>
              {department.departmentName}
            </option>
          ))}
        </select>
      </label>
      <label className="appointment-filter-field" htmlFor="appointment-status">
        <span>Status</span>
        <select
          id="appointment-status"
          value={draft.status}
          onChange={(event) => updateDraft("status", event.target.value)}
          disabled={optionsLoading || Boolean(error)}
        >
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status.code} value={status.code}>
              {status.label}
            </option>
          ))}
        </select>
      </label>
      <label className="appointment-filter-field" htmlFor="appointment-sort-by">
        <span>Sort by</span>
        <select
          id="appointment-sort-by"
          value={draft.sortBy}
          onChange={(event) =>
            updateDraft("sortBy", event.target.value as AppointmentSortBy)
          }
        >
          <option value="appointmentDate">Appointment date</option>
          <option value="appointmentTime">Appointment time</option>
          <option value="doctorName">Doctor name</option>
          <option value="departmentName">Department</option>
          <option value="status">Status</option>
        </select>
      </label>
      <label
        className="appointment-filter-field"
        htmlFor="appointment-sort-order"
      >
        <span>Order</span>
        <select
          id="appointment-sort-order"
          value={draft.sortOrder}
          onChange={(event) =>
            updateDraft(
              "sortOrder",
              event.target.value as AppointmentSortOrder,
            )
          }
        >
          <option value="DESC">Descending</option>
          <option value="ASC">Ascending</option>
        </select>
      </label>
      {optionsLoading && (
        <p className="filter-options-message" role="status">
          Loading appointment filter options...
        </p>
      )}
      {error && (
        <p className="filter-options-message filter-options-error" role="alert">
          Filter options could not be loaded: {error}
        </p>
      )}
      <div className="appointment-filter-actions">
        <button className="filter-apply" type="submit">
          <Filter size={15} /> Apply filters
        </button>
        <button
          className="filter-reset"
          type="button"
          onClick={handleReset}
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>
    </form>
  );
}