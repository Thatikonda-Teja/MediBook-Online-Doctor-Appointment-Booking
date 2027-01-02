import { lazy, Suspense } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router";
import { ToastContainer } from "react-toastify";
import "./App.css";
import ProtectedRoute from "./HealthCare/ProtectedRoute";

const RegisterForm = lazy(() => import("./HealthCare/RegisterForm"));
const SuccessMessage = lazy(() => import("./HealthCare/SuccessMessage"));
const LogIn = lazy(() => import("./HealthCare/LogIn"));
const BookingAppointmentMessage = lazy(
  () => import("./HealthCare/BookingAppointmentMessage"),
);
const Appointment = lazy(() => import("./HealthCare/Appointment"));
const ConfirmationMessage = lazy(
  () => import("./HealthCare/ConfirmationMessage"),
);
const LandingPage = lazy(() => import("./HealthCare/LandingPage"));
const AdminDashboard = lazy(
  () => import("./HealthCare/dashboards/AdminDashboard"),
);
const DoctorConsultationFeesDashboard = lazy(
  () => import("./HealthCare/dashboards/DoctorConsultationFeesDashboard"),
);
const DoctorDashboard = lazy(
  () => import("./HealthCare/dashboards/DoctorDashboard"),
);
const PatientDashboard = lazy(
  () => import("./HealthCare/dashboards/PatientDashboard"),
);

function Unauthorized() {
  return (
    <main className="p-8 text-center">
      <h1 className="text-3xl font-bold text-sky-800">Access denied</h1>
      <p>Your account doesn't have permission to access this page.</p>
    </main>
  );
}

function NotFound() {
  return (
    <main className="p-8 text-center">
      <h1 className="text-3xl font-bold text-sky-800">Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link className="inline-block mt-4 text-teal-800 underline" to="/">
        Return home
      </Link>
    </main>
  );
}

function App() {
  return (
    <div className="App">
      <ToastContainer />
      <BrowserRouter>
        <Suspense fallback={<main role="status" className="p-8 text-center">Loading page...</main>}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/registerform" element={<RegisterForm />} />
            <Route path="/successMessage" element={<SuccessMessage />} />
            <Route path="/Login" element={<LogIn />} />
            <Route
              path="/BookingAppointmentMessage"
              element={
                <ProtectedRoute requiredRole="PATIENT">
                  <BookingAppointmentMessage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/Appointment"
              element={
                <ProtectedRoute requiredRole="PATIENT">
                  <Appointment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ConfirmationMessage"
              element={
                <ProtectedRoute requiredRole="PATIENT">
                  <ConfirmationMessage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/doctor-consultation-fees"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <DoctorConsultationFeesDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/doctor"
              element={
                <ProtectedRoute requiredRole={["ADMIN", "DOCTOR"]}>
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/patient"
              element={
                <ProtectedRoute requiredRole={["ADMIN", "PATIENT"]}>
                  <PatientDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </div>
  );
}

export default App;
