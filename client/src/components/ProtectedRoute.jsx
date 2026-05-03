import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    // A simple loading indicator; you can replace this with a nice spinner component later
    return (
      <div className="container" style={{ padding: 'var(--spacing-8)', textAlign: 'center' }}>
        Loading session...
      </div>
    );
  }

  // If there's no active user session, redirect to the login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If authenticated, render the protected component
  return children;
};
