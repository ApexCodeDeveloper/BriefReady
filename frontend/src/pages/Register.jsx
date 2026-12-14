import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, MailCheck, Lock, User, AlertCircle } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import styles from './Register.module.css';

export function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      const { data, error: err } = await signUp(email, password, fullName);

      if (err) {
        setError(err.message || 'Registration failed');
        return;
      }

      // Supabase reports an already-registered email as a user with no identities
      // when email confirmation is enabled.
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError('An account with this email already exists. Try signing in instead.');
        return;
      }

      if (!data?.session) {
        // Email confirmation is required. Stay on this page instead of
        // navigating to the dashboard with a stale/previous session.
        setNotice(
          `We sent a confirmation link to ${email.trim()}. Check your inbox to verify the account, then sign in.`,
        );
        setPassword('');
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <BrandMark size={30} className={styles.brandMark} />
          <span className={styles.brandText}>BriefReady</span>
        </div>

        <div className={styles.header}>
          <h1>Create account</h1>
          <p>Join BriefReady to analyze your project requests</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {notice && (
            <div className={styles.notice}>
              <MailCheck size={18} />
              <span>
                {notice}{' '}
                <Link to="/login">Sign in</Link>
              </span>
            </div>
          )}

          {error && (
            <div className={styles.error}>
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className={styles.fieldGroup}>
            <label htmlFor="register-name">Full name</label>
            <div className={styles.field}>
              <User size={17} className={styles.fieldIcon} />
              <input
                id="register-name"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="register-email">Email address</label>
            <div className={styles.field}>
              <Mail size={17} className={styles.fieldIcon} />
              <input
                id="register-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="register-password">Password</label>
            <div className={styles.field}>
              <Lock size={17} className={styles.fieldIcon} />
              <input
                id="register-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className={styles.divider}>
          <span>Or</span>
        </div>

        <p className={styles.hint}>
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}