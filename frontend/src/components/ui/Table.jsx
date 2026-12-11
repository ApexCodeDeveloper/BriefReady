import styles from './ui.module.css';

export function Table({ className, children, ...props }) {
  return (
    <div className={[styles.tableWrapper, className].filter(Boolean).join(' ')}>
      <table className={styles.table} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className, children }) {
  return (
    <thead className={[styles.tableHeader, className].filter(Boolean).join(' ')}>
      {children}
    </thead>
  );
}

export function TableRow({ className, children, ...props }) {
  return (
    <tr className={[styles.tableRow, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </tr>
  );
}

export function TableHead({ className, children }) {
  return (
    <th className={[styles.tableHead, className].filter(Boolean).join(' ')}>
      {children}
    </th>
  );
}

export function TableCell({ className, children, ...props }) {
  return (
    <td className={[styles.tableCell, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </td>
  );
}

export function TableBody({ className, children }) {
  return <tbody className={className}>{children}</tbody>;
}
