import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Gift,
  Info,
  RefreshCw,
  ShieldCheck,
  Star,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/axios';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import WalletModal from '../components/layout/WalletModal';
import styles from './WalletPage.module.css';

const INR_STEP = 10; // ₹10.00 = 100 pts

export default function WalletPage() {
  const { user, convertInr } = useAuth();
  const { showToast } = useToast();

  const [detailsOpen, setDetailsOpen] = useState(true);
  const [convertPointsOpen, setConvertPointsOpen] = useState(false);
  const [convertInrOpen, setConvertInrOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [isConvertingInr, setIsConvertingInr] = useState(false);

  const points = user?.points ?? 0;
  const totalPointsEarned = user?.totalPointsEarned ?? points;
  const walletBalance = user?.walletBalance ?? 0;
  const pointsValueInr = points * 0.1; // 100 Pts = ₹10.00
  const totalBalance = walletBalance + pointsValueInr;

  const maxInrConvertible = Math.floor(walletBalance / INR_STEP) * INR_STEP;
  const ptsFromInr = maxInrConvertible * 10;

  const handleCopyUserId = async () => {
    if (!user?.username) return;
    try {
      await navigator.clipboard.writeText(user.username);
      showToast(`Copied "${user.username}" to clipboard.`, 'success');
    } catch (_err) {
      showToast(`User ID: ${user.username}`, 'info');
    }
  };

  const handleConvertInrToPoints = async () => {
    if (maxInrConvertible < INR_STEP) return;
    setIsConvertingInr(true);
    try {
      const data = await convertInr(maxInrConvertible);
      showToast(data.message || 'Converted INR to points!', 'success');
      setConvertInrOpen(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not convert wallet balance.'), 'error');
    } finally {
      setIsConvertingInr(false);
    }
  };

  return (
    <div className={styles.page}>
      <Link to="/feed" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to Feed
      </Link>

      {/* Blue Gradient Hero Balance Card */}
      <section className={styles.heroCard}>
        <div className={styles.heroTop}>
          <div className={styles.heroInfo}>
            <span className={styles.heroLabel}>
              Total Balance
              <Info size={14} aria-hidden="true" />
            </span>

            <button
              type="button"
              className={styles.userIdPill}
              onClick={handleCopyUserId}
              title="Copy User ID"
            >
              <span>User ID: {user?.username}</span>
              <Copy size={13} />
            </button>

            <div className={styles.heroAmount}>₹{totalBalance.toFixed(2)}</div>
            <span className={styles.heroSub}>INR Balance + Points Value</span>
          </div>

          <div className={styles.heroGraphic} aria-hidden="true">
            <Wallet size={36} strokeWidth={1.8} />
          </div>
        </div>

        <div className={styles.heroActions}>
          <button
            type="button"
            className={styles.heroWithdrawBtn}
            onClick={() => setWithdrawOpen(true)}
          >
            Withdraw
          </button>
          <Link to="/convert" className={styles.heroConvertBtn}>
            <ArrowLeftRight size={16} />
            Convert
          </Link>
        </div>
      </section>

      {/* Wallet Balance (INR) Card */}
      <section className={styles.card}>
        <div className={styles.rowBetween}>
          <div className={styles.cardLeft}>
            <span className={styles.greenIconCircle} aria-hidden="true">
              <Wallet size={22} />
            </span>
            <div className={styles.cardMeta}>
              <h2 className={styles.cardTitle}>Wallet Balance (INR)</h2>
              <span className={styles.withdrawableTag}>
                <ShieldCheck size={13} />
                Withdrawable
              </span>
              <div className={styles.walletValue}>₹{walletBalance.toFixed(2)}</div>
              <span className={styles.cardSub}>Available balance in your wallet</span>
            </div>
          </div>

          <button
            type="button"
            className={styles.withdrawGreenBtn}
            onClick={() => setWithdrawOpen(true)}
          >
            Withdraw Now
            <ChevronRight size={16} />
          </button>
        </div>

        <div className={styles.cardDivider} />

        <div className={styles.rowBetween}>
          <div className={styles.earningsPrompt}>
            <span className={styles.earningsTitle}>Want to see your total earnings?</span>
            <span className={styles.cardSub}>View full points & conversion history</span>
          </div>
          <Link to="/points" className={styles.outlineBtn}>
            View Details
            <ChevronRight size={15} />
          </Link>
        </div>
      </section>

      {/* Points Balance Card */}
      <section className={styles.pointsCard}>
        <div className={styles.cardLeft}>
          <span className={styles.goldIconCircle} aria-hidden="true">
            <Star size={24} fill="currentColor" />
          </span>
          <div className={styles.cardMeta}>
            <h2 className={styles.cardTitle}>Points Balance</h2>
            <div className={styles.pointsValueRow}>
              {points} <span className={styles.ptsUnit}>pts</span>
            </div>
            <span className={styles.approxPill}>≈ ₹{pointsValueInr.toFixed(2)}</span>
            <span className={styles.cardSub}>Points can be converted to INR</span>
          </div>
        </div>

        <div className={styles.pointsActions}>
          <Link to="/convert" className={styles.convertBlueBtn}>
            <ArrowLeftRight size={15} />
            Convert to INR
          </Link>
          <Link to="/earn" className={styles.outlineBtn}>
            <Gift size={15} />
            Earn More Points
          </Link>
        </div>
      </section>

      {/* More Wallet Details Accordion */}
      <section className={styles.card}>
        <button
          type="button"
          className={styles.accordionHeader}
          onClick={() => setDetailsOpen((prev) => !prev)}
          aria-expanded={detailsOpen}
        >
          <div>
            <h2 className={styles.accordionTitle}>More Wallet Details</h2>
            <p className={styles.cardSub}>Check and manage all your wallet information</p>
          </div>
          <ChevronDown
            size={20}
            className={`${styles.chevron} ${detailsOpen ? styles.chevronOpen : ''}`}
          />
        </button>

        {detailsOpen && (
          <div className={styles.detailList}>
            <div className={styles.detailRow}>
              <div className={styles.cardLeft}>
                <span className={`${styles.detailIcon} ${styles.amberIcon}`} aria-hidden="true">
                  <Star size={19} fill="currentColor" />
                </span>
                <div className={styles.cardMeta}>
                  <span className={styles.cardTitle}>Total Points (Lifetime)</span>
                  <span className={styles.cardSub}>All-time points you have earned</span>
                </div>
              </div>
              <div className={styles.detailRight}>
                <span className={styles.detailValueAmber}>{totalPointsEarned} pts</span>
                <Link to="/points" className={styles.outlineBtn}>
                  View
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>

            <div className={styles.detailRow}>
              <div className={styles.cardLeft}>
                <span className={`${styles.detailIcon} ${styles.cyanIcon}`} aria-hidden="true">
                  <ArrowLeftRight size={19} />
                </span>
                <div className={styles.cardMeta}>
                  <span className={styles.cardTitle}>Convert INR to Points</span>
                  <span className={styles.cardSub}>Exchange wallet balance for points</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.outlineBtn}
                onClick={() => setConvertInrOpen(true)}
              >
                Convert
                <ChevronRight size={14} />
              </button>
            </div>

            <div className={styles.detailRow}>
              <div className={styles.cardLeft}>
                <span className={`${styles.detailIcon} ${styles.roseIcon}`} aria-hidden="true">
                  <Ticket size={19} />
                </span>
                <div className={styles.cardMeta}>
                  <span className={styles.cardTitle}>Coupon / Giveaway</span>
                  <span className={styles.cardSub}>Redeem special codes for rewards</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.outlineBtn}
                onClick={() => setCouponOpen(true)}
              >
                Redeem
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Conversion Rate Info Strip */}
      <section className={styles.infoStrip}>
        <div className={styles.infoItem}>
          <RefreshCw size={20} className={styles.infoIcon} aria-hidden="true" />
          <div>
            <div className={styles.infoTitle}>Instant Conversion</div>
            <div className={styles.infoSub}>100 Points = ₹10.00 (₹0.10 / pt)</div>
          </div>
        </div>
        <div className={styles.infoItem}>
          <Clock size={20} className={styles.infoIcon} aria-hidden="true" />
          <div>
            <div className={styles.infoTitle}>Transparent Tracking</div>
            <div className={styles.infoSub}>Every conversion is logged in Points History</div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className={styles.servicesSection}>
        <h2 className={styles.servicesHeading}>Services</h2>
        <div className={styles.serviceCard}>
          <div className={styles.serviceLeft}>
            <span className={`${styles.detailIcon} ${styles.amberIcon}`} aria-hidden="true">
              <Ticket size={20} />
            </span>
            <span className={styles.serviceLabel}>Coupon / Giveaway</span>
          </div>
          <button
            type="button"
            className={styles.redeemOutlinePill}
            onClick={() => setCouponOpen(true)}
          >
            Redeem
          </button>
        </div>
      </section>

      {/* Points -> INR Conversion Modal (existing working modal) */}
      <WalletModal isOpen={convertPointsOpen} onClose={() => setConvertPointsOpen(false)} />

      {/* INR -> Points Conversion Modal */}
      <Modal
        isOpen={convertInrOpen}
        title="Convert INR to Points"
        onClose={() => setConvertInrOpen(false)}
        maxWidth="400px"
      >
        <div className={styles.modalBody}>
          <p>
            Exchange rate: <strong>₹10.00 = 100 Points</strong>. Current wallet balance:{' '}
            <strong>₹{walletBalance.toFixed(2)}</strong>.
          </p>
          <div className={styles.convertPreview}>
            {maxInrConvertible >= INR_STEP
              ? `Convert ₹${maxInrConvertible.toFixed(2)} into ${ptsFromInr} reward points.`
              : `You need at least ₹${INR_STEP}.00 in your wallet to convert back into points.`}
          </div>
          <Button
            variant="primary"
            fullWidth
            loading={isConvertingInr}
            disabled={maxInrConvertible < INR_STEP}
            onClick={handleConvertInrToPoints}
          >
            <ArrowLeftRight size={16} />
            {maxInrConvertible >= INR_STEP
              ? `Convert ₹${maxInrConvertible.toFixed(2)} → ${ptsFromInr} Pts`
              : 'Minimum ₹10.00 Required'}
          </Button>
        </div>
      </Modal>

      {/* Withdraw Info Modal (honest demo wallet status) */}
      <Modal
        isOpen={withdrawOpen}
        title="Withdraw Balance"
        onClose={() => setWithdrawOpen(false)}
        maxWidth="390px"
      >
        <div className={styles.modalBody}>
          <p>
            Your current wallet balance is <strong>₹{walletBalance.toFixed(2)}</strong>.
          </p>
          <p>
            PerkPost uses a demo reward wallet for this application. Real UPI / bank payouts are
            not connected, so no external withdrawal will be processed.
          </p>
          <Button variant="soft" fullWidth onClick={() => setWithdrawOpen(false)}>
            Got it
          </Button>
        </div>
      </Modal>

      {/* Coupon Info Modal */}
      <Modal
        isOpen={couponOpen}
        title="Coupon / Giveaway"
        onClose={() => setCouponOpen(false)}
        maxWidth="390px"
      >
        <div className={styles.modalBody}>
          <p>
            There are no active coupon or giveaway codes right now. Keep earning points by sharing
            posts, liking, and commenting!
          </p>
          <Button variant="soft" fullWidth onClick={() => setCouponOpen(false)}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  );
}
