import { useEffect, useState } from "react";
import type { Vehicle } from "@project/shared-types/vehicles";
import { getVehicles } from "../api/vehiclesApi";
import { ALL_CARS, sortVehicles, toVehicleItem, type VehicleSelection } from "../utils/vehicleView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Picks what to show when nothing valid is selected: all cars when there's
// more than one, otherwise the only car.
const defaultSelection = (vehicles: Vehicle[]): VehicleSelection =>
  vehicles.length > 1 ? ALL_CARS : (vehicles[0]?.id ?? null);

// The user's cars and which one (or "all") the stats show.
export function useVehicleList() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selected, setSelected] = useState<VehicleSelection>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchVehicles = async () => {
      try {
        const result = await getVehicles();
        if (ignore) return;
        setVehicles(result);
        setSelected(defaultSelection(result));
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load cars"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchVehicles();
    return () => {
      ignore = true;
    };
  }, []);

  // A car was added or edited: put it in sorted position, and show a new car.
  const placeVehicle = (saved: Vehicle) => {
    const isNew = !vehicles.some((v) => v.id === saved.id);
    setVehicles((prev) => sortVehicles([...prev.filter((v) => v.id !== saved.id), saved]));
    if (isNew) setSelected(saved.id);
  };

  const removeVehicle = (vehicleId: string) => {
    const rest = vehicles.filter((v) => v.id !== vehicleId);
    setVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
    if (selected === vehicleId || (selected === ALL_CARS && rest.length < 2)) setSelected(defaultSelection(rest));
  };

  const selectedVehicle = vehicles.find((v) => v.id === selected) ?? null;

  return {
    vehicles,
    items: vehicles.map((v) => toVehicleItem(v, selected)),
    showAllCars: vehicles.length > 1,
    isAllCarsSelected: selected === ALL_CARS,
    selected,
    setSelected,
    selectedVehicle,
    // The single car whose fills are listed (null for "All cars").
    selectedVehicleId: selectedVehicle?.id ?? null,
    title: selected === ALL_CARS ? "All cars" : (selectedVehicle?.name ?? ""),
    isEmpty: !isLoading && vehicles.length === 0,
    isLoading,
    error,
    placeVehicle,
    removeVehicle,
  };
}
