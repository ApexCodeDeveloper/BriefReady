import styles from './ui.module.css';

const SIZE_CLASS = {
  sm: styles.spinner_sm,
  md: styles.spinner_md,
  lg: styles.spinner_lg,
};

export function LoadingState({ className, size = 'md', message }) {
  return (
    <div className={[styles.loadingBox, className].filter(Boolean).join(' ')}>
      <div className={`${styles.spinner} ${SIZE_CLASS[size] || styles.spinner_md}`} />
      {message && <p className={styles.cardDescription}>{message}</p>}
    </div>
  );
}
