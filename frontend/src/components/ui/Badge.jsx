import styles from './ui.module.css';

const VARIANT_CLASS = {
  secondary: styles.badge_secondary,
  accent: styles.badge_accent,
  success: styles.badge_success,
  warning: styles.badge_warning,
  error: styles.badge_error,
  info: styles.badge_info,
  high: styles.badge_error,
  medium: styles.badge_warning,
  low: styles.badge_success,
};

export function Badge({ className, variant = 'secondary', children, ...props }) {
  const variantClass = VARIANT_CLASS[variant] || styles.badge_secondary;
  return (
    <span className={[styles.badge, variantClass, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </span>
  );
}
