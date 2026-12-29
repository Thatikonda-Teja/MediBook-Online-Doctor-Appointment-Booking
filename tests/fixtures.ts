import type {
  Appointment,
  Department,
  Doctor,
  DoctorAppointmentPage,
  PatientAppointmentPage,
  PatientSummary,
} from "../src/types";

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

export const patientAppointmentPage: PatientAppointmentPage = {
  data: [appointment],
  pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  summary: {
    upcomingCount: 1,
    pastCount: 0,
    documentCount: 0,
    nextAppointment: appointment,
  },
};

export const doctorAppointmentPage: DoctorAppointmentPage = {
  data: [appointment],
  pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  summary: { totalCount: 1, todayCount: 0, pendingCount: 0 },
};
