import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Home from './pages/Home.jsx';
import ToolDetail from './pages/ToolDetail.jsx';
import Reservation from './pages/Reservation.jsx';
import Profile from './pages/Profile.jsx';
import MyReservations from './pages/MyReservations.jsx';

export default function App() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/tools/:id" element={<ProtectedRoute><ToolDetail /></ProtectedRoute>} />
        <Route path="/reservations/:id" element={<ProtectedRoute><Reservation /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/my-reservations" element={<ProtectedRoute><MyReservations /></ProtectedRoute>} />
      </Routes>
    </div>
  );
}
