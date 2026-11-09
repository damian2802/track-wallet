// backend\src\api\categories\index.ts

import { Application } from "express";
import categoryRoutes from "./routes/categoryRoutes.js";

export default (app: Application) => {
  app.use("/api/categories", categoryRoutes);
};
