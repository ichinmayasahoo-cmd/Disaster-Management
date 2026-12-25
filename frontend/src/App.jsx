import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/public/LoginPage";
import RegisterPage from "./pages/public/RegisterPage";

import CitizenDashboard from "./pages/citizen/CitizenDashboard";
import NewRequestPage from "./pages/citizen/NewRequestPage";
import MyRequestsPage from "./pages/citizen/MyRequestsPage";

import VolunteerDashboard from "./pages/volunteer/VolunteerDashboard";
import NearbyRequestsPage from "./pages/volunteer/NearbyRequestsPage";
import MyDeliveriesPage from "./pages/volunteer/MyDeliveriesPage";

import NgoDashboard from "./pages/ngo/NgoDashboard";
import InventoryPage from "./pages/ngo/InventoryPage";
import DonationsPage from "./pages/ngo/DonationsPage";
import DistributionsPage from "./pages/ngo/DistributionsPage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import RequestTriagePage from "./pages/admin/RequestTriagePage";
import DisasterZonesPage from "./pages/admin/DisasterZonesPage";
import UserManagementPage from "./pages/admin/UserManagementPage";
import AnalyticsPage from "./pages/admin/AnalyticsPage";

import DisasterMapPage from "./pages/shared/DisasterMapPage";
import ProfilePage from "./pages/shared/ProfilePage";

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Citizen */}
            <Route
              path="/citizen"
              element={
                <ProtectedRoute allowedRoles={["citizen"]}>
                  <CitizenDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/new-request"
              element={
                <ProtectedRoute allowedRoles={["citizen"]}>
                  <NewRequestPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/requests"
              element={
                <ProtectedRoute allowedRoles={["citizen"]}>
                  <MyRequestsPage />
                </ProtectedRoute>
              }
            />

            {/* Volunteer */}
            <Route
              path="/volunteer"
              element={
                <ProtectedRoute allowedRoles={["volunteer"]}>
                  <VolunteerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/volunteer/nearby"
              element={
                <ProtectedRoute allowedRoles={["volunteer"]}>
                  <NearbyRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/volunteer/deliveries"
              element={
                <ProtectedRoute allowedRoles={["volunteer"]}>
                  <MyDeliveriesPage />
                </ProtectedRoute>
              }
            />

            {/* NGO */}
            <Route
              path="/ngo"
              element={
                <ProtectedRoute allowedRoles={["ngo"]}>
                  <NgoDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ngo/inventory"
              element={
                <ProtectedRoute allowedRoles={["ngo"]}>
                  <InventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ngo/donations"
              element={
                <ProtectedRoute allowedRoles={["ngo"]}>
                  <DonationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ngo/distributions"
              element={
                <ProtectedRoute allowedRoles={["ngo"]}>
                  <DistributionsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/requests"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <RequestTriagePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/zones"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <DisasterZonesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Authenticated */}
            <Route
              path="/map"
              element={
                <ProtectedRoute allowedRoles={["citizen", "volunteer", "ngo", "admin"]}>
                  <DisasterMapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={["citizen", "volunteer", "ngo", "admin"]}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
