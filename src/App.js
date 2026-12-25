import React from "react"
import './App.css';
import RegisterForm from './HealthCare/RegisterForm';
import SuccessMessage from './HealthCare/SuccessMessage';
import LogIn from './HealthCare/LogIn';
import BookingAppointmentMessage from "./HealthCare/BookingAppointmentMessage";
import Appointment from "./HealthCare/Appointment";
import ConfirmationMessage from "./HealthCare/ConfirmationMessage"
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import LandingPage from "./HealthCare/LandingPage";
import ProtectedRoute from "./HealthCare/ProtectedRoute";
import {
  AdminDashboard,
  DoctorDashboard,
  PatientDashboard,
} from "./HealthCare/DashboardPages";

function Unauthorized() {
  return (
    <main className="p-8 text-center">
      <h1 className="text-3xl font-bold text-sky-800">Access denied</h1>
      <p>Your account doesn't have permission to access this page.</p>
    </main>
  );
}

function App() {
  return (
    <div className="App">
      <ToastContainer />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/registerform" element={<RegisterForm />} />
          <Route path="/successMessage" element={<SuccessMessage />} />
          <Route path="/Login" element={<LogIn />} />
          <Route path="/BookingAppointmentMessage" element={
            <ProtectedRoute requiredRole="PATIENT"><BookingAppointmentMessage /></ProtectedRoute>
          } />
          <Route path="/Appointment" element={
            <ProtectedRoute requiredRole="PATIENT"><Appointment /></ProtectedRoute>
          } />
          <Route path="/ConfirmationMessage" element={
            <ProtectedRoute requiredRole="PATIENT"><ConfirmationMessage /></ProtectedRoute>
          } />
          <Route path="/dashboard/admin" element={
            <ProtectedRoute requiredRole="ADMIN"><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/dashboard/doctor" element={
            <ProtectedRoute requiredRole={["ADMIN", "DOCTOR"]}><DoctorDashboard /></ProtectedRoute>
          } />
          <Route path="/dashboard/patient" element={
            <ProtectedRoute requiredRole={["ADMIN", "PATIENT"]}><PatientDashboard /></ProtectedRoute>
          } />
          <Route path="/unauthorized" element={<Unauthorized />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
