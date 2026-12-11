import styles from './ui.module.css';

const VARIANT_CLASS = {
  primary: styles.btn_primary,
  secondary: styles.btn_secondary,
  outline: styles.btn_outline,
  ghost: styles.btn_ghost,
  danger: styles.btn_danger,
};

const SIZE_CLASS = {
  sm: styles.btn_sm,
  md: styles.btn_md,
  lg: styles.btn_lg,
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  children,
  ...props
}) {
  return (
    <button
      className={[
        styles.btn,
        VARIANT_CLASS[variant] || styles.btn_primary,
        SIZE_CLASS[size] || styles.btn_md,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className={`${styles.spinner} ${styles.spinner_sm}`} />}
      {children}
    </button>
  );
}
