import { Link } from 'react-router-dom';
import { Search, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../ui/Avatar';
import styles from './SearchBar.module.css';

export default function SearchBar({
  value,
  onChange,
  onClear,
  onSubmit,
  showProfileButton = true,
  placeholder = 'Search users, posts...',
}) {
  const { user, isAuthenticated } = useAuth();

  const handleSubmit = (event) => {
    event.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <form className={styles.wrapper} role="search" onSubmit={handleSubmit}>
      <div className={styles.inputWrap}>
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={styles.input}
          aria-label="Search posts and users"
        />
        {value && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={onClear}
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <button type="submit" className={styles.searchActionBtn} aria-label="Search">
        <Search size={19} strokeWidth={2.2} />
      </button>

      {showProfileButton && (
        <Link
          to={isAuthenticated ? '/profile' : '/login'}
          className={styles.profileBtn}
          aria-label={isAuthenticated ? 'View my profile' : 'Log in to view profile'}
          title={isAuthenticated && user ? `View @${user.username}'s profile` : 'Log in'}
        >
          {isAuthenticated && user ? (
            <Avatar
              username={user.username}
              color={user.avatarColor}
              imageUrl={user.avatarUrl}
              size="md"
            />
          ) : (
            <span className={styles.guestAvatar} aria-hidden="true">
              <User size={20} />
            </span>
          )}
        </Link>
      )}
    </form>
  );
}
