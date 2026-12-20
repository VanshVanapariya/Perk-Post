import styles from './FeedFilters.module.css';

const FILTER_OPTIONS = [
  { id: 'latest', label: 'All Posts' },
  { id: 'for_you', label: 'For You' },
  { id: 'most_liked', label: 'Most Liked' },
  { id: 'most_commented', label: 'Most Commented' },
  { id: 'most_shared', label: 'Most Shared' },
];

export default function FeedFilters({ activeFilter, onChange }) {
  return (
    <div className={styles.scroller} role="tablist" aria-label="Feed filters">
      {FILTER_OPTIONS.map((option) => {
        const isActive = activeFilter === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.id)}
            className={`${styles.tab} ${isActive ? styles.active : ''}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
