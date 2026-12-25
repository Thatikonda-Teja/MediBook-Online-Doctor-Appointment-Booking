import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminAppointments,
  getDashboardStats,
  getDoctors,
  getMyAppointments,
  getMyDoctorAppointments,
  getPatients,
  uploadAppointmentDocument,
  downloadAppointmentDocument,
} from "../api";
import useLogout from "./useLogout";
import "./DashboardPages.css";

function DashboardShell({ title, children }) {
  const { signOut, isSigningOut } = useLogout();
  const user = JSON.parse(localStorage.getItem("authUser") || "null");
  const isAdmin = user?.roles?.includes("ADMIN");
  const isDoctor = user?.roles?.includes("DOCTOR");
  const roles = user?.roles?.join(", ") || "Unknown";

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>{title}</h1>
          <p>Signed in as {user?.username} ({roles})</p>
        </div>
        <button type="button" onClick={signOut} disabled={isSigningOut}>
          {isSigningOut ? "Signing out..." : "Sign out"}
        </button>
      </header>
      <nav className="dashboard-nav" aria-label="Dashboards">
        {isAdmin ? (
          <>
            <Link to="/dashboard/admin">Admin</Link>
            <Link to="/dashboard/doctor">Doctor view</Link>
            <Link to="/dashboard/patient">Patient view</Link>
          </>
        ) : isDoctor ? (
          <Link to="/dashboard/doctor">Doctor dashboard</Link>
        ) : (
          <>
            <Link to="/dashboard/patient">My appointments</Link>
            <Link to="/Appointment">Book appointment</Link>
          </>
        )}
      </nav>
      {children}
    </main>
  );
}

function AppointmentTable({ appointments }) {
  if (!appointments.length) return <p>No appointments found.</p>;
  return (
    <div className="dashboard-table-wrap">
      <table className="dashboard-table">
        <thead>
          <tr>
            <th>Patient</th>
            <th>Doctor</th>
            <th>Department</th>
            <th>Date</th>
            <th>Time</th>
            <th>Status</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => (
            <tr key={appointment.id}>
              <td>{appointment.patient.username}<br />{appointment.patient.useremail}</td>
              <td>{appointment.doctor.name}</td>
              <td>{appointment.doctor.department.departmentName}</td>
              <td>{appointment.appointmentDate}</td>
              <td>{appointment.appointmentTime.slice(0, 5)}</td>
              <td>{appointment.status}</td>
              <td>{appointment.reason || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getDashboardStats(), getAdminAppointments()])
      .then(([dashboardStats, appointmentRows]) => {
        setStats(dashboardStats);
        setAppointments(appointmentRows);
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <DashboardShell title="Admin dashboard">
      {error && <p role="alert">{error}</p>}
      {!stats && !error ? <p>Loading dashboard...</p> : null}
      {stats && (
        <section className="dashboard-stats" aria-label="Application statistics">
          <article><span>Patients</span><strong>{stats.patients}</strong></article>
          <article><span>Doctors</span><strong>{stats.doctors}</strong></article>
          <article><span>Departments</span><strong>{stats.departments}</strong></article>
          <article><span>Appointments</span><strong>{stats.appointments}</strong></article>
        </section>
      )}
      <h2>All appointments</h2>
      <AppointmentTable appointments={appointments} />
    </DashboardShell>
  );
}

export function DoctorDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState("");
  const user = JSON.parse(localStorage.getItem("authUser") || "null");
  const isAdmin = user?.roles?.includes("ADMIN");

  useEffect(() => {
    if (isAdmin) {
      getDoctors()
        .then((rows) => {
          setDoctors(rows);
          if (rows.length) setDoctorId(String(rows[0].id));
        })
        .catch((requestError) => setError(requestError.message));
      return;
    }

    getMyDoctorAppointments()
      .then(setAppointments)
      .catch((requestError) => setError(requestError.message));
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || !doctorId) return;
    getAdminAppointments({ doctorId })
      .then(setAppointments)
      .catch((requestError) => setError(requestError.message));
  }, [doctorId, isAdmin]);

  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === doctorId);
  return (
    <DashboardShell title={isAdmin ? "Doctor view" : "Doctor dashboard"}>
      {isAdmin ? (
        <>
          <label htmlFor="doctor-filter">Doctor</label>
          <select id="doctor-filter" value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>{doctor.name}</option>
            ))}
          </select>
          {selectedDoctor && (
            <p>Department: {selectedDoctor.department.departmentName} | {selectedDoctor.specialization}</p>
          )}
        </>
      ) : (
        <p>Showing appointments assigned to your doctor profile.</p>
      )}
      {error && <p role="alert">{error}</p>}
      <h2>{isAdmin ? "Patients booked with this doctor" : "Your appointments"}</h2>
      <AppointmentTable appointments={appointments} />
    </DashboardShell>
  );
}

