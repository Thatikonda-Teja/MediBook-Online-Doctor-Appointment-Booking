import { useEffect, useState } from "react";
import { getAdminDoctors, updateDoctorConsultationFee } from "../../api";
import type { Doctor } from "../../types";
import DashboardShell from "../dashboard/DashboardShell";
import { DashboardAlert } from "../dashboard/DashboardComponents";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

function feeToInputValue(feePaise: number | null): string {
  return feePaise === null ? "" : (feePaise / 100).toFixed(2);
}

function parseFeeInput(value: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const paise =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(paise) && paise >= 100 && paise <= 2147483647
    ? paise
    : null;
}

function formatFee(feePaise: number | null): string {
  if (feePaise === null) return "Not configured";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(feePaise / 100);
}

export default function DoctorConsultationFeesDashboard() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [feeDrafts, setFeeDrafts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingDoctorId, setSavingDoctorId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let isCurrent = true;
    getAdminDoctors()
      .then((rows) => {
        if (!isCurrent) return;
        setDoctors(rows);
        setFeeDrafts(
          Object.fromEntries(
            rows.map((doctor) => [
              doctor.id,
              feeToInputValue(doctor.consultationFeePaise),
            ]),
          ),
        );
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  async function saveDoctorFee(doctor: Doctor) {
    const consultationFeePaise = parseFeeInput(feeDrafts[doctor.id] ?? "");
    if (consultationFeePaise === null) {
      setError("Enter a fee of at least ₹1 with up to two decimal places.");
      setNotice("");
      return;
    }

    setSavingDoctorId(doctor.id);
    setError("");
    setNotice("");
    try {
      const updatedDoctor = await updateDoctorConsultationFee(
        doctor.id,
        consultationFeePaise,
      );
      setDoctors((current) =>
        current.map((row) => (row.id === doctor.id ? updatedDoctor : row)),
      );
      setFeeDrafts((current) => ({
        ...current,
        [doctor.id]: feeToInputValue(updatedDoctor.consultationFeePaise),
      }));
      setNotice(`Fee updated for ${doctor.name}.`);
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      setSavingDoctorId(null);
    }
  }

  return (
    <DashboardShell
      title="Doctor consultation fees"
      subtitle="Set or update the fee patients pay when booking a consultation"
      active="Doctor consultation fees"
    >
      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Billing</span>
            <h2>Manage consultation fees</h2>
          </div>
        </div>
        <DashboardAlert message={error} />
        {loading ? (
          <div className="table-loading" role="status">
            Loading doctor fees...
          </div>
        ) : (
          <div className="doctor-fee-list">
            {doctors.map((doctor) => (
              <div className="doctor-fee-row" key={doctor.id}>
                <div className="doctor-fee-copy">
                  <strong>{doctor.name}</strong>
                  <span>
                    {doctor.specialization} ·{" "}
                    {doctor.department.departmentName}
                  </span>
                  <small>
                    Current fee: {formatFee(doctor.consultationFeePaise)}
                  </small>
                </div>
                <label
                  className="doctor-fee-input"
                  htmlFor={`doctor-fee-${doctor.id}`}
                >
                  <span>Fee (₹)</span>
                  <input
                    id={`doctor-fee-${doctor.id}`}
                    type="number"
                    min="1"
                    step="0.01"
                    value={feeDrafts[doctor.id] ?? ""}
                    onChange={(event) =>
                      setFeeDrafts((current) => ({
                        ...current,
                        [doctor.id]: event.target.value,
                      }))
                    }
                  />
                </label>
                <button
                  type="button"
                  className="filter-apply"
                  disabled={savingDoctorId === doctor.id}
                  onClick={() => void saveDoctorFee(doctor)}
                >
                  {savingDoctorId === doctor.id ? "Saving..." : "Save fee"}
                </button>
              </div>
            ))}
            {!doctors.length && (
              <p className="doctor-fee-empty">
                {error
                  ? "Doctor fees could not be loaded."
                  : "No doctors are available to configure."}
              </p>
            )}
          </div>
        )}
        {notice && (
          <p className="doctor-fee-notice" role="status">
            {notice}
          </p>
        )}
      </section>
    </DashboardShell>
  );
}
