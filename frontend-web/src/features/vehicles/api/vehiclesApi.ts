import type { TransactionCursor } from "@project/shared-types/transactions";
import type {
  AddVehicleDto,
  DeleteVehicleResponse,
  FuelStats,
  GetFuelLogsResponse,
  GetMaintenanceLogsResponse,
  UpdateVehicleDto,
  Vehicle,
} from "@project/shared-types/vehicles";
import api from "../../../lib/api";

const vehiclesUrl = "/api/vehicles";

export const getVehicles = async (): Promise<Vehicle[]> => {
  const res = await api.get(vehiclesUrl);
  return res.data;
};

export const addVehicle = async (dto: AddVehicleDto): Promise<Vehicle> => {
  const res = await api.post(vehiclesUrl, dto);
  return res.data;
};

export const updateVehicle = async (dto: UpdateVehicleDto): Promise<Vehicle> => {
  const res = await api.put(`${vehiclesUrl}/${dto.id}`, dto);
  return res.data;
};

export const deleteVehicle = async (id: string): Promise<DeleteVehicleResponse> => {
  const res = await api.delete(`${vehiclesUrl}/${id}`);
  return res.data;
};

// month is "YYYY-MM"; leave it out for all time.
export const getFuelStats = async (id: string, month?: string): Promise<FuelStats> => {
  const res = await api.get(`${vehiclesUrl}/${id}/fuel-stats`, { params: month ? { month } : undefined });
  return res.data;
};

// All the user's cars together.
export const getAllFuelStats = async (month?: string): Promise<FuelStats> => {
  const res = await api.get(`${vehiclesUrl}/fuel-stats`, { params: month ? { month } : undefined });
  return res.data;
};

export const getFuelLogs = async (id: string, cursor: TransactionCursor | null): Promise<GetFuelLogsResponse> => {
  const res = await api.get(`${vehiclesUrl}/${id}/fuel-logs`, { params: cursor ?? {} });
  return res.data;
};

export const getMaintenanceLogs = async (
  id: string,
  cursor: TransactionCursor | null
): Promise<GetMaintenanceLogsResponse> => {
  const res = await api.get(`${vehiclesUrl}/${id}/maintenance-logs`, { params: cursor ?? {} });
  return res.data;
};
