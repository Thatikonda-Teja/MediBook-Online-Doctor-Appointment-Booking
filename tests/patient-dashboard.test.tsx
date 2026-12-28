import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAdminAppointments,
  getMyAppointments,
  getPatients,
} from "../src/api";
import PatientDashboard from "../src/HealthCare/dashboards/PatientDashboard";
import { appointment } from "./fixtures";

vi.mock("../src/api", () => ({
  downloadAppointmentDocument: vi.fn(),
  getAdminAppointments: vi.fn(),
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
    vi.mocked(getMyAppointments).mockResolvedValue([appointment]);
  });

  it("loads and displays the signed-in patient's appointments", async () => {
    render(
      <MemoryRouter>
        <PatientDashboard />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "Good morning, Test Patient",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Annual check-up")).toBeInTheDocument();
    expect(screen.getAllByText("Dr. Asha Rao")).toHaveLength(2);
    await waitFor(() => expect(getMyAppointments).toHaveBeenCalledTimes(1));
    expect(getPatients).not.toHaveBeenCalled();
    expect(getAdminAppointments).not.toHaveBeenCalled();
  });
});
