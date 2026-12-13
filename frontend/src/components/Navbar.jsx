import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, Home, Activity, Search } from 'lucide-react';
import { BrandMark } from './BrandMark';
import styles from './Navbar.module.css';

export function Navbar() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <nav className={styles.navbar}>
      <div className={styles.container}>
        <Link to="/dashboard" className={styles.brand}>
          <BrandMark size={26} variant="plain" className={styles.brandIcon} />
          <span>BriefReady</span>
        </Link>

        <div className={styles.navActions}>
          <Link to="/dashboard" className={styles.navItem}>
            <Home size={18} /> Dashboard
          </Link>
          <Link to="/analyze" className={styles.navItem}>
            <Activity size={18} /> New Analysis
          </Link>
        </div>

        <div className={styles.userMenu}>
          {user ? (
            <div className={styles.userInfo}>
              <span className={styles.userEmail}>{user.email}</span>
              <button
                className={styles.logoutBtn}
                onClick={handleLogout}
                aria-label="Log out"
              >
                <LogOut size={18} /> Sign out
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className={styles.navItem}>Log in</Link>
              <Link to="/register" className={styles.navItem}>Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}