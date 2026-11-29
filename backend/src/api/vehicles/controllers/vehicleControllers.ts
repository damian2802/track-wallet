// backend\src\api\vehicles\controllers\vehicleControllers.ts
import { Request, Response } from "express";
import * as service from "../services/vehicleServices.js";
import { sendError } from "../../../utils/httpError.js";
import { parse } from "../../../utils/validation.js";
import {
  addVehicleSchema,
  fuelStatsQuerySchema,
  logsQuerySchema,
  updateVehicleSchema,
  vehicleIdSchema,
} from "../schemas/vehicleSchemas.js";

export const getVehicles = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const result = await service.getVehicles(userId);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getVehicles", "Failed to get cars");
  }
};

export const addVehicle = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const dto = parse(addVehicleSchema, req.body);
    const result = await service.addVehicle(userId, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addVehicle", "Failed to add car");
  }
};

export const updateVehicle = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(vehicleIdSchema, req.params.id);
    const dto = { id, ...parse(updateVehicleSchema, req.body) };
    const result = await service.updateVehicle(userId, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateVehicle", "Failed to update car");
  }
};

export const deleteVehicle = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(vehicleIdSchema, req.params.id);
    const result = await service.deleteVehicle(userId, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteVehicle", "Failed to delete car");
  }
};

export const getFuelStats = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(vehicleIdSchema, req.params.id);
    const { month } = parse(fuelStatsQuerySchema, req.query);
    const result = await service.getFuelStats(userId, id, month);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getFuelStats", "Failed to get fuel stats");
  }
};

export const getAllFuelStats = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const { month } = parse(fuelStatsQuerySchema, req.query);
    const result = await service.getAllFuelStats(userId, month);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getAllFuelStats", "Failed to get fuel stats");
  }
};

export const getFuelLogs = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(vehicleIdSchema, req.params.id);
    const dto = parse(logsQuerySchema, req.query);
    const result = await service.getFuelLogs(userId, id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getFuelLogs", "Failed to get fuel fills");
  }
};

export const getMaintenanceLogs = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(vehicleIdSchema, req.params.id);
    const dto = parse(logsQuerySchema, req.query);
    const result = await service.getMaintenanceLogs(userId, id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getMaintenanceLogs", "Failed to get maintenance");
  }
};
