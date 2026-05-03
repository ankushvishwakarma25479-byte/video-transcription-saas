import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import styles from './Navbar.module.css';

export const Navbar = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  };

  // We typically only want to show this authenticated navbar if there's a user
  if (!user) return null;

  return (
    <nav className={styles.navbar}>
      <div className={styles.left}>
        <Link to="/dashboard" className={styles.logo}>
          TranscribeApp
        </Link>
      </div>
      
      <div className={styles.center}>
        <div className={styles.navLinks}>
          <Link to="/dashboard" className={styles.navLink}>Dashboard</Link>
          <Link to="/upload" className={styles.navLink}>Upload</Link>
          <Link to="/search" className={styles.navLink}>Search</Link>
        </div>
      </div>
      
      <div className={styles.right}>
        <div className={styles.userSection}>
          <span className={styles.userEmail}>{user.email}</span>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};
