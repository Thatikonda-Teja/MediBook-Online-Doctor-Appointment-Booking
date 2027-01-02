import { memo } from "react";
import type { ChangeEvent } from "react";
import {
  CalendarDays,
  Download,
  Stethoscope,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Appointment, AppointmentDocument } from "../../types";
import { formatDateTime, formatFeeFromPaise } from "../../formatters";

type StatTone = "teal" | "mint" | "blue" | "amber";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: StatTone;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "teal",
}: StatCardProps) {
  return (
    <article className="stat-card">
      <span className={`stat-icon stat-${tone}`}>
        <Icon size={20} />
      </span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

export function StatsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="stats-grid" aria-label="Loading statistics">
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-card" key={index} />
      ))}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = String(status || "PENDING").toUpperCase();
  const className = [
    "COMPLETED",
    "CONFIRMED",
    "APPROVED",
    "PAID",
    "REFUNDED",
  ].includes(normalized)
    ? "success"
    : [
        "CANCELLED",
        "REJECTED",
        "EXPIRED",
        "FAILED",
        "REFUND_REQUIRED",
      ].includes(normalized)
      ? "error"
      : "pending";

  return (
    <span className={`status-badge status-${className}`}>
      {normalized.toLowerCase().replaceAll("_", " ")}
    </span>
  );
}

export function DashboardAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      {message}
    </div>
  );
}

export function AppointmentTable({
  appointments,
  compact = false,
}: {
  appointments: Appointment[];
  compact?: boolean;
}) {
  if (!appointments.length) {
    return (
      <div className="empty-state">
        <CalendarDays size={28} />
        <strong>No appointments found</strong>
        <span>New appointments will appear here.</span>
      </div>
    );
  }

  return (
    <div className="dashboard-table-wrap">
      <table className="dashboard-table">
        <thead>
          <tr>
            <th>Patient</th>
            <th>Doctor</th>
            <th>Department</th>
            <th>Date &amp; time</th>
            <th>Status</th>
            <th>Consultation fee</th>
            <th>Payment</th>
            {!compact && <th>Reason</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => (
            <tr key={appointment.id}>
              <td>
                <strong>{appointment.patient.username}</strong>
                <small>{appointment.patient.useremail}</small>
              </td>
              <td>{appointment.doctor.name}</td>
              <td>{appointment.doctor.department.departmentName}</td>
              <td>
                <strong>{appointment.appointmentDate}</strong>
                <small>{appointment.appointmentTime?.slice(0, 5)}</small>
              </td>
              <td>
                <StatusBadge status={appointment.status} />
              </td>
              <td>{formatFeeFromPaise(
                appointment.consultationFeePaise,
                appointment.paymentCurrency,
              )}</td>
              <td>
                <StatusBadge status={appointment.paymentStatus} />
              </td>
              {!compact && <td>{appointment.reason || "-"}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface PatientAppointmentCardProps {
  appointment: Appointment;
  uploading: boolean;
  uploadDisabled: boolean;
  downloadingDocumentId: number | null;
  onUpload: (
    event: ChangeEvent<HTMLInputElement>,
    appointmentId: number,
  ) => void;
  onDownload: (
    appointmentId: number,
    file: AppointmentDocument,
  ) => void;
}

export const PatientAppointmentCard = memo(function PatientAppointmentCard({
  appointment,
  uploading,
  uploadDisabled,
  downloadingDocumentId,
  onUpload,
  onDownload,
}: PatientAppointmentCardProps) {
  return (
    <article className="patient-appointment-card">
      <div className="patient-appointment-main">
        <span className="profile-avatar">
          <Stethoscope size={18} />
        </span>
        <div>
          <strong>{appointment.doctor.name}</strong>
          <span>{appointment.doctor.department.departmentName}</span>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      <div className="patient-appointment-info">
        <span>
          <CalendarDays size={15} /> {appointment.appointmentDate} at{" "}
          {appointment.appointmentTime?.slice(0, 5)}
        </span>
        <span>Booked on {formatDateTime(appointment.createdAt)}</span>
        <span>{appointment.reason || "General consultation"}</span>
      </div>
      <div className="patient-appointment-payment">
        <div>
          <span>Amount paid</span>
          <strong>
            {formatFeeFromPaise(
              appointment.consultationFeePaise,
              appointment.paymentCurrency,
            )}
          </strong>
        </div>
        <div>
          <span>Payment status</span>
          <StatusBadge status={appointment.paymentStatus} />
        </div>
      </div>
      <section
        className="patient-documents"
        aria-label={`Reports for appointment ${appointment.id}`}
      >
        <div className="patient-documents-heading">
          <div>
            <strong>Reports</strong>
            <span>
              {appointment.documents?.length ?? 0} uploaded
            </span>
          </div>
          <label
            className={`upload-document ${uploadDisabled ? "is-disabled" : ""}`}
            htmlFor={`appointment-report-${appointment.id}`}
            aria-disabled={uploadDisabled}
          >
            <Upload size={15} aria-hidden="true" />
            {uploading ? "Uploading..." : "Add report"}
          </label>
          <input
            id={`appointment-report-${appointment.id}`}
            className="sr-only"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            aria-label={`Add report for appointment ${appointment.id}`}
            onChange={(event) => onUpload(event, appointment.id)}
            disabled={uploadDisabled}
          />
        </div>
        {appointment.documents?.length ? (
          <ul className="document-list">
            {appointment.documents.map((file) => (
              <li className="document-item" key={file.id}>
                <span className="document-name" title={file.originalName}>
                  {file.originalName}
                </span>
                <button
                  type="button"
                  className="document-download"
                  aria-label={`Download ${file.originalName}`}
                  onClick={() => onDownload(appointment.id, file)}
                  disabled={downloadingDocumentId === file.id}
                >
                  <Download size={15} aria-hidden="true" />
                  {downloadingDocumentId === file.id
                    ? "Downloading..."
                    : "Download"}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="document-empty">No reports attached to this visit.</p>
        )}
      </section>
    </article>
  );
});
