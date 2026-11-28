import React, { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const denied = !loading && !isAuthenticated;
  useEffect(() => { if (denied) window.location.replace('/login'); }, [denied]);
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading your workspace…</div>;
  return isAuthenticated ? children : <div className="min-h-screen flex items-center justify-center text-slate-500">Redirecting to sign in…</div>;
}
