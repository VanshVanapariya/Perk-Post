import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Camera,
  Headphones,
  HelpCircle,
  Home,
  Info,
  Loader2,
  LogOut,
  MessageCircle,
  MessageSquare,
  Moon,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/axios';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import ProfileMenuModal from './ProfileMenuModal';
import styles from './Navbar.module.css';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function Navbar() {
  const { user, isAuthenticated, logout, uploadAvatar, removeAvatar } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeInfoModal, setActiveInfoModal] = useState(null);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  const menuRef = useRef(null);
  const fileInputRef = useRef(null);

  // Close avatar dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    showToast('You have been logged out.', 'info');
    navigate('/');
  };

  const handleAvatarFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a JPEG, PNG, WebP, or GIF image.', 'error');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      showToast('Profile photo must be 5 MB or smaller.', 'error');
      return;
    }

    setIsUpdatingAvatar(true);
    try {
      await uploadAvatar(file);
      showToast('Profile photo updated!', 'success');
      setMenuOpen(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not upload profile photo.'), 'error');
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setIsUpdatingAvatar(true);
    try {
      await removeAvatar();
      showToast('Profile photo removed. Showing initials instead.', 'info');
      setMenuOpen(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not remove profile photo.'), 'error');
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const points = user?.points ?? 0;
  const walletBalance = user?.walletBalance ?? 0;

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.leftGroup}>
            <Link to="/" className={styles.brand}>
              <span className={styles.brandMark} aria-hidden="true">
                <Sparkles size={17} strokeWidth={2.2} />
              </span>
              <span className={styles.brandText}>PerkPost</span>
            </Link>

            <nav className={styles.navLinks} aria-label="Main navigation">
              <NavLink
                to="/feed"
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                <Home size={16} />
                Feed
              </NavLink>
              <NavLink
                to="/leaderboard"
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                <Trophy size={16} />
                Leaderboard
              </NavLink>
              {isAuthenticated && (
                <NavLink
                  to="/my-posts"
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                  }
                >
                  <User size={16} />
                  My Posts
                </NavLink>
              )}
            </nav>
          </div>

          <div className={styles.rightArea}>
            {isAuthenticated && user && (
              <>
                <Link
                  to="/points"
                  className={styles.pointsPill}
                  title="Points Overview & History"
                  aria-label={`${points} reward points. View points overview and history.`}
                >
                  <span>{points}</span>
                  <Star size={14} fill="currentColor" className={styles.starIcon} />
                </Link>

                <Link
                  to="/wallet"
                  className={styles.walletPill}
                  title="Wallet"
                  aria-label={`Wallet balance ₹${walletBalance.toFixed(2)}. Open wallet page.`}
                >
                  ₹{walletBalance.toFixed(2)}
                </Link>
              </>
            )}

            <button
              type="button"
              className={styles.themeBtn}
              onClick={toggleTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            {isAuthenticated && user ? (
              <div className={styles.avatarMenuWrap} ref={menuRef}>
                <button
                  type="button"
                  className={styles.avatarBtn}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Open account menu"
                  title={`@${user.username}`}
                >
                  <Avatar
                    username={user.username}
                    color={user.avatarColor}
                    imageUrl={user.avatarUrl}
                    size="sm"
                  />
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarFileChange}
                  className={styles.hiddenInput}
                />

                {menuOpen && (
                  <div className={styles.dropdown} role="menu">
                    <Link
                      to="/profile"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <span className={styles.menuLeft}>
                        <User size={18} className={styles.menuIcon} />
                        <span>My Profile</span>
                      </span>
                      <span className={styles.badgesGroup}>
                        <span className={styles.pointsBadge}>
                          {points}
                          <Star size={11} fill="currentColor" className={styles.pointsBadgeStar} />
                        </span>
                        <span className={styles.walletBadge}>₹{walletBalance.toFixed(0)}</span>
                      </span>
                    </Link>

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      disabled={isUpdatingAvatar}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <span className={styles.menuLeft}>
                        {isUpdatingAvatar ? (
                          <Loader2 size={18} className={`${styles.menuIcon} spin`} />
                        ) : (
                          <Camera size={18} className={styles.menuIcon} />
                        )}
                        <span>{user.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                      </span>
                    </button>

                    {user.avatarUrl && (
                      <button
                        type="button"
                        className={`${styles.menuItem} ${styles.menuDanger}`}
                        role="menuitem"
                        disabled={isUpdatingAvatar}
                        onClick={handleRemoveAvatar}
                      >
                        <span className={styles.menuLeft}>
                          <Trash2 size={18} className={styles.menuIcon} />
                          <span>Remove Photo</span>
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveInfoModal('notifications');
                      }}
                    >
                      <span className={styles.menuLeft}>
                        <Bell size={18} className={styles.menuIcon} />
                        <span>Notifications</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveInfoModal('support');
                      }}
                    >
                      <span className={styles.menuLeft}>
                        <Headphones size={18} className={styles.menuIcon} />
                        <span>Help and Support</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`${styles.menuItem} ${styles.menuAccent}`}
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveInfoModal('support');
                      }}
                    >
                      <span className={styles.menuLeft}>
                        <MessageCircle size={18} className={styles.menuIcon} />
                        <span>Chat with Us</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveInfoModal('feedback');
                      }}
                    >
                      <span className={styles.menuLeft}>
                        <MessageSquare size={18} className={styles.menuIcon} />
                        <span>Feedback</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveInfoModal('faq');
                      }}
                    >
                      <span className={styles.menuLeft}>
                        <HelpCircle size={18} className={styles.menuIcon} />
                        <span>FAQ</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveInfoModal('about');
                      }}
                    >
                      <span className={styles.menuLeft}>
                        <Info size={18} className={styles.menuIcon} />
                        <span>About</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <span className={styles.menuLeft}>
                        <LogOut size={18} className={styles.menuIcon} />
                        <span>Sign Out</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="secondary" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button variant="primary" size="sm">
                    Sign up
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <ProfileMenuModal
        activeType={activeInfoModal}
        onClose={() => setActiveInfoModal(null)}
      />
    </>
  );
}
