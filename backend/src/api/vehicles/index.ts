// backend\src\api\vehicles\index.ts

import { Application } from "express";
import vehicleRoutes from "./routes/vehicleRoutes.js";

export default (app: Application) => {
  app.use("/api/vehicles", vehicleRoutes);
};
