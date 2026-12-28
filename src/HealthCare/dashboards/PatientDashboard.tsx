import { useCallback, useEffect, useMemo, useState } from "react";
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
  PatientSummary,
} from "../../types";
import DashboardShell from "../dashboard/DashboardShell";
import {
  AppointmentTable,
  DashboardAlert,
  PatientAppointmentCard,
  StatCard,
  StatsSkeleton,
} from "../dashboard/DashboardComponents";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export default function PatientDashboard() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [patientId, setPatientId] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploadingAppointmentId, setUploadingAppointmentId] = useState<
    number | null
  >(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<
    number | null
  >(null);
  const navigate = useNavigate();
  const user = getStoredUser();
  const isAdmin = user?.roles.includes("ADMIN") ?? false;

  useEffect(() => {
    let isCurrent = true;
    setError("");
    setLoading(true);

    const request = isAdmin
      ? getPatients().then((rows) => {
          if (!isCurrent) return;
          setPatients(rows);
          if (rows.length) setPatientId(String(rows[0].id));
        })
      : getMyAppointments().then((rows) => {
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
    if (!isAdmin || !patientId) return;
    let isCurrent = true;
    setError("");
    setLoading(true);

    getAdminAppointments({ patientId })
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
  }, [isAdmin, patientId]);

  const handleUpload = useCallback(
    async (
      event: ChangeEvent<HTMLInputElement>,
      appointmentId: number,
    ) => {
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
        setAppointments((currentAppointments) =>
          currentAppointments.map((appointment) =>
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

  const patientOverview = useMemo(() => {
    const today = new Date();
    const todayKey = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
    const historyStatuses = new Set(["COMPLETED", "CANCELLED", "EXPIRED"]);
    const upcoming = appointments.filter(
      (appointment) =>
        appointment.appointmentDate >= todayKey &&
        !historyStatuses.has(appointment.status),
    );
    const past = appointments.filter(
      (appointment) =>
        appointment.appointmentDate < todayKey ||
        historyStatuses.has(appointment.status),
    );
    const nextAppointment = [...upcoming].sort((a, b) =>
      `${a.appointmentDate}${a.appointmentTime}`.localeCompare(
        `${b.appointmentDate}${b.appointmentTime}`,
      ),
    )[0];

    return {
      upcoming,
      past,
      nextAppointment,
      documentCount: appointments.reduce(
        (sum, appointment) => sum + (appointment.documents?.length || 0),
        0,
      ),
    };
  }, [appointments]);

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
            <AppointmentTable appointments={appointments} compact />
          )}
        </section>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Good morning, ${user?.username || "Patient"}`}
      subtitle="Here is an overview of your healthcare"
      active="Overview"
    >
      <DashboardAlert message={error} />
      {loading ? (
        <StatsSkeleton />
      ) : (
        <>
          <section className="stats-grid patient-stats">
            <StatCard
              label="Upcoming"
              value={patientOverview.upcoming.length}
              icon={CalendarDays}
              tone="teal"
            />
            <StatCard
              label="Past visits"
              value={patientOverview.past.length}
              icon={ClipboardList}
              tone="mint"
            />
            <StatCard
              label="Documents"
              value={patientOverview.documentCount}
              icon={Upload}
              tone="blue"
            />
          </section>

          {patientOverview.nextAppointment ? (
            <section className="next-appointment">
              <div className="next-appointment-copy">
                <span className="section-kicker">Next appointment</span>
                <h2>{patientOverview.nextAppointment.doctor.name}</h2>
                <p>
                  {patientOverview.nextAppointment.doctor.department
                    .departmentName}{" "}
                  · {patientOverview.nextAppointment.reason || "Consultation"}
                </p>
                <div className="appointment-meta">
                  <span>
                    <CalendarDays size={16} />{" "}
                    {patientOverview.nextAppointment.appointmentDate}
                  </span>
                  <span>
                    {patientOverview.nextAppointment.appointmentTime?.slice(
                      0,
                      5,
                    )}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="primary-action"
                onClick={() => navigate("/Appointment")}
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
            {appointments.length ? (
              <div className="patient-appointment-list">
                {appointments.map((appointment) => (
                  <PatientAppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    uploading={uploadingAppointmentId === appointment.id}
                    downloadingDocumentId={downloadingDocumentId}
                    onUpload={handleUpload}
                    onDownload={handleDownload}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <CalendarDays size={28} />
                <strong>No appointments yet</strong>
                <span>
                  Book your first visit to begin your care journey.
                </span>
              </div>
            )}
          </section>
        </>
      )}
    </DashboardShell>
  );
}
