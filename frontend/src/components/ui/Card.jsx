import styles from './ui.module.css';

export function Card({ className, children, ...props }) {
  return (
    <div className={[styles.card, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return (
    <div className={[styles.cardHeader, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children }) {
  return (
    <h3 className={[styles.cardTitle, className].filter(Boolean).join(' ')}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children }) {
  return (
    <p className={[styles.cardDescription, className].filter(Boolean).join(' ')}>
      {children}
    </p>
  );
}

export function CardContent({ className, children }) {
  return (
    <div className={[styles.cardContent, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children }) {
  return (
    <div className={[styles.cardFooter, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
