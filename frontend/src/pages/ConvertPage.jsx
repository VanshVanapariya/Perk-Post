import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Star,
  Tag,
  Trophy,
  Unlock,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/axios';
import styles from './ConvertPage.module.css';

// Consistent with PerkPost rate: 100 Points = ₹10.00 (₹0.10 per point)
const SLABS = [
  {
    points: 500,
    walletPercent: 60,
    walletInr: 30,
    bonusPoints: 200,
    totalInr: 50,
    note: 'Best for quick cash!',
    theme: 'pink',
    borderColor: '#ec4899',
  },
  {
    points: 2500,
    walletPercent: 70,
    walletInr: 175,
    bonusPoints: 750,
    totalInr: 250,
    note: 'Better value!',
    theme: 'sky',
    borderColor: '#0ea5e9',
  },
  {
    points: 10000,
    walletPercent: 80,
    walletInr: 800,
    bonusPoints: 2000,
    totalInr: 1000,
    note: 'Unlock at 10,000 Points',
    theme: 'blue',
    borderColor: '#3b82f6',
  },
  {
    points: 100000,
    walletPercent: 90,
    walletInr: 9000,
    bonusPoints: 10000,
    totalInr: 10000,
    note: 'Unlock at 1,00,000 Points',
    theme: 'green',
    borderColor: '#10b981',
  },
  {
    points: 500000,
    walletPercent: 100,
    walletInr: 50000,
    bonusPoints: 0,
    totalInr: 50000,
    note: 'Unlock at 5,00,000 Points',
    theme: 'purple',
    borderColor: '#8b5cf6',
  },
];

