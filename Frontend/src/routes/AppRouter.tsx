import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from '../components/ProtectedRoute';

// Auth Pages
import UserLogin from '../pages/auth/UserLogin';
import AdminLogin from '../pages/auth/AdminLogin';
import OperatorLogin from '../pages/auth/OperatorLogin';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';

// User Pages
import UserHome from '../pages/user/UserHome';
import VehicleManagement from '../pages/user/VehicleManagement';
import ParkingReservation from '../pages/user/ParkingReservation';
import ReservationHistory from '../pages/user/ReservationHistory';
import UserProfile from '../pages/user/UserProfile';
import Support from '../pages/user/Support';
import PaymentScreen from '../pages/user/PaymentScreen';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import AddParkingLot from '../pages/admin/AddParkingLot';
import EditParkingLot from '../pages/admin/EditParkingLot';
import ParkingLotInfo from '../pages/admin/ParkingLotInfo';
import ManageOperators from '../pages/admin/ManageOperators';
import EditOperators from '../pages/admin/EditOperators';
import AdminProfile from '../pages/admin/AdminProfile';

// Operator Pages
import OperatorDashboard from '../pages/operator/OperatorDashboard';
import OperatorProfile from '../pages/operator/OperatorProfile';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth routes (split-screen layout) */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<UserLogin />} />
          <Route path="/login/admin" element={<AdminLogin />} />
          <Route path="/login/operator" element={<OperatorLogin />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        {/* User dashboard routes */}
        <Route element={<ProtectedRoute allowedRoles={['user']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/user/home" element={<UserHome />} />
            <Route path="/user/vehicles" element={<VehicleManagement />} />
            <Route path="/user/reserve" element={<ParkingReservation />} />
            <Route path="/user/history" element={<ReservationHistory />} />
            <Route path="/user/profile" element={<UserProfile />} />
            <Route path="/user/support" element={<Support />} />
            <Route path="/user/payment/:id" element={<PaymentScreen />} />
          </Route>
        </Route>

        {/* Admin dashboard routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/home" element={<AdminDashboard />} />
            <Route path="/admin/parking-lots/add" element={<AddParkingLot />} />
            <Route path="/admin/parking-lots/edit/:id" element={<EditParkingLot />} />
            <Route path="/admin/parking-lots/:id" element={<ParkingLotInfo />} />
            <Route path="/admin/operators" element={<ManageOperators />} />
            <Route path="/admin/operators/edit" element={<EditOperators />} />
            <Route path="/admin/profile" element={<AdminProfile />} />
          </Route>
        </Route>

        {/* Operator dashboard routes */}
        <Route element={<ProtectedRoute allowedRoles={['operator']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/operator/home" element={<OperatorDashboard />} />
            <Route path="/operator/profile" element={<OperatorProfile />} />
          </Route>
        </Route>

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
export default AppRouter;
