import { useEffect, useState } from "react";
import type { FuelStats } from "@project/shared-types/vehicles";
import { getAllFuelStats, getVehicles } from "../api/dashboardApi";
import { toStatItems } from "../../vehicles/utils/vehicleView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The Vehicles section: fuel stats of all cars together, for the dashboard's
// selected month ("YYYY-MM", null = all time).
export function useDashboardFuel(selectedMonth: string | null) {
  const [hasVehicles, setHasVehicles] = useState(false);
  const [stats, setStats] = useState<FuelStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchVehicles = async () => {
      try {
        const vehicles = await getVehicles();
        if (!ignore) setHasVehicles(vehicles.length > 0);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load cars"));
      }
    };

    fetchVehicles();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    // Ignore an older month's stats arriving after a newer month was picked.
    let ignore = false;

    const fetchStats = async () => {
      try {
        setIsLoading(true);
        setError("");
        const result = await getAllFuelStats(selectedMonth ?? undefined);
        if (!ignore) setStats(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load fuel stats"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchStats();
    return () => {
      ignore = true;
    };
  }, [selectedMonth]);

  return {
    items: stats ? toStatItems(stats, true, false) : [],
    hasVehicles,
    isLoading,
    error,
  };
}
