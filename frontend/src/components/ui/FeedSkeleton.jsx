import styles from './FeedSkeleton.module.css';

export default function FeedSkeleton({ count = 3 }) {
  return (
    <div className={styles.stack} aria-label="Loading posts">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className={styles.card}>
          <div className={styles.header}>
            <div className={`${styles.shimmer} ${styles.avatar}`} />
            <div className={styles.meta}>
              <div className={`${styles.shimmer} ${styles.lineShort}`} />
              <div className={`${styles.shimmer} ${styles.lineTiny}`} />
            </div>
          </div>
          <div className={`${styles.shimmer} ${styles.lineFull}`} />
          <div className={`${styles.shimmer} ${styles.lineMid}`} />
          <div className={styles.footer}>
            <div className={`${styles.shimmer} ${styles.pill}`} />
            <div className={`${styles.shimmer} ${styles.pill}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
