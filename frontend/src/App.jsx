import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import OfflineBanner from "./components/OfflineBanner";
import InstallButton from "./components/InstallButton";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Stations from "./pages/Stations";
import Bikes from "./pages/Bikes";
import Unlock from "./pages/Unlock";
import Ride from "./pages/Ride";
import History from "./pages/History";
import Profile from "./pages/Profile";
import Report from "./pages/Report";
import Wallet from "./pages/Wallet";
import Notifications from "./pages/Notifications";
import Plans from "./pages/Plans";
import Leaderboard from "./pages/Leaderboard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AdminAlerts from "./pages/admin/AdminAlerts";
import AdminRatings from "./pages/admin/AdminRatings";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminRides from "./pages/admin/AdminRides";
import AdminStations from "./pages/admin/AdminStations";
import AdminBikes from "./pages/admin/AdminBikes";
import AdminReports from "./pages/admin/AdminReports";
import AdminStats from "./pages/admin/AdminStats";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <OfflineBanner />
        <InstallButton />
        <Navbar />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/stations" element={<Stations />} />
            <Route path="/bikes" element={<Bikes />} />
            <Route path="/unlock/:bikeId" element={<Unlock />} />
            <Route path="/ride" element={<Ride />} />
            <Route path="/history" element={<History />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/report" element={<Report />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/plans" element={<Plans />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
          </Route>

          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin/stations" element={<AdminStations />} />
            <Route path="/admin/bikes" element={<AdminBikes />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/stats" element={<AdminStats />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/rides" element={<AdminRides />} />
            <Route path="/admin/alerts" element={<AdminAlerts />} />
            <Route path="/admin/ratings" element={<AdminRatings />} />
          </Route>

          <Route path="*" element={<Navigate to="/stations" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}