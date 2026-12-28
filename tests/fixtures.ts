import type { Appointment, Department, Doctor, PatientSummary } from "../src/types";

export const department: Department = {
  id: 1,
  departmentName: "Cardiology",
  description: "Heart care",
  isActive: true,
};

export const doctor: Doctor = {
  id: 3,
  name: "Dr. Asha Rao",
  specialization: "Cardiology",
  isActive: true,
  department,
};

export const patient: PatientSummary = {
  id: 7,
  username: "Test Patient",
  useremail: "patient@example.com",
};

export const appointment: Appointment = {
  id: 42,
  patient,
  doctor,
  appointmentDate: "2099-01-15",
  appointmentTime: "09:00:00",
  reason: "Annual check-up",
  status: "CONFIRMED",
  documents: [],
};
