import { NavLink } from 'react-router-dom';
import { Home, LogIn, User, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './BottomNav.module.css';

export default function BottomNav() {
  const { isAuthenticated } = useAuth();

  return (
    <nav className={styles.bottomNav} aria-label="Mobile navigation">
      <NavLink
        to="/feed"
        className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
      >
        <Home size={20} />
        <span>Feed</span>
      </NavLink>

      {isAuthenticated ? (
        <NavLink
          to="/my-posts"
          className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
        >
          <User size={20} />
          <span>My Posts</span>
        </NavLink>
      ) : (
        <>
          <NavLink
            to="/login"
            className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
          >
            <LogIn size={20} />
            <span>Log in</span>
          </NavLink>
          <NavLink
            to="/signup"
            className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
          >
            <UserPlus size={20} />
            <span>Sign up</span>
          </NavLink>
        </>
      )}
    </nav>
  );
}
