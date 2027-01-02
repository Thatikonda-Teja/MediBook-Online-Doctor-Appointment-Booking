import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { showError, showSuccess } from "../Toastify";
import {
  createAppointmentCheckout,
  getDepartments,
  getDoctors,
  uploadAppointmentDocument,
  verifyAppointmentPayment,
} from "../api";
import { CalendarDays, ChevronLeft, Clock3, HeartPulse, Stethoscope, Upload } from "lucide-react";
import type { ChangeEvent, FormEvent } from "react";
import { getStoredUser } from "../auth/session";
import { formatFeeFromPaise } from "../formatters";
import type {
  CheckoutSession,
  Department,
  Doctor,
  VerifyPaymentRequest,
} from "../types";
import "./Style.css";

const MAX_REPORT_SIZE = 10 * 1024 * 1024;
const RAZORPAY_CHECKOUT_URL =
  "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: { description?: string };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name?: string; email?: string };
  handler: (response: RazorpayCheckoutResponse) => void;
  modal: { ondismiss: () => void };
}

interface RazorpayInstance {
  open(): void;
  on(
    event: "payment.failed",
    callback: (response: RazorpayFailureResponse) => void,
  ): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_URL}"]`,
    );
    if (!script) {
      script = document.createElement("script");
      script.src = RAZORPAY_CHECKOUT_URL;
      script.async = true;
      document.body.appendChild(script);
    }

    script.addEventListener("load", () => {
      if (window.Razorpay) resolve();
      else reject(new Error("Razorpay Checkout failed to initialize."));
    }, { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error("Unable to load Razorpay Checkout.")),
      { once: true },
    );
  });
}

