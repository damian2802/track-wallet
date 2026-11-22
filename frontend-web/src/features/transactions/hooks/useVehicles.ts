import { useEffect, useState } from "react";
import type { Vehicle } from "@project/shared-types/vehicles";
import { getVehicles } from "../api/transactionsApi";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The user's cars for the fuel fields. Loaded when the screen opens, and again
// after a fuel fill is saved (it changes the car's last fill).
export function useVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchVehicles = async () => {
      try {
        const result = await getVehicles();
        if (!ignore) setVehicles(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load cars"));
      }
    };

    fetchVehicles();
    return () => {
      ignore = true;
    };
  }, []);

  const loadVehicles = async () => {
    setError("");
    try {
      setVehicles(await getVehicles());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load cars"));
    }
  };

  return { vehicles, error, loadVehicles };
}
