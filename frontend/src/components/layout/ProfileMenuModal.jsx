import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { fetchPointsHistoryRequest } from '../../api/authApi';
import { useToast } from '../../context/ToastContext';
import { formatCompactTime } from '../../utils/formatDate';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import styles from './ProfileMenuModal.module.css';

const FAQ_ITEMS = [
  {
    q: 'How do I earn PerkPost points?',
    a: 'You receive +50 points on signup, +100 for your first post of the day (+10 for extra posts), +5 when liking a post, and +5 when commenting.',
  },
  {
    q: 'How does the Wallet conversion work?',
    a: 'Every 100 points convert to ₹10.00 in your demo wallet balance (and you can convert ₹10.00 back into 100 points anytime).',
  },
  {
    q: 'Can I upload text-only or image-only posts?',
    a: 'Yes! You can publish text only, an image only, or both together. Supported formats: JPEG, PNG, WebP, and GIF up to 5 MB.',
  },
  {
    q: 'How do I change my profile photo?',
    a: 'Open the profile menu from the top-right circular avatar and choose Upload / Change Profile Photo. Removing it reverts to your initials.',
  },
];

const MODAL_TITLES = {
  notifications: 'Notifications',
  support: 'Help & Support',
  feedback: 'Send Feedback',
  faq: 'Frequently Asked Questions',
  about: 'About PerkPost',
};

export default function ProfileMenuModal({ activeType, onClose }) {
  const { showToast } = useToast();
  const [recentActivity, setRecentActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  useEffect(() => {
    if (activeType !== 'notifications') return undefined;

    let active = true;
    setLoadingActivity(true);
    fetchPointsHistoryRequest('all')
      .then((data) => {
        if (active) setRecentActivity((data.history || []).slice(0, 8));
      })
      .catch(() => {
        if (active) setRecentActivity([]);
      })
      .finally(() => {
        if (active) setLoadingActivity(false);
      });

    return () => {
      active = false;
    };
  }, [activeType]);

  const handleFeedbackSubmit = (event) => {
    event.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackText('');
    showToast('Thanks for your feedback!', 'success');
    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(activeType)}
      title={MODAL_TITLES[activeType] || ''}
      onClose={onClose}
      maxWidth="420px"
    >
      <div className={styles.body}>
        {activeType === 'notifications' && (
          loadingActivity ? (
            <div className={styles.centerState}>
              <Loader2 size={20} className="spin" />
              <span>Loading activity...</span>
            </div>
          ) : recentActivity.length === 0 ? (
            <p>No recent activity notifications yet. Start posting, liking, or commenting!</p>
          ) : (
            recentActivity.map((item, idx) => (
              <div key={`${item.type}-${item.createdAt}-${idx}`} className={styles.itemCard}>
                <div className={styles.itemHeader}>
                  <span className={styles.itemTitle}>{item.label}</span>
                  <span className={item.amount >= 0 ? styles.positive : styles.negative}>
                    {item.amount >= 0 ? `+${item.amount}` : item.amount} Pts
                  </span>
                </div>
                <span className={styles.itemSub}>
                  {item.type} · {formatCompactTime(item.createdAt)}
                </span>
              </div>
            ))
          )
        )}

        {activeType === 'support' && (
          <>
            <div className={styles.itemCard}>
              <span className={styles.itemTitle}>Need help with PerkPost?</span>
              <span className={styles.itemSub}>
                Check the FAQ for quick answers on points, wallet conversions, and image uploads.
              </span>
            </div>
            <div className={styles.itemCard}>
              <span className={styles.itemTitle}>Account & Media Issues</span>
              <span className={styles.itemSub}>
                Make sure your post images are under 5 MB (JPEG, PNG, WebP, or GIF) and your
                Cloudinary environment keys are configured.
              </span>
            </div>
            <Button variant="soft" fullWidth onClick={onClose}>
              Close
            </Button>
          </>
        )}

        {activeType === 'feedback' && (
          <form onSubmit={handleFeedbackSubmit} className={styles.body}>
            <p>Have an idea or spotted an issue? Share a quick note with us.</p>
            <textarea
              value={feedbackText}
              onChange={(event) => setFeedbackText(event.target.value)}
              placeholder="Write your feedback here..."
              className={styles.feedbackTextarea}
              maxLength={500}
            />
            <Button type="submit" variant="primary" fullWidth disabled={!feedbackText.trim()}>
              Submit Feedback
            </Button>
          </form>
        )}

        {activeType === 'faq' &&
          FAQ_ITEMS.map((item) => (
            <div key={item.q} className={styles.itemCard}>
              <span className={styles.itemTitle}>{item.q}</span>
              <span className={styles.itemSub}>{item.a}</span>
            </div>
          ))}

        {activeType === 'about' && (
          <>
            <div className={styles.itemCard}>
              <span className={styles.itemTitle}>PerkPost</span>
              <span className={styles.itemSub}>
                A clean, modern mini social post web application built with React, Vite, CSS
                Modules, Express, and MongoDB (strictly 2 collections: users & posts).
              </span>
            </div>
            <p>
              Share text or photo posts, explore filtered feeds, like & comment in real time, track
              your points history, and manage your demo wallet balance.
            </p>
            <Button variant="soft" fullWidth onClick={onClose}>
              Close
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
