import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import styles from './ui.module.css';

export function ErrorState({ title, description, onRetry, retryLabel = 'Try again', className }) {
  return (
    <div className={[styles.stateBox, className].filter(Boolean).join(' ')}>
      <AlertTriangle size={44} className={styles.stateIconError} />
      <h3 className={styles.stateTitle}>{title}</h3>
      {description && <p className={styles.stateDesc}>{description}</p>}
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw size={16} />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
