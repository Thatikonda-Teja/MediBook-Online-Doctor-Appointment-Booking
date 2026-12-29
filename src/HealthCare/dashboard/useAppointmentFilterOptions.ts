import { useEffect, useState } from "react";
import { getAppointmentStatuses, getDepartments, getDoctors } from "../../api";
import type {
  AppointmentStatusOption,
  Department,
  Doctor,
} from "../../types";

interface AppointmentFilterOptions {
  doctors: Doctor[];
  departments: Department[];
  statuses: AppointmentStatusOption[];
  loading: boolean;
  error: string;
}

export default function useAppointmentFilterOptions(): AppointmentFilterOptions {
  const [options, setOptions] = useState<AppointmentFilterOptions>({
    doctors: [],
    departments: [],
    statuses: [],
    loading: true,
    error: "",
  });

  useEffect(() => {
    let isCurrent = true;

    Promise.all([getDoctors(), getDepartments(), getAppointmentStatuses()])
      .then(([doctors, departments, statuses]) => {
        if (isCurrent) {
          setOptions({
            doctors,
            departments,
            statuses,
            loading: false,
            error: "",
          });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setOptions({
            doctors: [],
            departments: [],
            statuses: [],
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "Unable to load appointment filter options.",
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  return options;
}
