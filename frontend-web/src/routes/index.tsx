import { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import Spinner from "../shared/components/Spinner";
import AuthLayout from "../shared/layouts/AuthLayout";
import MainLayout from "../shared/layouts/MainLayout";
import LoginLayout from "../features/authentication/layouts/LoginLayout";
import RegisterLayout from "../features/authentication/layouts/RegisterLayout";
import DashboardLayout from "../features/dashboard/layouts/DashboardLayout";
import TransactionsLayout from "../features/transactions/layouts/TransactionsLayout";
import CategoriesLayout from "../features/categories/layouts/CategoriesLayout";
import VehiclesLayout from "../features/vehicles/layouts/VehiclesLayout";
import AccountsLayout from "../features/savingAccounts/layouts/AccountsLayout";
import RecurringLayout from "../features/recurring/layouts/RecurringLayout";

export default function AppRoutes() {
  return (
    <Suspense
      fallback={<Spinner className="d-flex justify-content-center align-items-center vh-100" />}
    >
      <Routes>
        {/* Public */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginLayout />} />
          <Route path="/register" element={<RegisterLayout />} />
        </Route>

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<DashboardLayout />} />
            <Route path="/transactions" element={<TransactionsLayout />} />
            <Route path="/categories" element={<CategoriesLayout />} />
            <Route path="/vehicles" element={<VehiclesLayout />} />
            <Route path="/accounts" element={<AccountsLayout />} />
            <Route path="/recurring" element={<RecurringLayout />} />
          </Route>
        </Route>

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}
