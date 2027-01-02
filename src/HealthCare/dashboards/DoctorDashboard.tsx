import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Users,
} from "lucide-react";
import {
  getAdminAppointments,
  getDoctors,
  getMyDoctorProfile,
  getMyDoctorAppointments,
} from "../../api";
import { formatFeeFromPaise } from "../../formatters";
import { getStoredUser } from "../../auth/session";
import type {
  AdminAppointmentFilters,
  Appointment,
  AppointmentQuery,
  Doctor,
  DoctorAppointmentPage,
} from "../../types";
import DashboardShell from "../dashboard/DashboardShell";
import AppointmentFilterSidebar from "../dashboard/AppointmentFilterSidebar";
import AppointmentPagination from "../dashboard/AppointmentPagination";
import {
  AppointmentTable,
  DashboardAlert,
  StatCard,
} from "../dashboard/DashboardComponents";

const INITIAL_QUERY: AppointmentQuery = {
  page: 1,
  limit: 10,
  sortBy: "appointmentDate",
  sortOrder: "DESC",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export default function DoctorDashboard() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorProfile, setDoctorProfile] = useState<Doctor | null>(null);
  const [doctorId, setDoctorId] = useState("");
  const [adminAppointments, setAdminAppointments] = useState<Appointment[]>([]);
  const [doctorPage, setDoctorPage] = useState<DoctorAppointmentPage | null>(
    null,
  );
  const [query, setQuery] = useState<AppointmentQuery>(INITIAL_QUERY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();
  const currentHour = new Date().getHours();
  const currentGreeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 18
        ? "Good afternoon"
        : "Good evening";
  const isAdmin = user?.roles.includes("ADMIN") ?? false;
  const appointments = isAdmin ? adminAppointments : doctorPage?.data ?? [];

  useEffect(() => {
    if (!isAdmin) return;
    let isCurrent = true;
    setError("");
    setLoading(true);

    getDoctors()
      .then((rows) => {
        if (!isCurrent) return;
        setDoctors(rows);
        setDoctorId(rows.length ? String(rows[0].id) : "");
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) return;
    let isCurrent = true;
    setError("");
    setLoading(true);

    getMyDoctorAppointments(query)
      .then((result) => {
        if (isCurrent) setDoctorPage(result);
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [isAdmin, query]);

  useEffect(() => {
    if (isAdmin) return;
    let isCurrent = true;
    getMyDoctorProfile()
      .then((profile) => {
        if (isCurrent) setDoctorProfile(profile);
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      });

    return () => {
      isCurrent = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || !doctorId) return;
    let isCurrent = true;
    setError("");
    setLoading(true);
    const filters: AdminAppointmentFilters = { doctorId };

    getAdminAppointments(filters)
      .then((rows) => {
        if (isCurrent) setAdminAppointments(rows);
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [doctorId, isAdmin]);

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => String(doctor.id) === doctorId),
    [doctorId, doctors],
  );
  const profileDoctor = isAdmin ? selectedDoctor : doctorProfile;
  const adminSummary = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return {
      todayCount: appointments.filter(
        (appointment) => appointment.appointmentDate === today,
      ).length,
      pendingCount: appointments.filter(
        (appointment) =>
          String(appointment.status).toUpperCase() === "PENDING",
      ).length,
    };
  }, [appointments]);
  const todayCount = isAdmin
    ? adminSummary.todayCount
    : (doctorPage?.summary.todayCount ?? 0);
  const pendingCount = isAdmin
    ? adminSummary.pendingCount
    : (doctorPage?.summary.pendingCount ?? 0);

  const handleApplyFilters = useCallback((filters: AppointmentQuery) => {
    setError("");
    setLoading(true);
    setQuery((current) => ({
      ...filters,
      page: 1,
      limit: current.limit ?? INITIAL_QUERY.limit,
    }));
  }, []);

  return (
    <DashboardShell
      title={
        isAdmin
          ? "Clinical operations"
          : `${currentGreeting}, ${user?.username || "Doctor"}`
      }
      subtitle={
        isAdmin
          ? "Review care team schedules"
          : "Here is today’s clinical overview"
      }
      active="Overview"
    >
      <DashboardAlert message={error} />
      {isAdmin && (
        <div className="doctor-filter">
          <label htmlFor="doctor-filter">Selected physician</label>
          <select
            id="doctor-filter"
            value={doctorId}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setDoctorId(event.target.value)
            }
          >
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.name} - {doctor.specialization}
              </option>
            ))}
          </select>
        </div>
      )}
      <section className="stats-grid doctor-stats">
        <StatCard
          label="Today's appointments"
          value={todayCount}
          icon={CalendarDays}
          tone="teal"
        />
        <StatCard
          label="Pending requests"
          value={pendingCount}
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          label="Patients scheduled"
          value={isAdmin
            ? appointments.length
            : (doctorPage?.summary.totalCount ?? 0)}
          icon={Users}
          tone="mint"
        />
      </section>
      {profileDoctor && (
        <section className="clinical-profile">
          <span className="profile-avatar large">
            {profileDoctor.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{profileDoctor.name}</strong>
            <span>
              {profileDoctor.specialization} ·{" "}
              {profileDoctor.department.departmentName}
            </span>
          </div>
          <span className="clinical-fee">
            <span>Consultation fee</span>
            <strong>
              {formatFeeFromPaise(profileDoctor.consultationFeePaise)}
            </strong>
          </span>
          {isAdmin && <ChevronRight size={18} />}
        </section>
      )}
      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Schedule</span>
            <h2>{isAdmin ? "Doctor appointments" : "Your appointments"}</h2>
          </div>
        </div>
        <div className={isAdmin ? "" : "appointment-browser"}>
          {!isAdmin && (
            <AppointmentFilterSidebar
              filters={query}
              onApply={handleApplyFilters}
            />
          )}
          <div className="appointment-results">
            {loading ? (
              <div className="table-loading" aria-live="polite">
                Loading schedule...
              </div>
            ) : (
              <AppointmentTable appointments={appointments} compact />
            )}
            {!isAdmin && doctorPage && (
              <AppointmentPagination
                pagination={doctorPage.pagination}
                onPageChange={(page) =>
                  setQuery((current) => ({ ...current, page }))
                }
                onPageSizeChange={(limit) =>
                  setQuery((current) => ({ ...current, page: 1, limit }))
                }
              />
            )}
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
