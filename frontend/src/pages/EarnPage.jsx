import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart2,
  Camera,
  CheckSquare,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Megaphone,
  MessageSquare,
  PenSquare,
  Share2,
  Ticket,
  Trophy,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import styles from './EarnPage.module.css';

const QUICK_ACTIONS = [
  { label: 'Post', sub: '+100 daily', to: '/feed', icon: PenSquare, color: '#e11d48' },
  { label: 'Avatar', sub: '+25 pts', to: '/profile', icon: Camera, color: '#0d9488' },
  { label: 'History', sub: 'Points log', to: '/points', icon: Trophy, color: '#f59e0b' },
  { label: 'Wallet', sub: 'INR balance', to: '/wallet', icon: Wallet, color: '#16a34a' },
  { label: 'Convert', sub: 'Slabs', to: '/convert', icon: ArrowLeftRight, color: '#6d28d9' },
];

const FILTER_TABS = [
  { id: 'all', label: 'All', icon: Zap },
  { id: 'social', label: 'Social', icon: Heart },
  { id: 'profile', label: 'Profile & Streaks', icon: CheckSquare },
  { id: 'community', label: 'Coming Soon', icon: Trophy },
];

const SECTIONS = [
  {
    id: 'social',
    title: 'Social Posts & Activities',
    titleClass: 'titlePink',
    icon: Heart,
    items: [
      {
        title: 'First Post of the Day',
        desc: 'Publish a text, photo, or poll post once each day to earn the big daily bonus.',
        reward: '+100 Points / day',
        actionLabel: 'Post Now',
        to: '/feed',
        color: 'pink',
        icon: PenSquare,
        howItWorks:
          'Publish your first post of the calendar day (UTC) from the main feed. +100 Points are added instantly to your account and logged in Point History.',
      },
      {
        title: 'Additional Social Posts',
        desc: 'Keep sharing thoughts, photos, and updates with the PerkPost community.',
        reward: '+10 Points / post',
        actionLabel: 'Create Post',
        to: '/feed',
        color: 'blue',
        icon: MessageSquare,
        howItWorks:
          'Every additional post after your first daily post automatically rewards +10 Points.',
      },
      {
        title: 'Like & Comment Activity',
        desc: 'Support posts you enjoy with likes and thoughtful comments to earn instant rewards.',
        reward: '+5 Points each',
        actionLabel: 'Engage Now',
        to: '/feed',
        color: 'pink',
        icon: Heart,
        howItWorks:
          'Liking a post awards +5 Points (removed if unliked). Adding a comment awards +5 Points (removed if deleted). Up to 15 actions count toward your daily rewards progress bar.',
      },
      {
        title: 'Promotional Posts',
        desc: 'Share your app, website, or offer using the Promotions composer tab.',
        reward: 'Counts as Post',
        actionLabel: 'Promote',
        to: '/feed',
        color: 'orange',
        icon: Megaphone,
        howItWorks:
          'Switch to the Promotions tab inside Create Post on the feed, fill in your app title, description, safe https:// link, and category to feature it cleanly.',
      },
      {
        title: 'Create Community Polls',
        desc: 'Ask questions with up to 6 choices and let members vote live.',
        reward: 'Counts as Post',
        actionLabel: 'Ask Poll',
        to: '/feed',
        color: 'purple',
        icon: BarChart2,
        howItWorks:
          'Click the Poll icon beside Add Photo in the feed composer to create a 24h, 3-day, or 7-day poll.',
      },
      {
        title: 'Share Posts',
        desc: 'Copy links or use your device share sheet to share great posts with friends.',
        reward: 'Boosts Reach',
        actionLabel: 'Explore Feed',
        to: '/feed',
        color: 'blue',
        icon: Share2,
        howItWorks:
          'Tap the Share button on any post card to share it. Shared posts rise in the Most Shared feed filter tab.',
      },
    ],
  },
  {
    id: 'profile',
    title: 'Profile & Daily Milestones',
    titleClass: 'titleGreen',
    icon: CheckSquare,
    items: [
      {
        title: 'Upload Profile Photo',
        desc: 'Replace your default initials avatar with a profile picture to unlock a bonus.',
        reward: '+25 Points (one-time)',
        actionLabel: 'Upload Photo',
        to: '/profile',
        color: 'teal',
        icon: Camera,
        howItWorks:
          'Go to your Profile page and click the blue Camera badge on your avatar (or open the header avatar menu). Uploading your first photo awards +25 Points once.',
      },
      {
        title: 'Daily Streak Rewards',
        desc: 'Stay active each day by posting, liking, or commenting to grow your streak.',
        reward: 'Live Streak Counter',
        actionLabel: 'Check Streak',
        to: '/feed',
        color: 'orange',
        icon: Flame,
        howItWorks:
          'Your Daily Rewards card tracks consecutive active UTC days based on your real Point History.',
      },
      {
        title: 'Welcome Registration Bonus',
        desc: 'Every new PerkPost account starts with starter points ready to grow.',
        reward: '+50 Points',
        actionLabel: 'View History',
        to: '/points',
        color: 'green',
        icon: Gift,
        howItWorks:
          'Automatically credited on account signup and recorded under the "register" badge inside Points History.',
      },
      {
        title: 'Followers Milestone',
        desc: 'Grow your audience as people tap Follow on your posts.',
        reward: 'Track on Profile',
        actionLabel: 'My Profile',
        to: '/profile',
        color: 'purple',
        icon: Users,
        howItWorks:
          'Every time another member taps Follow on one of your posts, your real Followers count updates on your Profile page.',
      },
    ],
  },
  {
    id: 'community',
    title: 'Upcoming Features',
    titleClass: 'titlePurple',
    icon: Trophy,
    items: [
      {
        title: 'Main Leaderboard',
        desc: 'Compete on live rankings based on total points earned.',
        reward: 'Live Rankings',
        actionLabel: 'View Rankings',
        to: '/leaderboard',
        color: 'purple',
        icon: Trophy,
        howItWorks:
          'Earn points through posts, likes, comments, and profile bonuses to climb the live leaderboard!',
      },
      {
        title: 'Daily Quiz',
        desc: 'Play quick trivia quizzes to earn bonus points.',
        reward: 'Coming Soon',
        actionLabel: 'Coming Soon',
        disabled: true,
        color: 'blue',
        icon: HelpCircle,
        howItWorks:
          'Interactive quizzes are not enabled yet. Keep earning through posts, likes, comments, and profile bonuses!',
      },
      {
        title: 'Referral Rewards',
        desc: 'Invite friends with a personal link once referral tracking launches.',
        reward: 'Coming Soon',
        actionLabel: 'Coming Soon',
        disabled: true,
        color: 'orange',
        icon: Users,
        howItWorks:
          'Referral rewards are planned for a future update.',
      },
      {
        title: 'Coupons & Surprise Rewards',
        desc: 'Redeem promotional coupon codes when campaigns go live.',
        reward: 'Coming Soon',
        actionLabel: 'Coming Soon',
        disabled: true,
        color: 'green',
        icon: Ticket,
        howItWorks:
          'No active promo codes exist yet. When available, they will be redeemable from the Wallet page.',
      },
    ],
  },
];

