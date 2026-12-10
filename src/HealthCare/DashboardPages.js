import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminAppointments,
  getDashboardStats,
  getDoctors,
  getMyDoctorAppointments,
  getPatients,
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
        ) : isDoctor ? <Link to="/dashboard/doctor">Doctor dashboard</Link> : null}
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
  const user = JSON.parse(localStorage.getItem("authUser") || "null");
  const isAdmin = user?.roles?.includes("ADMIN");

  useEffect(() => {
    getPatients()
      .then((rows) => {
        setPatients(rows);
        if (rows.length) setPatientId(String(rows[0].id));
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  useEffect(() => {
    if (!isAdmin || !patientId) return;
    getAdminAppointments({ patientId })
      .then(setAppointments)
      .catch((requestError) => setError(requestError.message));
  }, [isAdmin, patientId]);

  return (
    <DashboardShell title={isAdmin ? "Patient dashboard" : "Patient list"}>
      {isAdmin ? (
        <>
          <label htmlFor="patient-filter">Patient</label>
          <select id="patient-filter" value={patientId} onChange={(event) => setPatientId(event.target.value)}>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.username} ({patient.useremail})
              </option>
            ))}
          </select>
        </>
      ) : (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((patient) => (
                <tr key={patient.id}>
                  <td>{patient.username}</td>
                  <td>{patient.useremail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!patients.length && <p>No patients found.</p>}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {isAdmin && (
        <>
          <h2>Patient appointments</h2>
          <AppointmentTable appointments={appointments} />
        </>
      )}
    </DashboardShell>
  );
}
