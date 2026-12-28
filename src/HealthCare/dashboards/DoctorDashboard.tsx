import { useEffect, useMemo, useState } from "react";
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
  getMyDoctorAppointments,
} from "../../api";
import { getStoredUser } from "../../auth/session";
import type {
  AdminAppointmentFilters,
  Appointment,
  Doctor,
} from "../../types";
import DashboardShell from "../dashboard/DashboardShell";
import {
  AppointmentTable,
  DashboardAlert,
  StatCard,
} from "../dashboard/DashboardComponents";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export default function DoctorDashboard() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();
  const isAdmin = user?.roles.includes("ADMIN") ?? false;

  useEffect(() => {
    let isCurrent = true;
    setError("");
    setLoading(true);

    const request = isAdmin
      ? getDoctors().then((rows) => {
          if (!isCurrent) return;
          setDoctors(rows);
          if (rows.length) setDoctorId(String(rows[0].id));
        })
      : getMyDoctorAppointments().then((rows) => {
          if (isCurrent) setAppointments(rows);
        });

    request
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
    if (!isAdmin || !doctorId) return;
    let isCurrent = true;
    setError("");
    setLoading(true);
    const filters: AdminAppointmentFilters = { doctorId };

    getAdminAppointments(filters)
      .then((rows) => {
        if (isCurrent) setAppointments(rows);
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
  const { todayCount, pendingCount } = useMemo(() => {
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

  return (
    <DashboardShell
      title={isAdmin ? "Clinical operations" : "Good morning"}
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
          value={todayCount || appointments.length}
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
          value={appointments.length}
          icon={Users}
          tone="mint"
        />
      </section>
      {selectedDoctor && (
        <section className="clinical-profile">
          <span className="profile-avatar large">
            {selectedDoctor.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{selectedDoctor.name}</strong>
            <span>
              {selectedDoctor.specialization} ·{" "}
              {selectedDoctor.department.departmentName}
            </span>
          </div>
          <ChevronRight size={18} />
        </section>
      )}
      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Schedule</span>
            <h2>{isAdmin ? "Doctor appointments" : "Your appointments"}</h2>
          </div>
        </div>
        {loading ? (
          <div className="table-loading">Loading schedule...</div>
        ) : (
          <AppointmentTable appointments={appointments} compact />
        )}
      </section>
    </DashboardShell>
  );
}
