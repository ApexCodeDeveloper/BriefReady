import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LogOut, Moon, Sun, Monitor, User } from 'lucide-react';
import styles from './WorkspacePages.module.css';

export function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(
    () => localStorage.getItem('briefready_theme') || 'system',
  );

  const handleThemeChange = (nextTheme) => {
    setTheme(nextTheme);
    if (nextTheme === 'system') {
      localStorage.removeItem('briefready_theme');
      document.documentElement.removeAttribute('data-theme');
    } else {
      localStorage.setItem('briefready_theme', nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Settings</h1>
          <p>Manage your account details and workspace preferences.</p>
        </div>
      </div>

      <div className={styles.gridCards}>
        <Card className={styles.cardPad}>
          <div className={styles.stack}>
            <div className={styles.rowGap}>
              <User size={18} style={{ color: 'var(--color-accent)' }} />
              <h2 style={{ fontSize: '1.05rem' }}>Account Information</h2>
            </div>

            <div className={styles.stackSm}>
              <div>
                <span className={styles.fieldLabel}>Email</span>
                <p className={styles.secondaryText}>{user?.email || 'Not available'}</p>
              </div>
              <div>
                <span className={styles.fieldLabel}>Full name</span>
                <p className={styles.secondaryText}>
                  {user?.user_metadata?.full_name || 'Not set'}
                </p>
              </div>
              <div>
                <span className={styles.fieldLabel}>User ID</span>
                <p className={styles.muted} style={{ wordBreak: 'break-all' }}>
                  {user?.id}
                </p>
              </div>
            </div>

            <div>
              <Button variant="danger" size="sm" onClick={handleSignOut}>
                <LogOut size={15} />
                Sign out
              </Button>
            </div>
          </div>
        </Card>

        <Card className={styles.cardPad}>
          <div className={styles.stack}>
            <h2 style={{ fontSize: '1.05rem' }}>Theme Preference</h2>
            <p className={styles.secondaryText}>
              Choose how BriefReady looks on this device.
            </p>
            <div className={styles.rowGap}>
              <Button
                variant={theme === 'system' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => handleThemeChange('system')}
              >
                <Monitor size={15} />
                System
              </Button>
              <Button
                variant={theme === 'light' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => handleThemeChange('light')}
              >
                <Sun size={15} />
                Light
              </Button>
              <Button
                variant={theme === 'dark' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => handleThemeChange('dark')}
              >
                <Moon size={15} />
                Dark
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
