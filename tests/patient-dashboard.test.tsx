import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAppointmentStatuses,
  getAdminAppointments,
  getDepartments,
  getDoctors,
  getMyAppointments,
  getPatients,
} from "../src/api";
import PatientDashboard from "../src/HealthCare/dashboards/PatientDashboard";
import ConfirmationMessage from "../src/HealthCare/ConfirmationMessage";
import { appointment, patientAppointmentPage } from "./fixtures";

vi.mock("../src/api", () => ({
  downloadAppointmentDocument: vi.fn(),
  getAppointmentStatuses: vi.fn(),
  getAdminAppointments: vi.fn(),
  getDepartments: vi.fn(),
  getDoctors: vi.fn(),
  getMyAppointments: vi.fn(),
  getPatients: vi.fn(),
  logoutUser: vi.fn(),
  uploadAppointmentDocument: vi.fn(),
}));

describe("patient dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("authToken", "patient-token");
    localStorage.setItem(
      "authUser",
      JSON.stringify({
        id: 7,
        username: "Test Patient",
        useremail: "patient@example.com",
        roles: ["PATIENT"],
      }),
    );
    vi.mocked(getMyAppointments).mockResolvedValue(patientAppointmentPage);
    vi.mocked(getDoctors).mockResolvedValue([appointment.doctor]);
    vi.mocked(getDepartments).mockResolvedValue([
      appointment.doctor.department,
    ]);
    vi.mocked(getAppointmentStatuses).mockResolvedValue([
      { code: "CONFIRMED", label: "Confirmed" },
    ]);
  });

  it("loads and displays the signed-in patient's appointments", async () => {
    render(<MemoryRouter><PatientDashboard /></MemoryRouter>);

    const currentHour = new Date().getHours();
    const expectedGreeting =
      currentHour < 12
        ? "Good morning"
        : currentHour < 18
          ? "Good afternoon"
          : "Good evening";
    expect(
      await screen.findByRole("heading", {
        name: `${expectedGreeting}, Test Patient`,
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Annual check-up")).toBeInTheDocument();
    expect(screen.getByText("Amount paid")).toBeInTheDocument();
    expect(screen.getByText("Payment status")).toBeInTheDocument();
    expect(screen.getByText("₹750.00")).toBeInTheDocument();
    expect(screen.getByText(/^Booked on /)).toBeInTheDocument();
    expect(screen.getByText("paid")).toBeInTheDocument();
    expect(screen.getAllByText("Dr. Asha Rao")).toHaveLength(2);
    await waitFor(() => expect(getMyAppointments).toHaveBeenCalledTimes(1));
    expect(getMyAppointments).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: "appointmentDate",
      sortOrder: "DESC",
    });
    expect(getPatients).not.toHaveBeenCalled();
    expect(getAdminAppointments).not.toHaveBeenCalled();
  });

  it("sends filter selections to the appointment API", async () => {
    render(
      <MemoryRouter>
        <PatientDashboard />
      </MemoryRouter>,
    );

    await screen.findByText("Annual check-up");
    expect(screen.queryByLabelText("Doctor name")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Filters and sorting" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Doctor name")).toBeEnabled(),
    );
    expect(
      screen.getByRole("option", { name: "Dr. Asha Rao" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Cardiology" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Confirmed" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Doctor name"), {
      target: { value: "Dr. Asha Rao" },
    });
    fireEvent.change(screen.getByLabelText("Department"), {
      target: { value: "Cardiology" },
    });
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "CONFIRMED" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() =>
      expect(getMyAppointments).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        sortBy: "appointmentDate",
        sortOrder: "DESC",
        doctorName: "Dr. Asha Rao",
        departmentName: "Cardiology",
        status: "CONFIRMED",
      }),
    );
    expect(
      screen.getByRole("button", { name: /Filters and sorting/ }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps multiple reports in separate download rows", async () => {
    const reports = ["visit-summary.pdf", "lab-report.pdf", "scan-result.png"];
    vi.mocked(getMyAppointments).mockResolvedValue({
      ...patientAppointmentPage,
      data: [
        {
          ...appointment,
          documents: reports.map((originalName, index) => ({
            id: index + 1,
            originalName,
            mimeType: "application/pdf",
            fileSize: 100,
            createdAt: "2026-10-01T10:00:00.000Z",
            fileType: "medical-report",
          })),
        },
      ],
      summary: { ...patientAppointmentPage.summary, documentCount: 3 },
    });

    render(
      <MemoryRouter>
        <PatientDashboard />
      </MemoryRouter>,
    );

    for (const report of reports) {
      expect(await screen.findByText(report)).toBeInTheDocument();
    }
    expect(
      screen.getAllByRole("button", { name: /^Download / }),
    ).toHaveLength(3);
  });

  it("opens the appointment details from Manage visit", async () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/patient"]}>
        <Routes>
          <Route path="/dashboard/patient" element={<PatientDashboard />} />
          <Route
            path="/ConfirmationMessage"
            element={<ConfirmationMessage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /Manage visit/i }),
    );

    expect(
      await screen.findByRole("heading", { name: "Appointment details" }),
    ).toBeInTheDocument();
    expect(screen.getByText("#42")).toBeInTheDocument();
    expect(
      screen.getByText("Review the details of your scheduled visit."),
    ).toBeInTheDocument();
  });
});
