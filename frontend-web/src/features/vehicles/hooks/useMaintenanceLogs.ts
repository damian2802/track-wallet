import { getMaintenanceLogs } from "../api/vehiclesApi";
import { toMaintenanceLogView } from "../utils/vehicleView";
import { useCarLogs } from "./useCarLogs";

// The paginated maintenance of one car (vehicleId null = no single car selected).
export function useMaintenanceLogs(vehicleId: string | null) {
  return useCarLogs(vehicleId, getMaintenanceLogs, toMaintenanceLogView, "Failed to load maintenance");
}
