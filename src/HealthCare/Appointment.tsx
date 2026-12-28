import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { showError, showSuccess } from "../Toastify";
import {
  createAppointment,
  getDepartments,
  getDoctors,
  uploadAppointmentDocument,
} from "../api";
import { CalendarDays, ChevronLeft, Clock3, HeartPulse, Stethoscope, Upload } from "lucide-react";
import type { ChangeEvent, FormEvent } from "react";
import { getStoredUser } from "../auth/session";
import type { Department, Doctor } from "../types";
import "./Style.css";

const MAX_REPORT_SIZE = 10 * 1024 * 1024;

function toLocalDateTimeValue(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

export default function Appointment() {
  const [doctorId, setDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [reason, setReason] = useState("");
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [reportFileType, setReportFileType] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();
  const minimumDateTime = new Date();
  minimumDateTime.setSeconds(0, 0);
  minimumDateTime.setMinutes(minimumDateTime.getMinutes() + 1);
  const minimumAppointmentDateTime = toLocalDateTimeValue(minimumDateTime);
  const minimumAppointmentDate = minimumAppointmentDateTime.slice(0, 10);
  const minimumAppointmentTime =
    appointmentDate === minimumAppointmentDate
      ? minimumAppointmentDateTime.slice(11, 16)
      : undefined;

  useEffect(() => {
    let isCurrent = true;
    Promise.all([getDepartments(), getDoctors()])
      .then(([departmentData, doctorData]) => {
        if (!isCurrent) return;
        setDepartments(departmentData);
        setDoctors(doctorData);
      })
      .catch((error) => {
        if (isCurrent) {
          const detail = error instanceof Error ? ` ${error.message}` : "";
          setLoadError(`Unable to load departments and doctors.${detail}`);
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  async function onDepartmentChange(event: ChangeEvent<HTMLSelectElement>) {
    const selectedDepartmentId = event.target.value;
    setDepartmentId(selectedDepartmentId);
    setDoctorId("");
    setDoctors([]);
    try {
      setDoctors(await getDoctors(selectedDepartmentId || undefined));
      setLoadError("");
    } catch (error: unknown) {
      const detail = error instanceof Error ? ` ${error.message}` : "";
      setLoadError(`Unable to load doctors for this department.${detail}`);
    }
  }

  async function handleAppointmentDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!doctorId || !appointmentDate || !appointmentTime) {
      showError("Please choose a doctor, date, and time.");
      return;
    }

    const normalizedTime =
      appointmentTime.length === 5 ? `${appointmentTime}:00` : appointmentTime;
    const appointmentDateTime = new Date(
      `${appointmentDate}T${normalizedTime}`,
    );
    if (
      Number.isNaN(appointmentDateTime.getTime()) ||
      appointmentDateTime <= new Date()
    ) {
      showError("Choose a future appointment date and time.");
      return;
    }

    setIsSubmitting(true);
    try {
      const appointment = await createAppointment({
        doctorId: Number(doctorId),
        appointmentDate,
        appointmentTime,
      
        reason,
      });

      let reportUploadError = "";
      if (reportFile) {
        try {
          await uploadAppointmentDocument(
            appointment.id,
            reportFile,
            reportFileType || "medical-report",
          );
        } catch (error: unknown) {
          reportUploadError =
            error instanceof Error
              ? error.message
              : "The report could not be uploaded.";
        }
      }


      if (reportUploadError) {
        showError(
          `Appointment #${appointment.id} was booked, but the report upload failed. You can upload it from My appointments.`,
        );
      } else {
        showSuccess(`Appointment #${appointment.id} booked with ${appointment.doctor.name}`);
      }
      navigate("/ConfirmationMessage", {
        state: {
          ...appointment,
          reportUploaded: Boolean(reportFile) && !reportUploadError,
          reportUploadError,
        },
      });
    } catch (error: unknown) {
      showError(
        error instanceof Error ? error.message : "Unable to book the appointment.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReportChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    if (file && file.size > MAX_REPORT_SIZE) {
      showError("Reports must be 10 MB or smaller.");
      event.target.value = "";
      setReportFile(null);
      return;
    }
    setReportFile(file);
  }

  const user = getStoredUser();
  return (
    <main className="booking-page">
      <header className="booking-header">
        <div className="brand">
          <span className="brand-mark"><HeartPulse size={21} /></span>
          <span><strong>AUREVIA</strong><small>HEALTH</small></span>
        </div>
        <Link className="booking-back" to="/dashboard/patient"><ChevronLeft size={17} /> My appointments</Link>
      </header>
      <div className="booking-layout">
        <div className="booking-title">
          <span className="section-kicker">Appointment</span>
          <h1>Book a consultation</h1>
          <p>Booking for {user?.username}</p>
        </div>
        <div className="booking-card">
          <form className="booking-form" onSubmit={handleAppointmentDetails}>
            <div className="booking-form-grid">
              <label className="booking-field" htmlFor="departmentId">Department
                <select id="departmentId" value={departmentId} onChange={onDepartmentChange} disabled={isLoading}>
                  <option value="">All departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>{department.departmentName}</option>
                  ))}
                </select>
              </label>
              <label className="booking-field" htmlFor="doctorName">Doctor
                <select id="doctorName" value={doctorId} onChange={(event) => setDoctorId(event.target.value)} disabled={isLoading || Boolean(loadError)}>
                  <option value="">Select a doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>{doctor.name} - {doctor.specialization}</option>
                  ))}
                </select>
              </label>
              <label className="booking-field" htmlFor="appointmentDate">Date
                <input type="date" id="appointmentDate" value={appointmentDate} min={minimumAppointmentDate} onChange={(event) => setAppointmentDate(event.target.value)} />
              </label>
              <label className="booking-field" htmlFor="appointmentTime">Time
                <input type="time" id="appointmentTime" value={appointmentTime} min={minimumAppointmentTime} onChange={(event) => setAppointmentTime(event.target.value)} />
              </label>
            </div>
            {isLoading && <p>Loading departments and doctors...</p>}
            {loadError && <p className="booking-error" role="alert">{loadError}</p>}
            <label className="booking-field" htmlFor="reason">Reason for visit (optional)
              <textarea id="reason" value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} placeholder="Briefly describe the reason for your visit" />
            </label>
            <label className="booking-field" htmlFor="fileType">Report type
              <select id="fileType" value={reportFileType} onChange={(event) => setReportFileType(event.target.value)} disabled={isSubmitting}>
                <option value="">Select a report type</option>
                <option value="medical-report">Medical report</option>
                <option value="id-proof">ID proof</option>
              </select>
            </label>
            <label className="booking-field" htmlFor="reportFile">Attach report (optional)
              <input id="reportFile" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={handleReportChange} disabled={isSubmitting} />
            </label>
            {reportFile && <p className="booking-error" style={{color:"var(--muted-text)"}}>Selected: {reportFile.name}</p>}
            <button className="booking-submit" disabled={isSubmitting || isLoading || Boolean(loadError)} type="submit">
              {isSubmitting ? (reportFile ? "Booking and uploading..." : "Booking...") : "Confirm appointment"}
            </button>
          </form>
          <aside className="booking-summary">
            <span className="section-kicker">Visit summary</span>
            <h2>Your appointment</h2>
            <div className="booking-summary-item"><Stethoscope size={18} /><div><strong>Specialist</strong><span>{doctors.find((doctor) => String(doctor.id) === doctorId)?.name || "Select a doctor"}</span></div></div>
            <div className="booking-summary-item"><CalendarDays size={18} /><div><strong>Date</strong><span>{appointmentDate || "Select a date"}</span></div></div>
            <div className="booking-summary-item"><Clock3 size={18} /><div><strong>Time</strong><span>{appointmentTime || "Select a time"}</span></div></div>
            <div className="booking-summary-item"><Upload size={18} /><div><strong>Documents</strong><span>{reportFile ? reportFile.name : "No document attached"}</span></div></div>
          </aside>
        </div>
      </div>
    </main>
  )
}