export default function ConvertPage() {
  const { user, convertSlab } = useAuth();
  const { showToast } = useToast();
  const [busySlab, setBusySlab] = useState(null);

  const currentPoints = user?.points ?? 0;
  const minSlab = SLABS[0].points;
  const progressPct = Math.min(100, Math.round((currentPoints / minSlab) * 100));

  const handleConvertSlab = async (slabPoints) => {
    if (currentPoints < slabPoints || busySlab !== null) return;
    setBusySlab(slabPoints);
    try {
      const data = await convertSlab(slabPoints);
      showToast(data.message || 'Conversion successful!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not convert points.'), 'error');
    } finally {
      setBusySlab(null);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.topHeader}>
        <div className={styles.backTitleGroup}>
          <Link to="/wallet" className={styles.backBtn} aria-label="Back to Wallet">
            <ArrowLeft size={20} />
          </Link>
          <h1 className={styles.pageTitle}>Convert Points to INR</h1>
        </div>
        <div className={styles.pointsPill}>
          <Star size={14} fill="currentColor" className={styles.pillStar} />
          <span>{currentPoints.toLocaleString('en-IN')} Points</span>
        </div>
      </header>

      {/* Rate Summary Card */}
      <section className={styles.rateCard}>
        <div className={styles.rateLeft}>
          <span className={styles.rupeeCircle} aria-hidden="true">
            ₹
          </span>
          <div className={styles.rateValue}>
            <div>500 Points =</div>
            <div>₹50.00</div>
          </div>
        </div>
        <div className={styles.rateDivider} />
        <p className={styles.rateNote}>
          <Info size={18} className={styles.rateInfoIcon} aria-hidden="true" />
          <span>
            Convert your points into <span className={styles.greenText}>INR Wallet Balance</span>{' '}
            and keep <span className={styles.purpleText}>Bonus Points</span> on early slabs.
          </span>
        </p>
      </section>

      {/* Current Balance & Progress Slider */}
      <section className={styles.balanceCard}>
        <div className={styles.balanceLeft}>
          <div className={styles.balanceLabel}>You have</div>
          <div className={styles.balanceNumber}>{currentPoints.toLocaleString('en-IN')}</div>
          <div className={styles.balanceLabel}>Points</div>
        </div>

        <div className={styles.balanceRight}>
          <div className={styles.balanceHeading}>
            You can convert up to{' '}
            <span className={styles.balanceAccent}>{currentPoints.toLocaleString('en-IN')}</span>{' '}
            Points
          </div>

          <div className={styles.sliderWrap}>
            <span
              className={styles.sliderBubble}
              style={{ left: `${Math.max(6, Math.min(94, progressPct))}%` }}
            >
              {currentPoints.toLocaleString('en-IN')}
            </span>
            <div className={styles.sliderTrack}>
              <div className={styles.sliderFill} style={{ width: `${progressPct}%` }} />
              <span
                className={styles.sliderThumb}
                style={{ left: `${Math.max(2, Math.min(98, progressPct))}%` }}
              />
            </div>
          </div>

          <div className={styles.sliderMeta}>
            <span>{progressPct}%</span>
            <span className={styles.sliderGoal}>{minSlab} min</span>
          </div>
        </div>
      </section>

      {/* 5 Conversion Slab Cards */}
      <section className={styles.slabList} aria-label="Conversion slabs">
        {SLABS.map((slab) => {
          const isUnlocked = currentPoints >= slab.points;
          const remaining = Math.max(0, slab.points - currentPoints);
          const isBusy = busySlab === slab.points;

          return (
            <article key={slab.points} className={`${styles.slabCard} ${styles[`theme_${slab.theme}`]}`}>
              <div className={styles.slabLeft}>
                <span className={styles.slabStarCircle} aria-hidden="true">
                  <Star size={14} fill="currentColor" />
                </span>
                <span className={styles.slabLockIcon} aria-hidden="true">
                  {isUnlocked ? <Unlock size={16} /> : <Lock size={16} />}
                </span>
                <div className={styles.slabPoints}>{slab.points.toLocaleString('en-IN')}</div>
                <div className={styles.slabUnit}>Points</div>
                <span className={styles.slabMinPill}>
                  {slab.points === minSlab && !isUnlocked ? (
                    'Minimum'
                  ) : isUnlocked ? (
                    'Unlocked'
                  ) : (
                    <>
                      <Lock size={10} />
                      Need {remaining.toLocaleString('en-IN')} more
                    </>
                  )}
                </span>
              </div>

              <div className={styles.slabMid}>
                <h2 className={styles.receiveHeading}>YOU WILL RECEIVE</h2>
                <div className={styles.receiveItem}>
                  <span className={styles.receiveIcon} aria-hidden="true">
                    <Wallet size={15} />
                  </span>
                  <span>INR Wallet Balance</span>
                </div>
                <div className={styles.receiveItem}>
                  <span className={styles.receiveIcon} aria-hidden="true">
                    <Star size={15} />
                  </span>
                  <span>Bonus Points Kept</span>
                </div>
                <span className={styles.totalTag}>
                  <Tag size={13} />
                  Total Conversion ₹{slab.totalInr.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className={styles.slabRight}>
                <span className={styles.pctBadge}>{slab.walletPercent}% to Wallet</span>
                <span className={styles.walletCredit}>
                  ₹{slab.walletInr.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
                <span className={styles.slabNote}>{slab.note}</span>
                <span className={styles.bonusKeep}>
                  +{slab.bonusPoints.toLocaleString('en-IN')} pts
                </span>
                <button
                  type="button"
                  disabled={!isUnlocked || busySlab !== null}
                  onClick={() => handleConvertSlab(slab.points)}
                  className={`${styles.convertBtn} ${!isUnlocked ? styles.lockedBtn : ''}`}
                >
                  {isBusy ? (
                    <Loader2 size={15} className="spin" />
                  ) : isUnlocked ? (
                    'Convert Now'
                  ) : (
                    'Locked'
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Bottom Slab Ladder Overview */}
      <section className={styles.summaryCard}>
        <div className={styles.summaryHeader}>
          <span className={styles.summaryIcon} aria-hidden="true">
            <Trophy size={19} />
          </span>
          <div>
            <h2 className={styles.summaryTitle}>Higher slabs give more wallet value!</h2>
            <p className={styles.summarySub}>
              Convert more points to get a higher wallet percentage and more INR in your wallet.
            </p>
          </div>
        </div>

        <div className={styles.stepTrack}>
          {SLABS.map((slab, idx) => (
            <div key={slab.points} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className={styles.stepItem}>
                <span
                  className={styles.stepCircle}
                  style={{ borderColor: slab.borderColor, color: slab.borderColor }}
                >
                  {slab.walletPercent}%
                </span>
                <span className={styles.stepPoints}>{slab.points.toLocaleString('en-IN')}</span>
                <span className={styles.stepUnit}>Points</span>
              </div>
              {idx < SLABS.length - 1 && (
                <ArrowRight size={15} className={styles.stepArrow} aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </section>

      <div className={styles.secureNote}>
        <ShieldCheck size={17} />
        <span>All conversions are 100% safe and secure.</span>
      </div>
    </div>
  );
}
