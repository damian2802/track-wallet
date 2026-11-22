import { useEffect, useState } from "react";
import type { FuelStats, Vehicle } from "@project/shared-types/vehicles";
import { getAllFuelStats, getFuelStats } from "../api/vehiclesApi";
import { ALL_CARS, toStatItems, type VehicleSelection } from "../utils/vehicleView";
import { currentMonth, formatMonth, shiftMonth } from "../../../shared/utils/month";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Stat cards for the selected car (or all cars), with the dashboard's month filter.
export function useFuelStats(selected: VehicleSelection, selectedVehicle: Vehicle | null) {
  const [stats, setStats] = useState<FuelStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  // "YYYY-MM", or null for all time.
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  // Reload when the car changes, and when one is edited (tank size changes the full-tank cost).
  const vehicleVersion = selectedVehicle
    ? `${selectedVehicle.tank_capacity_l}:${selectedVehicle.fuel_log_count}`
    : "";

  useEffect(() => {
    if (selected === null) return;

    // Ignore a response for a car or month that's no longer selected.
    let ignore = false;

    const fetchStats = async () => {
      try {
        setIsLoading(true);
        setError("");
        const month = selectedMonth ?? undefined;
        const result = selected === ALL_CARS ? await getAllFuelStats(month) : await getFuelStats(selected, month);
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
  }, [selected, selectedMonth, vehicleVersion]);

  const isAllTime = selectedMonth === null;

  const handlePreviousMonth = () => {
    if (selectedMonth) setSelectedMonth(shiftMonth(selectedMonth, -1));
  };

  const handleNextMonth = () => {
    if (selectedMonth) setSelectedMonth(shiftMonth(selectedMonth, 1));
  };

  // Switches between "All time" and the current month.
  const handleToggleAllTime = () => setSelectedMonth(isAllTime ? currentMonth() : null);

  // Nothing selected (no cars left): don't show the last car's numbers.
  const shown = selected === null ? null : stats;

  return {
    items: shown ? toStatItems(shown, selected === ALL_CARS, selectedVehicle?.tank_capacity_l != null) : [],
    hasData: shown !== null,
    isLoading,
    error,
    monthLabel: selectedMonth ? formatMonth(selectedMonth) : "All time",
    toggleLabel: isAllTime ? "This month" : "All time",
    canGoToPreviousMonth: !isAllTime,
    canGoToNextMonth: selectedMonth !== null && selectedMonth < currentMonth(),
    handlePreviousMonth,
    handleNextMonth,
    handleToggleAllTime,
  };
}
