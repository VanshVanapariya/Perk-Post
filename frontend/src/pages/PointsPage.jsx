import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Camera,
  Gift,
  Heart,
  Loader2,
  MessageCircle,
  PenSquare,
  Star,
  Trophy,
  Wallet,
} from 'lucide-react';
import { fetchPointsHistoryRequest } from '../api/authApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatPostTimestamp } from '../utils/formatDate';
import WalletModal from '../components/layout/WalletModal';
import Button from '../components/ui/Button';
import styles from './PointsPage.module.css';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'earned', label: 'Earned' },
  { value: 'deducted', label: 'Deducted' },
  { value: 'register', label: 'Register' },
  { value: 'post', label: 'Posts' },
  { value: 'like', label: 'Likes' },
  { value: 'comment', label: 'Comments' },
  { value: 'redeem', label: 'Redeemed' },
];

function getHistoryIcon(type) {
  switch (type) {
    case 'post':
      return <PenSquare size={20} />;
    case 'like':
      return <Heart size={20} />;
    case 'comment':
      return <MessageCircle size={20} />;
    case 'redeem':
      return <Wallet size={20} />;
    case 'profile':
      return <Camera size={20} />;
    case 'register':
    default:
      return <Gift size={20} />;
  }
}

export default function PointsPage() {
  const { user } = useAuth();

  const [filter, setFilter] = useState('all');
  const [overview, setOverview] = useState({
    points: user?.points ?? 0,
    totalPointsEarned: user?.totalPointsEarned ?? user?.points ?? 0,
    walletBalance: user?.walletBalance ?? 0,
    history: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [walletOpen, setWalletOpen] = useState(false);

  const loadPoints = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchPointsHistoryRequest(filter);
      setOverview({
        points: data.points,
        totalPointsEarned: data.totalPointsEarned,
        walletBalance: data.walletBalance,
        history: data.history || [],
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load points history.'));
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  // Reload whenever filter changes or after user points/wallet update (e.g. Redeem)
  useEffect(() => {
    loadPoints();
  }, [loadPoints, user?.points, user?.walletBalance]);

  return (
    <div className={styles.page}>
      <Link to="/feed" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to Feed
      </Link>

      <h1 className={styles.heading}>Points Overview</h1>

      <section className={styles.overviewCard}>
        <div className={styles.statLeft}>
          <span className={styles.iconCircle} aria-hidden="true">
            <Trophy size={22} />
          </span>
          <div className={styles.statMeta}>
            <span className={styles.statLabel}>Total Points Earned</span>
            <span className={styles.statValue}>{overview.totalPointsEarned}</span>
          </div>
        </div>
      </section>

      <section className={styles.overviewCard}>
        <div className={styles.statLeft}>
          <span className={styles.iconCircle} aria-hidden="true">
            <Wallet size={22} />
          </span>
          <div className={styles.statMeta}>
            <span className={styles.statLabel}>Current Points Balance</span>
            <span className={styles.statValue}>{overview.points}</span>
          </div>
        </div>

        <Link to="/convert" className={styles.redeemBtn}>
          <span>Redeem</span>
          <Star size={16} fill="currentColor" className={styles.redeemStar} />
        </Link>
      </section>

      <div className={styles.earnBarWrap}>
        <Link to="/earn" className={styles.earnBar}>
          <span className={styles.earnLeft}>
            <Gift size={19} />
            <span>More ways to earn</span>
          </span>
          <ArrowRight size={18} className={styles.earnArrow} />
        </Link>
      </div>

      <section className={styles.historySection}>
        <div className={styles.historyHeader}>
          <div className={styles.historyTitleGroup}>
            <h2 className={styles.historyTitle}>All Point History</h2>
            <BarChart3 size={20} className={styles.chartIcon} aria-hidden="true" />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className={styles.filterSelect}
            aria-label="Filter point history"
          >
            {FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className={styles.stateBox}>
            <Loader2 size={24} className="spin" />
            <span>Loading point history...</span>
          </div>
        ) : error ? (
          <div className={styles.stateBox}>
            <p>{error}</p>
            <Button variant="soft" size="sm" onClick={loadPoints}>
              Try again
            </Button>
          </div>
        ) : overview.history.length === 0 ? (
          <div className={styles.stateBox}>
            <p>No point history entries for this filter yet.</p>
          </div>
        ) : (
          <div className={styles.historyList}>
            {overview.history.map((item, idx) => {
              const isPositive = item.amount >= 0;
              return (
                <article
                  key={`${item.type}-${item.createdAt}-${idx}`}
                  className={styles.historyCard}
                >
                  <div className={styles.historyLeft}>
                    <span className={styles.typeIconBox} aria-hidden="true">
                      {getHistoryIcon(item.type)}
                    </span>
                    <div className={styles.historyMeta}>
                      <span className={styles.historyUser}>{user?.username}</span>
                      <div className={styles.badgeRow}>
                        <span
                          className={`${styles.typeBadge} ${
                            styles[`badge_${item.type}`] || styles.badge_register
                          }`}
                        >
                          {item.type}
                        </span>
                        <span className={styles.historyLabel}>{item.label}</span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.historyRight}>
                    <span
                      className={isPositive ? styles.amountPositive : styles.amountNegative}
                    >
                      {isPositive ? `+${item.amount}` : item.amount} Points
                    </span>
                    <span className={styles.historyDate}>
                      {formatPostTimestamp(item.createdAt)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!isLoading && !error && (
          <div className={styles.endPillWrap}>
            <span className={styles.endPill}>No more history</span>
          </div>
        )}
      </section>

      <WalletModal isOpen={walletOpen} onClose={() => setWalletOpen(false)} />
    </div>
  );
}
