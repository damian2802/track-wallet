import { getFuelLogs } from "../api/vehiclesApi";
import { toFuelLogView } from "../utils/vehicleView";
import { useCarLogs } from "./useCarLogs";

// The paginated fills of one car (vehicleId null = no single car selected).
export function useFuelLogs(vehicleId: string | null) {
  return useCarLogs(vehicleId, getFuelLogs, toFuelLogView, "Failed to load fuel fills");
}
