import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { fetchUserProjectsWithAnalyses } from '../../services/projects';
import { Menu, Search, User, HelpCircle, Settings, LogOut, Plus, Bell, Sun, Moon } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import styles from './Header.module.css';

export function Header({ onMobileMenuOpen, user, theme = 'dark', onToggleTheme }) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentItems, setRecentItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    fetchUserProjectsWithAnalyses(user.id)
      .then((data) => setRecentItems(data.slice(0, 4)))
      .catch(() => setRecentItems([]));
  }, [user]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await signOut();
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/projects?q=${encodeURIComponent(q)}` : '/projects');
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.menuBtn}
            onClick={onMobileMenuOpen}
            aria-label="Toggle navigation"
          >
            <Menu size={19} />
          </button>
          <span className={styles.mobileBrand}>
            <BrandMark size={24} className={styles.brandMark} />
            BriefReady
          </span>
        </div>

        <form className={styles.center} onSubmit={handleSearchSubmit}>
          <div className={styles.searchWrapper}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search projects and press Enter..."
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </form>

        <div className={styles.right}>
          <button
            type="button"
            className={styles.newAnalysisBtn}
            onClick={() => navigate('/analyze')}
          >
            <Plus size={15} />
            <span>New Analysis</span>
          </button>

          <div className={styles.dropdownWrap}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setUserMenuOpen(false);
              }}
              aria-label="Notifications"
              title="Recent workspace events"
            >
              <Bell size={18} />
            </button>

            {notifOpen && (
              <div className={styles.notifMenu}>
                <div className={styles.menuHeader}>Recent Workspace Events</div>
                {recentItems.length === 0 ? (
                  <div className={styles.notifEmpty}>No recent project events yet.</div>
                ) : (
                  recentItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={styles.notifItem}
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(
                          item.latestAnalysis ? `/result/${item.latestAnalysis.id}` : '/projects',
                        );
                      }}
                    >
                      <span className={styles.notifTitle}>{item.title}</span>
                      <span className={styles.notifMeta}>
                        {item.latestAnalysis ? 'Analysis completed' : 'Awaiting analysis'} •{' '}
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => navigate('/help')}
            aria-label="Help and support"
            title="Help & Support"
          >
            <HelpCircle size={18} />
          </button>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <div className={styles.dropdownWrap}>
            <button
              type="button"
              className={styles.userMenuTrigger}
              onClick={() => {
                setUserMenuOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="User menu"
            >
              <div className={styles.userAvatar}>
                <User size={14} />
              </div>
              <span className={styles.userEmail}>{user?.email}</span>
            </button>

            {userMenuOpen && (
              <div className={styles.userMenu}>
                <button
                  type="button"
                  className={styles.menuItem}
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate('/settings');
                  }}
                >
                  <Settings size={14} />
                  <span>Settings</span>
                </button>
                <button type="button" className={styles.menuItem} onClick={handleLogout}>
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