function openRazorpayCheckout(
  session: CheckoutSession,
  patient: { username?: string; useremail?: string },
  onSuccess: (response: RazorpayCheckoutResponse) => void,
  onFailure: (message: string) => void,
  onDismiss: () => void,
) {
  if (!window.Razorpay) {
    throw new Error("Razorpay Checkout is not available.");
  }
  const checkout = new window.Razorpay({
    key: session.keyId,
    amount: session.amountPaise,
    currency: session.currency,
    name: "Aurevia Health",
    description: `Consultation with ${session.doctorName}`,
    order_id: session.orderId,
    prefill: { name: patient.username, email: patient.useremail },
    handler: onSuccess,
    modal: { ondismiss: onDismiss },
  });
  checkout.on("payment.failed", (response) =>
    onFailure(
      response.error?.description ??
        "Payment was not completed. You can retry while your reservation is active.",
    ),
  );
  checkout.open();
}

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
  const [isVerifying, setIsVerifying] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSession, setCheckoutSession] =
    useState<CheckoutSession | null>(null);
  const [pendingVerification, setPendingVerification] =
    useState<RazorpayCheckoutResponse | null>(null);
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
    const selectedDoctor = doctors.find(
      (doctor) => String(doctor.id) === doctorId,
    );
    if (!doctorId || !appointmentDate || !appointmentTime) {
      showError("Please choose a doctor, date, and time.");
      return;
    }
    if (!selectedDoctor || selectedDoctor.consultationFeePaise === null) {
      showError("The selected doctor does not have a consultation fee configured.");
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
    setCheckoutError("");
    try {
      await loadRazorpayCheckout();
      const checkout = await createAppointmentCheckout({
        doctorId: Number(doctorId),
        appointmentDate,
        appointmentTime,
        reason,
        checkoutRequestId: crypto.randomUUID(),
      });
      setCheckoutSession(checkout);
      openRazorpayCheckout(
        checkout,
        { username: user?.username, useremail: user?.useremail },
        (response) => {
          setPendingVerification(response);
          void verifyCheckoutPayment(checkout, response);
        },
        setCheckoutError,
        () =>
          setCheckoutError(
            "Checkout was closed. Retry payment while the 5-minute reservation is active.",
          ),
      );
    } catch (error: unknown) {
      showError(
        error instanceof Error
          ? error.message
          : "Unable to start payment for the appointment.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function verifyCheckoutPayment(
    checkout: CheckoutSession,
    response: RazorpayCheckoutResponse,
  ) {
    setIsVerifying(true);
    setCheckoutError("");
    const payment: VerifyPaymentRequest = {
      appointmentId: checkout.appointmentId,
      razorpayOrderId: response.razorpay_order_id,
      razorpayPaymentId: response.razorpay_payment_id,
      razorpaySignature: response.razorpay_signature,
    };
    try {
      const appointment = await verifyAppointmentPayment(payment);
      setPendingVerification(null);
      if (appointment.paymentStatus !== "PAID") {
        setCheckoutError(
          appointment.paymentStatus === "REFUNDED"
            ? "The reservation expired before payment completed. Your payment has been refunded."
            : "The reservation expired before payment completed. The payment is being refunded; contact support if it is not returned.",
        );
        setCheckoutSession(null);
        return;
      }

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
          `Appointment #${appointment.id} was paid, but the report upload failed. You can upload it from My appointments.`,
        );
      } else {
        showSuccess(
          `Payment received for appointment #${appointment.id} with ${appointment.doctor.name}`,
        );
      }
      navigate("/ConfirmationMessage", {
        state: {
          ...appointment,
          reportUploaded: Boolean(reportFile) && !reportUploadError,
          reportUploadError,
        },
      });
    } catch (error: unknown) {
      setCheckoutError(
        `Payment confirmation could not be checked. Do not pay again; retry verification. ${
          error instanceof Error ? error.message : ""
        }`,
      );
    } finally {
      setIsVerifying(false);
    }
  }

  async function retryCheckoutPayment() {
    if (!checkoutSession || !window.Razorpay) return;
    setCheckoutError("");
    openRazorpayCheckout(
      checkoutSession,
      { username: user?.username, useremail: user?.useremail },
      (response) => {
        setPendingVerification(response);
        void verifyCheckoutPayment(checkoutSession, response);
      },
      setCheckoutError,
      () =>
        setCheckoutError(
          "Checkout was closed. Retry payment while the 5-minute reservation is active.",
        ),
    );
  }

  function retryPaymentVerification() {
    if (checkoutSession && pendingVerification) {
      void verifyCheckoutPayment(checkoutSession, pendingVerification);
    }
  }

  function clearExpiredCheckout() {
    setCheckoutSession(null);
    setPendingVerification(null);
    setCheckoutError("");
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
  const selectedDoctor = doctors.find(
    (doctor) => String(doctor.id) === doctorId,
  );
  const checkoutExpired =
    checkoutSession !== null &&
    new Date(checkoutSession.expiresAt).getTime() <= Date.now();
  const displayFee =
    checkoutSession?.amountPaise ?? selectedDoctor?.consultationFeePaise;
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
                <select id="departmentId" value={departmentId} onChange={onDepartmentChange} disabled={isLoading || Boolean(checkoutSession)}>
                  <option value="">All departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>{department.departmentName}</option>
                  ))}
                </select>
              </label>
              <label className="booking-field" htmlFor="doctorName">Doctor
                <select id="doctorName" value={doctorId} onChange={(event) => setDoctorId(event.target.value)} disabled={isLoading || Boolean(loadError) || Boolean(checkoutSession)}>
                  <option value="">Select a doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id} disabled={doctor.consultationFeePaise === null}>
                      {doctor.name} - {doctor.specialization}
                      {doctor.consultationFeePaise === null ? " (fee not set)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="booking-field" htmlFor="appointmentDate">Date
                <input type="date" id="appointmentDate" value={appointmentDate} min={minimumAppointmentDate} onChange={(event) => setAppointmentDate(event.target.value)} disabled={Boolean(checkoutSession)} />
              </label>
              <label className="booking-field" htmlFor="appointmentTime">Time
                <input type="time" id="appointmentTime" value={appointmentTime} min={minimumAppointmentTime} onChange={(event) => setAppointmentTime(event.target.value)} disabled={Boolean(checkoutSession)} />
              </label>
            </div>
            {isLoading && <p>Loading departments and doctors...</p>}
            {loadError && <p className="booking-error" role="alert">{loadError}</p>}
            <label className="booking-field" htmlFor="reason">Reason for visit (optional)
              <textarea id="reason" value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} placeholder="Briefly describe the reason for your visit" disabled={Boolean(checkoutSession)} />
            </label>
            <label className="booking-field" htmlFor="fileType">Report type
              <select id="fileType" value={reportFileType} onChange={(event) => setReportFileType(event.target.value)} disabled={isSubmitting || Boolean(checkoutSession)}>
                <option value="">Select a report type</option>
                <option value="medical-report">Medical report</option>
                <option value="id-proof">ID proof</option>
              </select>
            </label>
            <label className="booking-field" htmlFor="reportFile">Attach report (optional)
              <input id="reportFile" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={handleReportChange} disabled={isSubmitting || Boolean(checkoutSession)} />
            </label>
            {reportFile && <p className="booking-error" style={{color:"var(--muted-text)"}}>Selected: {reportFile.name}</p>}
            {displayFee != null && (
              <p className="booking-payment-total">
                Amount payable: <strong>{formatFeeFromPaise(displayFee)}</strong>
              </p>
            )}
            {checkoutError && <p className="booking-error" role="alert">{checkoutError}</p>}
            {checkoutSession && !checkoutExpired && !pendingVerification && (
              <p className="booking-payment-expiry" role="status">
                Complete payment within 5 minutes to hold this appointment.
              </p>
            )}
            {checkoutSession && checkoutExpired && (
              <p className="booking-error" role="alert">
                This payment reservation expired. Start a new booking to try again.
              </p>
            )}
            {pendingVerification ? (
              <button
                className="booking-submit"
                type="button"
                disabled={isVerifying}
                onClick={retryPaymentVerification}
              >
                {isVerifying ? "Verifying payment..." : "Retry payment verification"}
              </button>
            ) : checkoutSession && !checkoutExpired ? (
              <button
                className="booking-submit"
                type="button"
                disabled={isVerifying}
                onClick={() => void retryCheckoutPayment()}
              >
                Retry payment
              </button>
            ) : (
              <button
                className="booking-submit"
                disabled={
                  isSubmitting ||
                  isVerifying ||
                  isLoading ||
                  Boolean(loadError) ||
                  !selectedDoctor ||
                  selectedDoctor.consultationFeePaise === null
                }
                type="submit"
              >
                {isSubmitting ? "Preparing secure checkout..." : "Continue to payment"}
              </button>
            )}
            {checkoutExpired && !pendingVerification && (
              <button
                className="booking-back"
                type="button"
                onClick={clearExpiredCheckout}
              >
                Start a new booking
              </button>
            )}
          </form>
          <aside className="booking-summary">
            <span className="section-kicker">Visit summary</span>
            <h2>Your appointment</h2>
            <div className="booking-summary-item"><Stethoscope size={18} /><div><strong>Specialist</strong><span>{selectedDoctor?.name || "Select a doctor"}</span></div></div>
            <div className="booking-summary-item"><CalendarDays size={18} /><div><strong>Date</strong><span>{appointmentDate || "Select a date"}</span></div></div>
            <div className="booking-summary-item"><Clock3 size={18} /><div><strong>Time</strong><span>{appointmentTime || "Select a time"}</span></div></div>
            <div className="booking-summary-item"><Upload size={18} /><div><strong>Documents</strong><span>{reportFile ? reportFile.name : "No document attached"}</span></div></div>
            <div className="booking-summary-item"><span>₹</span><div><strong>Consultation fee</strong><span>{displayFee == null ? "Fee not configured" : formatFeeFromPaise(displayFee)}</span></div></div>
          </aside>
        </div>
      </div>
    </main>
  )
}