import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Footer } from './Footer';
import { useAuth } from '../../contexts/AuthContext';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import styles from './Layout.module.css';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('briefready_sidebar_collapsed') === 'true',
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('briefready_theme') || 'dark');
  const { user } = useAuth();
  const location = useLocation();
  const pageContainerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('briefready_theme', theme);
  }, [theme]);

  useScrollReveal(pageContainerRef, location.pathname);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('briefready_sidebar_collapsed', String(next));
      return next;
    });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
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
        <Header
          user={user}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onMobileMenuOpen={() => setMobileOpen((prev) => !prev)}
        />
        <main className={styles.main}>
          <div className={styles.pageContainer} ref={pageContainerRef}>
            <Outlet />
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
