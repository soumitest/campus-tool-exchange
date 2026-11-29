// Redirects to /login if there is no authenticated user yet.
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-10 text-center text-sm text-gray-400">Lädt…</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
