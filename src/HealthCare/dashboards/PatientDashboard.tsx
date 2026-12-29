import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Upload,
} from "lucide-react";
import { useNavigate } from "react-router";
import {
  downloadAppointmentDocument,
  getAdminAppointments,
  getMyAppointments,
  getPatients,
  uploadAppointmentDocument,
} from "../../api";
import { getStoredUser } from "../../auth/session";
import type {
  Appointment,
  AppointmentDocument,
  AppointmentQuery,
  PatientAppointmentPage,
  PatientSummary,
} from "../../types";
import DashboardShell from "../dashboard/DashboardShell";
import AppointmentFilterSidebar from "../dashboard/AppointmentFilterSidebar";
import AppointmentPagination from "../dashboard/AppointmentPagination";
import {
  AppointmentTable,
  DashboardAlert,
  PatientAppointmentCard,
  StatCard,
  StatsSkeleton,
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

export default function PatientDashboard() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [patientId, setPatientId] = useState("");
  const [adminAppointments, setAdminAppointments] = useState<Appointment[]>([]);
  const [pageData, setPageData] = useState<PatientAppointmentPage | null>(null);
  const [query, setQuery] = useState<AppointmentQuery>(INITIAL_QUERY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const currentHour = new Date().getHours();
  const currentGreeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 18
        ? "Good afternoon"
        : "Good evening";
  const [uploadingAppointmentId, setUploadingAppointmentId] = useState<
    number | null
  >(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<
    number | null
  >(null);
  const navigate = useNavigate();
  const user = getStoredUser();
  const isAdmin = user?.roles.includes("ADMIN") ?? false;
  const appointments = pageData?.data ?? [];
  const nextAppointment = pageData?.summary.nextAppointment ?? null;
  
  useEffect(() => {
    if (!isAdmin) return;
    let isCurrent = true;
    setError("");
    setLoading(true);

    getPatients()
      .then((rows) => {
        if (!isCurrent) return;
        setPatients(rows);
        setPatientId(rows.length ? String(rows[0].id) : "");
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

    getMyAppointments(query)
      .then((result) => {
        if (isCurrent) setPageData(result);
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
    if (!isAdmin || !patientId) return;
    let isCurrent = true;
    setError("");
    setLoading(true);

    getAdminAppointments({ patientId })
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
  }, [isAdmin, patientId]);

  const handleUpload = useCallback(
    async (event: ChangeEvent<HTMLInputElement>, appointmentId: number) => {
      const file = event.target.files?.[0];
      if (!file) return;

      try {
        setError("");
        setUploadingAppointmentId(appointmentId);
        const uploadedDocument = await uploadAppointmentDocument(
          appointmentId,
          file,
          "medical-report",
        );
        setPageData((current) =>
          current
            ? {
                ...current,
                data: current.data.map((appointment) =>
                  appointment.id === appointmentId
                    ? {
                        ...appointment,
                        documents: [
                          ...(appointment.documents || []),
                          uploadedDocument,
                        ],
                      }
                    : appointment,
                ),
                summary: {
                  ...current.summary,
                  documentCount: current.summary.documentCount + 1,
                },
              }
            : current,
        );
      } catch (requestError: unknown) {
        setError(getErrorMessage(requestError));
      } finally {
        setUploadingAppointmentId(null);
        event.target.value = "";
      }
    },
    [],
  );

  const handleDownload = useCallback(
    async (appointmentId: number, file: AppointmentDocument) => {
      try {
        setError("");
        setDownloadingDocumentId(file.id);
        const blob = await downloadAppointmentDocument(
          appointmentId,
          file.id,
        );
        const objectUrl = URL.createObjectURL(blob);
        const link = window.document.createElement("a");
        link.href = objectUrl;
        link.download = file.originalName;
        window.document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      } catch (requestError: unknown) {
        setError(getErrorMessage(requestError));
      } finally {
        setDownloadingDocumentId(null);
      }
    },
    [],
  );

  const handleApplyFilters = useCallback((filters: AppointmentQuery) => {
    setError("");
    setLoading(true);
    setQuery((current) => ({
      ...filters,
      page: 1,
      limit: current.limit ?? INITIAL_QUERY.limit,
    }));
  }, []);

  if (isAdmin) {
    return (
      <DashboardShell
        title="Patient overview"
        subtitle="Review a selected patient's care history"
        active="Patients"
      >
        <DashboardAlert message={error} />
        <div className="doctor-filter">
          <label htmlFor="patient-filter">Selected patient</label>
          <select
            id="patient-filter"
            value={patientId}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setPatientId(event.target.value)
            }
          >
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.username} ({patient.useremail})
              </option>
            ))}
          </select>
        </div>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Care history</span>
              <h2>Patient appointments</h2>
            </div>
          </div>
          {loading ? (
            <div className="table-loading">Loading appointments...</div>
          ) : (
            <AppointmentTable appointments={adminAppointments} compact />
          )}
        </section>
      </DashboardShell>
    );
  }

  const hasActiveFilters = Boolean(
    query.dateFrom ||
      query.dateTo ||
      query.timeFrom ||
      query.timeTo ||
      query.doctorName ||
      query.departmentName,
  );

  return (
    <DashboardShell
      title={`${currentGreeting}, ${user?.username || "Patient"}`}
      subtitle="Here is an overview of your healthcare"
      active="Overview"
    >
      <DashboardAlert message={error} />
      {loading && !pageData ? (
        <StatsSkeleton />
      ) : (
        <>
          <section className="stats-grid patient-stats">
            <StatCard
              label="Upcoming"
              value={pageData?.summary.upcomingCount ?? 0}
              icon={CalendarDays}
              tone="teal"
            />
            <StatCard
              label="Past visits"
              value={pageData?.summary.pastCount ?? 0}
              icon={ClipboardList}
              tone="mint"
            />
            <StatCard
              label="Documents"
              value={pageData?.summary.documentCount ?? 0}
              icon={Upload}
              tone="blue"
            />
          </section>

          {nextAppointment ? (
            <section className="next-appointment">
              <div className="next-appointment-copy">
                <span className="section-kicker">Next appointment</span>
                <h2>{nextAppointment.doctor.name}</h2>
                <p>
                  {nextAppointment.doctor.department.departmentName} ·{" "}
                  {nextAppointment.reason || "Consultation"}
                </p>
                <div className="appointment-meta">
                  <span>
                    <CalendarDays size={16} /> {nextAppointment.appointmentDate}
                  </span>
                  <span>{nextAppointment.appointmentTime?.slice(0, 5)}</span>
                </div>
              </div>
              <button
                type="button"
                className="primary-action"
                onClick={() =>
                  navigate("/ConfirmationMessage", {
                    state: {
                      ...nextAppointment,
                      viewingExistingAppointment: true,
                    },
                  })
                }
              >
                Manage visit <ChevronRight size={17} />
              </button>
            </section>
          ) : (
            <section className="next-appointment next-empty">
              <div>
                <span className="section-kicker">Care planning</span>
                <h2>No upcoming appointment</h2>
                <p>Find a specialist and schedule your next visit.</p>
              </div>
              <button
                type="button"
                className="primary-action"
                onClick={() => navigate("/Appointment")}
              >
                Book appointment <ChevronRight size={17} />
              </button>
            </section>
          )}

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="section-kicker">My care</span>
                <h2>Appointment history</h2>
              </div>
            </div>
            <div className="appointment-browser">
              <AppointmentFilterSidebar
                filters={query}
                onApply={handleApplyFilters}
              />
              <div className="appointment-results">
                {loading ? (
                  <div className="table-loading" aria-live="polite">
                    Loading appointments...
                  </div>
                ) : appointments.length ? (
                  <div className="patient-appointment-list">
                    {appointments.map((appointment) => (
                      <PatientAppointmentCard
                        key={appointment.id}
                        appointment={appointment}
                        uploading={uploadingAppointmentId === appointment.id}
                        uploadDisabled={uploadingAppointmentId !== null}
                        downloadingDocumentId={downloadingDocumentId}
                        onUpload={handleUpload}
                        onDownload={handleDownload}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <CalendarDays size={28} />
                    <strong>
                      {hasActiveFilters
                        ? "No appointments match these filters"
                        : "No appointments yet"}
                    </strong>
                    <span>
                      {hasActiveFilters
                        ? "Adjust the filters and try again."
                        : "Book your first visit to begin your care journey."}
                    </span>
                  </div>
                )}
                {pageData && (
                  <AppointmentPagination
                    pagination={pageData.pagination}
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
        </>
      )}
    </DashboardShell>
  );
}
