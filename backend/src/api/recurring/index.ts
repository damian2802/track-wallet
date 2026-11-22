// backend\src\api\recurring\index.ts

import { Application } from "express";
import recurringRoutes from "./routes/recurringRoutes.js";

export default (app: Application) => {
  app.use("/api/recurring", recurringRoutes);
};
