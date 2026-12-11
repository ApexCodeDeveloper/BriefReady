import { Button } from './Button';
import styles from './ui.module.css';

export function EmptyState({ icon: Icon, title, description, action, actionLabel, className }) {
  return (
    <div className={[styles.stateBox, className].filter(Boolean).join(' ')}>
      {Icon && <Icon size={44} className={styles.stateIcon} />}
      <h3 className={styles.stateTitle}>{title}</h3>
      {description && <p className={styles.stateDesc}>{description}</p>}
      {action && actionLabel && (
        <Button variant="primary" onClick={action}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
