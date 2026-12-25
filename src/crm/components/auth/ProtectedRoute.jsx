import React, { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import PageLoader from '../ui/PageLoader';

export default function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const denied = !loading && !isAuthenticated;
  useEffect(() => { if (denied) window.location.replace('/login'); }, [denied]);
  if (loading) return <div className="bg-[#f4f8fb]"><PageLoader label="Loading your workspace…" minHeight="min-h-screen" /></div>;
  return isAuthenticated ? children : <div className="min-h-screen flex items-center justify-center text-slate-500">Redirecting to sign in…</div>;
}