export function PatientDashboard() {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState("");
  const [uploadingAppointmentId, setUploadingAppointmentId] = useState(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState(null);
  const user = JSON.parse(localStorage.getItem("authUser") || "null");
  const isAdmin = user?.roles?.includes("ADMIN");

  useEffect(() => {
    if (!isAdmin) {
      getMyAppointments()
        .then(setAppointments)
        .catch((requestError) => setError(requestError.message));
      return;
    }

    getPatients()
      .then((rows) => {
        setPatients(rows);
        if (rows.length) setPatientId(String(rows[0].id));
      })
      .catch((requestError) => setError(requestError.message));
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || !patientId) return;
    getAdminAppointments({ patientId })
      .then(setAppointments)
      .catch((requestError) => setError(requestError.message));
  }, [isAdmin, patientId]);

  async function handleUpload(event, appointmentId) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setError("");
      setUploadingAppointmentId(appointmentId);
      const uploadedDocument = await uploadAppointmentDocument(
        appointmentId,
        file,
      );
      setAppointments((currentAppointments) =>
        currentAppointments.map((appointment) =>
          appointment.id === appointmentId
            ? {
                ...appointment,
                documents: [...(appointment.documents || []), uploadedDocument],
              }
            : appointment,
        ),
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploadingAppointmentId(null);
      event.target.value = "";
    }
  }

  async function handleDownload(appointmentId, file) {
    try {
      setError("");
      setDownloadingDocumentId(file.id);
      const blob = await downloadAppointmentDocument(appointmentId, file.id);
      const objectUrl = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = objectUrl;
      link.download = file.originalName;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDownloadingDocumentId(null);
    }
  }

  if (!isAdmin) {
    const today = new Date();
    const todayKey = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
    const historyStatuses = new Set(["COMPLETED", "CANCELLED", "EXPIRED"]);
    const upcomingAppointments = appointments.filter(
      (appointment) =>
        appointment.appointmentDate >= todayKey &&
        !historyStatuses.has(appointment.status),
    );
    const pastAppointments = appointments.filter(
      (appointment) =>
        appointment.appointmentDate < todayKey ||
        historyStatuses.has(appointment.status),
    );

    function renderAppointmentList(rows) {
      if (!rows.length) return <p>No appointments in this section.</p>;
      return (
        <div className="patient-appointment-list">
          {rows.map((appointment) => (
            <article className="patient-appointment-card" key={appointment.id}>
              <div className="patient-appointment-details">
                <h3>{appointment.doctor.name}</h3>
                <p>
                  {appointment.doctor.department.departmentName} ·{" "}
                  {appointment.appointmentDate} at{" "}
                  {appointment.appointmentTime.slice(0, 5)}
                </p>
                <p>Status: {appointment.status}</p>
                <p>Reason: {appointment.reason || "-"}</p>
              </div>
              <div className="patient-appointment-documents">
                <h4>Reports and documents</h4>
                {appointment.documents?.length ? (
                  <ul>
                    {appointment.documents.map((file) => (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => handleDownload(appointment.id, file)}
                          disabled={downloadingDocumentId === file.id}
                        >
                          {downloadingDocumentId === file.id
                            ? "Downloading..."
                            : `Download ${file.originalName}`}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No reports uploaded yet.</p>
                )}
                 {uploadingAppointmentId === appointment.id && (
                  <p>Uploading report...</p>
                )}
                <label className="patient-report-upload">
                  <select>
                    <option value="">Select a report to upload</option>
                    <option value="medical-report">Medical Report</option>
                    <option value="id-proof">ID proof</option>
                  </select>
                  
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    onChange={(event) => handleUpload(event, appointment.id)}
                    disabled={uploadingAppointmentId === appointment.id}
                  />
                </label>
                
              </div>
            </article>
          ))}
        </div>
      );
    }

    return (
      <DashboardShell title="My appointments">
        {error && <p role="alert">{error}</p>}
        <section>
          <h2>Upcoming appointments</h2>
          {renderAppointmentList(upcomingAppointments)}
        </section>
        <section>
          <h2>Appointment history</h2>
          {renderAppointmentList(pastAppointments)}
        </section>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Patient dashboard">
      <label htmlFor="patient-filter">Patient</label>
      <select id="patient-filter" value={patientId} onChange={(event) => setPatientId(event.target.value)}>
        {patients.map((patient) => (
          <option key={patient.id} value={patient.id}>
            {patient.username} ({patient.useremail})
          </option>
        ))}
      </select>
      {error && <p role="alert">{error}</p>}
      <h2>Patient appointments</h2>
      <AppointmentTable appointments={appointments} />
    </DashboardShell>
  );
}
