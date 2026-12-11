import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '../../contexts/AuthContext';
import styles from './Layout.module.css';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('briefready_sidebar_collapsed') === 'true',
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const savedTheme = localStorage.getItem('briefready_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, []);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('briefready_sidebar_collapsed', String(next));
      return next;
    });
  };

  return (
    <div className={styles.app}>
      <Sidebar
        user={user}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={handleToggleCollapse}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className={styles.mainWrapper}>
        <Header user={user} onMobileMenuOpen={() => setMobileOpen((prev) => !prev)} />
        <main className={styles.main}>
          <div className={styles.pageContainer}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
