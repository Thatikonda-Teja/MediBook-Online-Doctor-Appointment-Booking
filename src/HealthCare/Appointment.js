import { useEffect, useState } from "react";
import AddInputValues from "./AddInputValues";
import { Link, useNavigate } from "react-router-dom";
import { showError, showSuccess } from "../Toastify";
import {
  createAppointment,
  getDepartments,
  getDoctors,
  uploadAppointmentDocument,
} from "../api";

const MAX_REPORT_SIZE = 10 * 1024 * 1024;

function toLocalDateTimeValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

export default function Appointment() {
  const [doctorId, setDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [reason, setReason] = useState("");
  const [reportFile, setReportFile] = useState(null);
  const [reportFileType, setReportFileType] = useState("");
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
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

  async function onDepartmentChange(event) {
    const selectedDepartmentId = event.target.value;
    setDepartmentId(selectedDepartmentId);
    setDoctorId("");
    setDoctors([]);
    try {
      setDoctors(await getDoctors(selectedDepartmentId || undefined));
      setLoadError("");
    } catch (error) {
      const detail = error instanceof Error ? ` ${error.message}` : "";
      setLoadError(`Unable to load doctors for this department.${detail}`);
    }
  }

  async function handleAppointmentDetails(event) {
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
          await uploadAppointmentDocument(appointment.id, reportFile);
        } catch (error) {
          reportUploadError =
            error.message || "The report could not be uploaded.";
        }
      }

       if(reportFileType) {
        try {
          await uploadAppointmentDocument(appointment.id, reportFile, reportFileType);
        } catch (error) {
          reportUploadError =
            error.message || "The report could not be uploaded.";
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
    } catch (error) {
      showError(error.message || "Unable to book the appointment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReportChange(event) {
    const file = event.target.files?.[0] || null;
    if (file && file.size > MAX_REPORT_SIZE) {
      showError("Reports must be 10 MB or smaller.");
      event.target.value = "";
      setReportFile(null);
      return;
    }
    setReportFile(file);
  }

  const user = JSON.parse(localStorage.getItem("authUser") || "null");
  return (
    <div className="appointment">
      <nav aria-label="Patient navigation">
        <Link to="/dashboard/patient">My appointments and history</Link>
      </nav>
      <h1 className="text-2x1 md:text-4xl font-bold text-sky-800 mb-5 text-center p-4">Booking An Appointment</h1>
      <p>Booking for: {user?.username}</p>
      <form onSubmit={handleAppointmentDetails}>
        <label htmlFor="departmentId">Choose a Department:</label><br />
        <select id="departmentId" value={departmentId} onChange={onDepartmentChange} disabled={isLoading}>
          <option value="">All departments</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>{department.departmentName}</option>
          ))}
        </select>
        <br />
        <label htmlFor="doctorName">Choose a Doctor:</label><br />
        <select id="doctorName" value={doctorId} onChange={(event) => setDoctorId(event.target.value)} disabled={isLoading || Boolean(loadError)}>
          <option value="">Select a doctor</option>
          {doctors.map((doctor) => (
            <option key={doctor.id} value={doctor.id}>
              {doctor.name} - {doctor.specialization}
            </option>
          ))}
        </select>
        {isLoading && <p>Loading departments and doctors...</p>}
        {loadError && <p role="alert">{loadError}</p>}

        <AddInputValues textLabel="Appointment date" inputType="date" inputId="appointmentDate" inputValue={appointmentDate} min={minimumAppointmentDate} onInputChange={(event) => setAppointmentDate(event.target.value)} />
        <AddInputValues textLabel="Appointment time" inputType="time" inputId="appointmentTime" inputValue={appointmentTime} min={minimumAppointmentTime} onInputChange={(event) => setAppointmentTime(event.target.value)} />
        <label htmlFor="reason">Reason for visit (optional):<br />
          <textarea id="reason" value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} />
        </label>
        <br />
        <select id="fileType" value={reportFileType} onChange={(event) => setReportFileType(event.target.value)} disabled={isSubmitting}>
          <option value="">Select a report to upload</option>

          <option value="medical-report">Medical Report</option>
          <option value="id-proof">ID proof</option>
        </select>
        <br />
        <input
          id="reportFile"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          onChange={handleReportChange}
          disabled={isSubmitting}
        />
        {reportFile && <p>Selected report: {reportFile.name}</p>}
        <button disabled={isSubmitting || isLoading || Boolean(loadError)} type="submit" className="text-xl md:text-2xl text-white rounded bg-sky-700 p-2 w-[300px] h-auto opacity-70">
          {isSubmitting
            ? reportFile
              ? "Booking and uploading..."
              : "Booking..."
            : "Book Appointment"}
        </button>
      </form>
    </div>
  )
}