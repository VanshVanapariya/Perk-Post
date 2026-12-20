import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flame,
  Heart,
  PenSquare,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { fetchDailyRewardsRequest } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import styles from './DailyRewardsCard.module.css';

const DEFAULT_REWARDS = {
  firstPostDone: false,
  firstPostPoints: 100,
  engagementDone: 0,
  engagementGoal: 15,
  engagementPointsPerAction: 5,
  avatarDone: false,
  avatarPoints: 25,
  streakDays: 0,
  pointsLeft: 200,
  pointsLeftInr: 20,
  completedTasks: 0,
  totalTasks: 3,
};

export default function DailyRewardsCard({
  refreshSignal = 0,
  onFocusComposer,
  onScrollToPosts,
}) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [rewards, setRewards] = useState(DEFAULT_REWARDS);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const loadRewards = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await fetchDailyRewardsRequest();
      if (data?.rewards) {
        setRewards(data.rewards);
      }
    } catch (_err) {
      // Fail silently — card remains usable with last known state
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadRewards();
  }, [loadRewards, refreshSignal, user?.points, user?.avatarUrl]);

  // Guest teaser card
  if (!isAuthenticated) {
    return (
      <section className={styles.card} aria-label="Daily Rewards preview">
        <div className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.brandGroup}>
              <span className={styles.headerIcon} aria-hidden="true">
                <Sparkles size={19} />
              </span>
              <div className={styles.titleGroup}>
                <h2 className={styles.title}>Daily Social Rewards</h2>
                <p className={styles.subtitle}>Earn points every day you share</p>
              </div>
            </div>
            <span className={styles.ptsLeftBadge}>+200 Pts</span>
          </div>
        </div>
        <div className={styles.guestBody}>
          <div className={styles.guestList}>
            <div className={styles.guestRow}>
              <span>Welcome Bonus</span>
              <span className={styles.guestPts}>+50 Pts</span>
            </div>
            <div className={styles.guestRow}>
              <span>1st Post of the Day</span>
              <span className={styles.guestPts}>+100 Pts</span>
            </div>
            <div className={styles.guestRow}>
              <span>Upload Profile Photo</span>
              <span className={styles.guestPts}>+25 Pts</span>
            </div>
          </div>
          <Link to="/signup">
            <Button variant="primary" fullWidth>
              Create Free Account
              <ArrowRight size={15} />
            </Button>
          </Link>
        </div>
      </section>
    );
  }

  // Collapsed 1-line bar (used on mobile/tablet when user collapses the card)
  if (isCollapsed) {
    return (
      <button
        type="button"
        className={styles.collapsedBar}
        onClick={() => setIsCollapsed(false)}
        aria-expanded={false}
      >
        <span className={styles.collapsedLeft}>
          <Sparkles size={16} className={styles.collapsedIcon} />
          <span>Daily Rewards</span>
          <span className={styles.collapsedMeta}>
            · {rewards.completedTasks}/{rewards.totalTasks} done
          </span>
        </span>
        <span className={styles.collapsedRight}>
          <span>+{rewards.pointsLeft} pts left</span>
          <ChevronDown size={16} />
        </span>
      </button>
    );
  }

  const engagementPercent = Math.min(
    100,
    Math.round((rewards.engagementDone / Math.max(1, rewards.engagementGoal)) * 100)
  );
  const engagementDoneAll = rewards.engagementDone >= rewards.engagementGoal;

  return (
    <section className={styles.card} aria-label="Daily Social Rewards">
      <div className={styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.brandGroup}>
            <span className={styles.headerIcon} aria-hidden="true">
              <Sparkles size={19} />
            </span>
            <div className={styles.titleGroup}>
              <h2 className={styles.title}>Daily Rewards</h2>
              <p className={styles.subtitle}>Complete tasks to earn points</p>
            </div>
          </div>
          <span
            className={`${styles.ptsLeftBadge} ${
              rewards.pointsLeft === 0 ? styles.ptsLeftDone : ''
            }`}
          >
            {rewards.pointsLeft > 0 ? `+${rewards.pointsLeft} Pts Left` : 'All Done!'}
          </span>
        </div>

        <div className={styles.metaRow}>
          <span className={styles.streakPill}>
            <Flame size={13} className={styles.flameIcon} />
            {rewards.streakDays > 0
              ? `${rewards.streakDays}-day streak`
              : 'Start your streak today'}
          </span>

          <button
            type="button"
            className={styles.collapseToggle}
            onClick={() => setIsCollapsed(true)}
            aria-label="Collapse daily rewards"
          >
            Hide
            <ChevronUp size={14} />
          </button>
        </div>
      </div>

      <div className={styles.body}>
        {/* Task 1: First Post of the Day */}
        <button
          type="button"
          className={`${styles.taskRow} ${
            rewards.firstPostDone ? styles.taskDone : styles.taskAmber
          }`}
          onClick={onFocusComposer}
        >
          <div className={styles.taskMain}>
            <div className={styles.taskLeft}>
              <span
                className={`${styles.taskIcon} ${
                  rewards.firstPostDone ? styles.iconDone : styles.iconAmber
                }`}
                aria-hidden="true"
              >
                {rewards.firstPostDone ? <Check size={17} /> : <PenSquare size={16} />}
              </span>
              <div className={styles.taskMeta}>
                <span className={styles.taskTitle}>Publish Your 1st Post</span>
                <span className={styles.taskDesc}>
                  {rewards.firstPostDone
                    ? 'Completed today — nice share!'
                    : 'Share a post today & earn +100 pts'}
                </span>
              </div>
            </div>
            <span className={styles.taskRight}>
              {rewards.firstPostDone ? (
                <span className={styles.donePill}>
                  <Check size={12} />
                  Done
                </span>
              ) : (
                <>
                  <span className={styles.amberPill}>+{rewards.firstPostPoints} Pts</span>
                  <ChevronRight size={15} className={styles.chevron} />
                </>
              )}
            </span>
          </div>
        </button>

        {/* Task 2: Like & Comment Progress */}
        <button
          type="button"
          className={`${styles.taskRow} ${
            engagementDoneAll ? styles.taskDone : styles.taskBlue
          }`}
          onClick={onScrollToPosts}
        >
          <div className={styles.taskMain}>
            <div className={styles.taskLeft}>
              <span
                className={`${styles.taskIcon} ${
                  engagementDoneAll ? styles.iconDone : styles.iconRose
                }`}
                aria-hidden="true"
              >
                {engagementDoneAll ? <Check size={17} /> : <Heart size={16} fill="currentColor" />}
              </span>
              <div className={styles.taskMeta}>
                <span className={styles.taskTitle}>Like & Comment on Posts</span>
                <span className={styles.taskDesc}>
                  +{rewards.engagementPointsPerAction} pts per like or comment
                </span>
              </div>
            </div>
            <span className={styles.taskRight}>
              {engagementDoneAll ? (
                <span className={styles.donePill}>
                  <Check size={12} />
                  Done
                </span>
              ) : (
                <span className={styles.bluePill}>
                  {rewards.engagementDone} / {rewards.engagementGoal}
                </span>
              )}
            </span>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={engagementPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={styles.progressFill}
              style={{ width: `${Math.max(4, engagementPercent)}%` }}
            />
          </div>
        </button>

        {/* Task 3: One-Time Profile Photo Bonus */}
        <button
          type="button"
          className={`${styles.taskRow} ${
            rewards.avatarDone ? styles.taskDone : styles.taskViolet
          }`}
          onClick={() => navigate('/profile')}
        >
          <div className={styles.taskMain}>
            <div className={styles.taskLeft}>
              <span
                className={`${styles.taskIcon} ${
                  rewards.avatarDone ? styles.iconDone : styles.iconViolet
                }`}
                aria-hidden="true"
              >
                {rewards.avatarDone ? <Check size={17} /> : <Camera size={16} />}
              </span>
              <div className={styles.taskMeta}>
                <span className={styles.taskTitle}>Add Profile Photo</span>
                <span className={styles.taskDesc}>
                  {rewards.avatarDone
                    ? 'One-time photo bonus claimed'
                    : 'Upload an avatar on your profile'}
                </span>
              </div>
            </div>
            <span className={styles.taskRight}>
              {rewards.avatarDone ? (
                <span className={styles.donePill}>
                  <Check size={12} />
                  Done
                </span>
              ) : (
                <>
                  <span className={styles.violetPill}>+{rewards.avatarPoints} Pts</span>
                  <ChevronRight size={15} className={styles.chevron} />
                </>
              )}
            </span>
          </div>
        </button>
      </div>

      <div className={styles.footer}>
        <span className={styles.walletHint}>
          <Wallet size={14} />
          {rewards.pointsLeft > 0 ? (
            <>
              Worth{' '}
              <span className={styles.walletHintStrong}>
                ≈ ₹{rewards.pointsLeftInr.toFixed(2)}
              </span>
            </>
          ) : (
            <span className={styles.walletHintStrong}>All daily rewards claimed!</span>
          )}
        </span>
        <Link to="/wallet" className={styles.walletLink}>
          View Wallet
          <ArrowRight size={13} />
        </Link>
      </div>
    </section>
  );
}
