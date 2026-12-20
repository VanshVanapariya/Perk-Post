import { Loader2 } from 'lucide-react';
import styles from './Button.module.css';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${styles.button} ${styles[variant] || styles.primary} ${styles[size] || styles.md} ${
        fullWidth ? styles.fullWidth : ''
      } ${className}`}
      {...props}
    >
      {loading && <Loader2 size={16} className="spin" />}
      {children}
    </button>
  );
}
