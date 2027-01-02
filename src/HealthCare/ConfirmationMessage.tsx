import { Link, useLocation } from "react-router";
import useLogout from "./useLogout";
import { Check, HeartPulse } from "lucide-react";
import type { Appointment } from "../types";
import { formatDateTime, formatFeeFromPaise } from "../formatters";
import "./Style.css";

interface ConfirmationState extends Appointment {
  reportUploaded?: boolean;
  reportUploadError?: string;
  viewingExistingAppointment?: boolean;
}

export default function ConfirmationMessage() {
  const location = useLocation();
  const appointmentData = location.state as ConfirmationState | null;
  const viewingExistingAppointment =
    appointmentData?.viewingExistingAppointment ?? false;
  const { signOut, isSigningOut } = useLogout();

  return (
    <main className="confirmation-page">
      {appointmentData ? (
        <section className="confirmation-card">
          <span className="confirmation-icon"><Check size={28} /></span>
          <h1>
            {viewingExistingAppointment
              ? "Appointment details"
              : "Appointment confirmed"}
          </h1>
          <p>
            {viewingExistingAppointment
              ? "Review the details of your scheduled visit."
              : "Your visit has been added to your care schedule."}
          </p>
          <div className="confirmation-details">
            <div><span>Appointment</span><strong>#{appointmentData.id}</strong></div>
            <div><span>Patient</span><strong>{appointmentData.patient.username}</strong></div>
            <div><span>Doctor</span><strong>{appointmentData.doctor.name}</strong></div>
            <div><span>Department</span><strong>{appointmentData.doctor.department.departmentName}</strong></div>
            <div><span>Date & time</span><strong>{appointmentData.appointmentDate} · {appointmentData.appointmentTime.slice(0, 5)}</strong></div>
            <div><span>Status</span><strong>{appointmentData.status}</strong></div>
            <div><span>Consultation fee</span><strong>{formatFeeFromPaise(appointmentData.consultationFeePaise, appointmentData.paymentCurrency)}</strong></div>
            <div><span>Payment status</span><strong>{appointmentData.paymentStatus}</strong></div>
            <div><span>Booked on</span><strong>{formatDateTime(appointmentData.createdAt)}</strong></div>
          </div>
          {appointmentData.reportUploaded && <p role="status">Report uploaded successfully.</p>}
          {appointmentData.reportUploadError && <p role="alert">Report upload failed: {appointmentData.reportUploadError}</p>}
          <div className="confirmation-actions">
            <Link to="/dashboard/patient">View my appointments</Link>
            <Link to="/Appointment">Book another visit</Link>
          </div>
          <button type="button" className="booking-back" onClick={signOut} disabled={isSigningOut} style={{margin:"20px auto 0"}}>
            {isSigningOut ? "Signing out..." : "Sign out"}
          </button>
        </section>
      ) : (
        <section className="confirmation-card"><HeartPulse size={30} /><p role="status">Appointment details are unavailable.</p></section>
      )}
    </main>
  );
}
