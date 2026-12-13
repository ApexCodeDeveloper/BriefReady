import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { BrandMark } from '../BrandMark';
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

const SIDEBAR_WIDTH_KEY = 'briefready_sidebar_width';
const DEFAULT_SIDEBAR_WIDTH = 260;
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 420;

const clampWidth = (width) =>
  Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));

export function Sidebar({ user, collapsed, mobileOpen, onToggleCollapse, onCloseMobile }) {
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const stored = Number.parseInt(localStorage.getItem(SIDEBAR_WIDTH_KEY) ?? '', 10);
    return Number.isFinite(stored) ? clampWidth(stored) : DEFAULT_SIDEBAR_WIDTH;
  });
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia('(max-width: 768px)').matches,
  );
  const widthRef = useRef(sidebarWidth);
  const dragCleanupRef = useRef(null);
  const isCollapsed = collapsed && !isMobile;

  useEffect(() => {
    widthRef.current = sidebarWidth;
  }, [sidebarWidth]);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 768px)');
    const handleChange = (event) => setIsMobile(event.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => () => dragCleanupRef.current?.(), []);

  const commitWidth = (nextWidth) => {
    const clamped = clampWidth(nextWidth);
    widthRef.current = clamped;
    setSidebarWidth(clamped);
    localStorage.setItem(SIDEBAR_WIDTH_KEY, String(clamped));
  };

  const handleResizeStart = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus();

    const startX = event.clientX;
    const startWidth = widthRef.current;
    document.body.classList.add('is-resizing-sidebar');

    const handleMove = (moveEvent) => {
      commitWidth(startWidth + (moveEvent.clientX - startX));
    };

    const finish = () => {
      document.body.classList.remove('is-resizing-sidebar');
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', finish);
      dragCleanupRef.current = null;
    };

    dragCleanupRef.current = finish;
    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
    window.addEventListener('blur', finish);
  };

  const handleResizeKeyDown = (event) => {
    const step = event.shiftKey ? 24 : 8;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      commitWidth(widthRef.current - step);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      commitWidth(widthRef.current + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      commitWidth(DEFAULT_SIDEBAR_WIDTH);
    }
  };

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
          isCollapsed && styles.collapsed,
          mobileOpen && styles.mobileOpen,
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ '--sidebar-expanded-width': `${sidebarWidth}px` }}
      >
        <div className={styles.sidebar}>
          <div className={styles.brand}>
            <Link
              to="/dashboard"
              className={styles.brandLink}
              onClick={onCloseMobile}
              aria-label="BriefReady"
            >
              <BrandMark size={32} className={styles.brandMark} />
              {!isCollapsed && <span className={styles.brandText}>BriefReady</span>}
            </Link>

            <button
              type="button"
              className={styles.toggleBtn}
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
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
                {!isCollapsed && <h6 className={styles.sectionLabel}>{group.section}</h6>}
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
                        title={isCollapsed ? item.label : undefined}
                      >
                        <item.icon size={17} className={styles.navIcon} />
                        {!isCollapsed && <span className={styles.navLabel}>{item.label}</span>}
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
              {!isCollapsed && (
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
              title={isCollapsed ? 'Sign out' : undefined}
            >
              <LogOut size={15} />
              {!isCollapsed && <span>Sign out</span>}
            </button>
          </div>
        </div>
        <div
          className={styles.resizeGripper}
          onPointerDown={handleResizeStart}
          onDoubleClick={() => commitWidth(DEFAULT_SIDEBAR_WIDTH)}
          onKeyDown={handleResizeKeyDown}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={MAX_SIDEBAR_WIDTH}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          title="Drag to resize, double-click to reset"
        />
      </aside>
    </>
  );
}
