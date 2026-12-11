import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  FolderKanban,
  Sparkles,
  FileText,
  MessageSquareMore,
  BarChart3,
  Plug,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  {
    section: 'WORKSPACE',
    items: [
      { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
      { label: 'All Projects', href: '/projects', icon: FolderKanban },
      { label: 'New Analysis', href: '/analyze', icon: Sparkles },
      { label: 'Project Briefs', href: '/briefs', icon: FileText },
    ],
  },
  {
    section: 'PROJECT MANAGEMENT',
    items: [
      { label: 'Client Questions', href: '/questions', icon: MessageSquareMore },
      { label: 'Insights & Reports', href: '/insights', icon: BarChart3 },
    ],
  },
  {
    section: 'INTEGRATIONS',
    items: [{ label: 'Integrations', href: '/integrations', icon: Plug }],
  },
  {
    section: 'PREFERENCES',
    items: [
      { label: 'Settings', href: '/settings', icon: Settings },
      { label: 'Help & Support', href: '/help', icon: HelpCircle },
    ],
  },
];

export function Sidebar({ user, collapsed, mobileOpen, onToggleCollapse, onCloseMobile }) {
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {mobileOpen && (
        <div className={styles.mobileBackdrop} onClick={onCloseMobile} aria-hidden="true" />
      )}
      <aside
        className={[
          styles.sidebarWrapper,
          collapsed && styles.collapsed,
          mobileOpen && styles.mobileOpen,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className={styles.sidebar}>
          <div className={styles.brand}>
            <Link to="/dashboard" className={styles.brandLink} onClick={onCloseMobile}>
              <span className={styles.brandMark}>BR</span>
              {!collapsed && <span className={styles.brandText}>BriefReady</span>}
            </Link>

            <button
              type="button"
              className={styles.toggleBtn}
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>

            <button
              type="button"
              className={styles.mobileCloseBtn}
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <nav className={styles.nav} aria-label="Main navigation">
            {NAV_ITEMS.map((group) => (
              <div key={group.section} className={styles.sectionGroup}>
                {!collapsed && <h6 className={styles.sectionLabel}>{group.section}</h6>}
                <div className={styles.sectionItems}>
                  {group.items.map((item) => {
                    const isActive =
                      location.pathname === item.href ||
                      (item.href === '/projects' &&
                        (location.pathname.startsWith('/projects/') ||
                          location.pathname.startsWith('/result/')));
                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={[styles.navItem, isActive && styles.active]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={onCloseMobile}
                        title={collapsed ? item.label : undefined}
                      >
                        <item.icon size={17} className={styles.navIcon} />
                        {!collapsed && <span className={styles.navLabel}>{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className={styles.userSection}>
            <div className={styles.userInfo}>
              <div className={styles.userAvatar}>{initials || 'U'}</div>
              {!collapsed && (
                <div className={styles.userDetails}>
                  <span className={styles.userName}>{displayName}</span>
                  <span className={styles.userEmail}>{user?.email}</span>
                </div>
              )}
            </div>
            <button
              type="button"
              className={styles.logoutBtn}
              onClick={handleLogout}
              aria-label="Sign out"
              title={collapsed ? 'Sign out' : undefined}
            >
              <LogOut size={15} />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
