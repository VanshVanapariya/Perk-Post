import { useState } from 'react';
import { ArrowRightLeft, Star, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/axios';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import styles from './WalletModal.module.css';

const MIN_CONVERT = 100;

export default function WalletModal({ isOpen, onClose }) {
  const { user, convertPoints } = useAuth();
  const { showToast } = useToast();
  const [isConverting, setIsConverting] = useState(false);

  const points = user?.points ?? 0;
  const walletBalance = user?.walletBalance ?? 0;
  const maxConvertible = Math.floor(points / MIN_CONVERT) * MIN_CONVERT;
  const rupeePreview = (maxConvertible / 10).toFixed(2);

  const handleConvert = async () => {
    if (maxConvertible < MIN_CONVERT) return;
    setIsConverting(true);
    try {
      const data = await convertPoints(maxConvertible);
      showToast(data.message || 'Points converted to wallet!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not convert points.'), 'error');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} title="Points & Wallet" onClose={onClose} maxWidth="420px">
      <div className={styles.container}>
        <div className={styles.balanceGrid}>
          <div className={`${styles.statCard} ${styles.pointsCard}`}>
            <span className={styles.statLabel}>
              <Star size={15} fill="currentColor" className={styles.starColor} />
              Reward Points
            </span>
            <span className={styles.statValue}>{points}</span>
          </div>

          <div className={`${styles.statCard} ${styles.walletCard}`}>
            <span className={styles.statLabel}>
              <Wallet size={15} className={styles.walletColor} />
              Wallet Balance
            </span>
            <span className={styles.statValue}>₹{walletBalance.toFixed(2)}</span>
          </div>
        </div>

        <div className={styles.convertBox}>
          <h3 className={styles.sectionTitle}>Convert Points to Wallet</h3>
          <p className={styles.convertHint}>
            Exchange rate: <strong>100 Pts = ₹10.00</strong>.{' '}
            {maxConvertible >= MIN_CONVERT
              ? `You can convert ${maxConvertible} pts into ₹${rupeePreview} right now.`
              : `Earn ${MIN_CONVERT - points} more points to unlock your next conversion.`}
          </p>
          <Button
            variant="primary"
            fullWidth
            loading={isConverting}
            disabled={maxConvertible < MIN_CONVERT}
            onClick={handleConvert}
          >
            <ArrowRightLeft size={16} />
            {maxConvertible >= MIN_CONVERT
              ? `Convert ${maxConvertible} Pts → ₹${rupeePreview}`
              : 'Minimum 100 Pts Required'}
          </Button>
        </div>

        <div className={styles.rules}>
          <h3 className={styles.sectionTitle}>How to Earn Points</h3>
          <div className={styles.ruleRow}>
            <span>Welcome Bonus (on signup)</span>
            <span className={styles.ruleBadge}>+50 Pts</span>
          </div>
          <div className={styles.ruleRow}>
            <span>First Post of the Day</span>
            <span className={styles.ruleBadge}>+100 Pts</span>
          </div>
          <div className={styles.ruleRow}>
            <span>Additional Posts</span>
            <span className={styles.ruleBadge}>+10 Pts</span>
          </div>
          <div className={styles.ruleRow}>
            <span>Like a Post</span>
            <span className={styles.ruleBadge}>+5 Pts</span>
          </div>
          <div className={styles.ruleRow}>
            <span>Comment on a Post</span>
            <span className={styles.ruleBadge}>+5 Pts</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
