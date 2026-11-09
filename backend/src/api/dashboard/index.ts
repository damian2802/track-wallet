// backend\src\api\dashboard\index.ts

import { Application } from "express";
import dashboardRoutes from "./routes/dashboardRoutes.js";

export default (app: Application) => {
  app.use("/api/dashboard", dashboardRoutes);
};
