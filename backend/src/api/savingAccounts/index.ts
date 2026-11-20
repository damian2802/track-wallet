// backend\src\api\savingAccounts\index.ts

import { Application } from "express";
import savingAccountRoutes from "./routes/savingAccountRoutes.js";

export default (app: Application) => {
  app.use("/api/saving-accounts", savingAccountRoutes);
};
