import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Search,
  Stethoscope,
  Users,
} from "lucide-react";
import {
  getAdminAppointments,
  getDashboardStats,
  getRefundAttentionItems,
} from "../../api";
import type {
  Appointment,
  DashboardStats,
  RefundAttentionItem,
} from "../../types";
import DashboardShell from "../dashboard/DashboardShell";
import {
  AppointmentTable,
  DashboardAlert,
  StatCard,
  StatsSkeleton,
} from "../dashboard/DashboardComponents";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

function formatFee(feePaise: number | null, currency = "INR"): string {
  if (feePaise === null) return "Not configured";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(feePaise / 100);
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState("");
  const [refundError, setRefundError] = useState("");
  const [search, setSearch] = useState("");
  const [refundItems, setRefundItems] = useState<RefundAttentionItem[]>([]);

  useEffect(() => {
    let isCurrent = true;

    Promise.all([getDashboardStats(), getAdminAppointments()])
      .then(([dashboardStats, appointmentRows]) => {
        if (!isCurrent) return;
        setStats(dashboardStats);
        setAppointments(appointmentRows);
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    getRefundAttentionItems()
      .then((items) => {
        if (isCurrent) setRefundItems(items);
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setRefundError(getErrorMessage(requestError));
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const visibleAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return appointments;

    return appointments.filter((appointment) =>
      [
        appointment.patient.username,
        appointment.doctor.name,
        appointment.doctor.department.departmentName,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [appointments, search]);

  return (
    <DashboardShell
      title="Hospital overview"
      subtitle="Monitor appointments and operational activity"
      active="Overview"
    >
      <DashboardAlert message={error} />
      <DashboardAlert message={refundError} />
      {!stats && !error ? (
        <StatsSkeleton count={4} />
      ) : (
        stats && (
          <section
            className="stats-grid"
            aria-label="Application statistics"
          >
            <StatCard
              label="Total patients"
              value={stats.patients}
              icon={Users}
              tone="teal"
            />
            <StatCard
              label="Active doctors"
              value={stats.doctors}
              icon={Stethoscope}
              tone="mint"
            />
            <StatCard
              label="Departments"
              value={stats.departments}
              icon={ClipboardList}
              tone="blue"
            />
            <StatCard
              label="Appointments"
              value={stats.appointments}
              icon={CalendarDays}
              tone="amber"
            />
          </section>
        )
      )}
      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Operations</span>
            <h2>Recent appointments</h2>
          </div>
          <label className="table-search">
            <Search size={17} />
            <span className="sr-only">Search appointments</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search appointments"
            />
          </label>
        </div>
        <AppointmentTable appointments={visibleAppointments} />
      </section>
      {refundItems.length > 0 && (
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Payments</span>
              <h2>Refund follow-up required</h2>
            </div>
          </div>
          <div className="refund-attention-list">
            {refundItems.map((item) => (
              <div className="refund-attention-row" key={item.id}>
                <div>
                  <strong>Appointment #{item.id}</strong>
                  <span>{item.patient.username} · {item.doctor.name}</span>
                </div>
                <span>{formatFee(item.consultationFeePaise, item.paymentCurrency)}</span>
                <strong>{item.paymentStatus.replaceAll("_", " ")}</strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </DashboardShell>
  );
}
