// backend\src\api\transactions\index.ts

import { Application } from "express";
import transactionRoutes from "./routes/transactionRoutes.js";

export default (app: Application) => {
  app.use("/api/transactions", transactionRoutes);
};