export default function EarnPage() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeGuide, setActiveGuide] = useState(null);

  const visibleSections =
    activeFilter === 'all'
      ? SECTIONS
      : SECTIONS.filter((section) => section.id === activeFilter);

  return (
    <div className={styles.page}>
      <Link to="/points" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to Points
      </Link>

      <h1 className={styles.heading}>More Ways to Earn</h1>

      {/* Quick Actions */}
      <section className={styles.quickCard}>
        <div className={styles.sectionHeader}>
          <h2 className={`${styles.sectionTitleGroup} ${styles.titlePurple}`}>
            <Zap size={19} fill="currentColor" />
            Quick Actions
          </h2>
        </div>

        <div className={styles.quickRow}>
          {QUICK_ACTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.to} className={styles.quickTile}>
                <span
                  className={styles.quickIconCircle}
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                >
                  <Icon size={22} />
                </span>
                <span className={styles.quickLabel}>{item.label}</span>
                <span className={styles.quickSub} style={{ color: item.color }}>
                  {item.sub}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Filter Pills */}
      <div className={styles.filterScroller} role="tablist" aria-label="Earn categories">
        {FILTER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.id)}
              className={`${styles.filterPill} ${isActive ? styles.filterActive : ''}`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sections */}
      {visibleSections.map((section) => {
        const SectionIcon = section.icon;
        return (
          <section key={section.id} className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <h2 className={`${styles.sectionTitleGroup} ${styles[section.titleClass]}`}>
                <SectionIcon size={20} />
                <span>{section.title}</span>
              </h2>
            </div>

            <div className={styles.grid}>
              {section.items.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <article key={item.title} className={styles.itemCard}>
                    <span
                      className={`${styles.itemIconWrap} ${styles[`accent_${item.color}`]}`}
                      aria-hidden="true"
                    >
                      <ItemIcon size={22} />
                    </span>
                    <h3 className={styles.itemTitle}>{item.title}</h3>
                    <p className={styles.itemDesc}>{item.desc}</p>
                    <span className={`${styles.itemReward} ${styles[`text_${item.color}`]}`}>
                      {item.reward}
                    </span>

                    <div className={styles.cardActions}>
                      {item.disabled ? (
                        <button type="button" disabled className={styles.primaryBtn}>
                          {item.actionLabel}
                        </button>
                      ) : (
                        <Link
                          to={item.to}
                          className={`${styles.primaryBtn} ${styles[`accent_${item.color}`]}`}
                        >
                          {item.actionLabel}
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveGuide(item)}
                        className={`${styles.outlineBtn} ${styles[`border_${item.color}`]}`}
                      >
                        How it Works?
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* How it Works Modal */}
      <Modal
        isOpen={Boolean(activeGuide)}
        title={activeGuide?.title || ''}
        onClose={() => setActiveGuide(null)}
        maxWidth="400px"
      >
        {activeGuide && (
          <div className={styles.modalBody}>
            <div className={styles.modalHighlight}>{activeGuide.reward}</div>
            <p>{activeGuide.howItWorks}</p>
            <Button variant="soft" fullWidth onClick={() => setActiveGuide(null)}>
              Got it
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
