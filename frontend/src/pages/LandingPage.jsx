import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  ImagePlus,
  MessageCircle,
  Moon,
  Share2,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import styles from './LandingPage.module.css';

function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

const FEATURES = [
  {
    icon: ImagePlus,
    iconClass: 'iconBlue',
    title: 'Posts, Photos, Polls & Promos',
    desc: 'Share text, images, live community polls, and promotions from one clean composer.',
  },
  {
    icon: Heart,
    iconClass: 'iconRose',
    title: 'Instant Engagement',
    desc: 'Like, comment, share, and follow creators with smooth, optimistic UI updates.',
  },
  {
    icon: Star,
    iconClass: 'iconAmber',
    title: 'Daily Points & Wallet Slabs',
    desc: 'Earn points for daily posts, likes, and comments, then convert through tiered INR slabs.',
  },
  {
    icon: Moon,
    iconClass: 'iconPurple',
    title: 'Light & Dark Mode',
    desc: 'Responsive mobile-first layout built with clean CSS Modules and instant theme switching.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Create your account',
    desc: 'Sign up in seconds and receive +50 starter reward points right away.',
  },
  {
    num: '02',
    title: 'Post, poll & engage',
    desc: 'Earn +100 points on your first post of the day and +5 for every like or comment.',
  },
  {
    num: '03',
    title: 'Track & convert rewards',
    desc: 'Check your live streak, full points history, and convert points inside your wallet.',
  },
];

export default function LandingPage() {
  const [featuresRef, featuresVisible] = useReveal();
  const [stepsRef, stepsVisible] = useReveal();
  const [ctaRef, ctaVisible] = useReveal();

  return (
    <div className={styles.page}>
      {/* Ambient Floating Background */}
      <div className={styles.bgLayer} aria-hidden="true">
        <span className={`${styles.orb} ${styles.orbOne}`} />
        <span className={`${styles.orb} ${styles.orbTwo}`} />
        <span className={`${styles.orb} ${styles.orbThree}`} />

        <span className={`${styles.bgChip} ${styles.chipOne}`}>
          <Heart size={18} />
        </span>
        <span className={`${styles.bgChip} ${styles.chipTwo}`}>
          <Star size={18} />
        </span>
        <span className={`${styles.bgChip} ${styles.chipThree}`}>
          <MessageCircle size={18} />
        </span>
        <span className={`${styles.bgChip} ${styles.chipFour}`}>
          <Sparkles size={18} />
        </span>
      </div>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>
            <Sparkles size={14} />
            Modern Social Feed & Rewards
          </span>

          <h1 className={styles.heroTitle}>
            Share Moments. <span className={styles.heroAccent}>Spark Conversations.</span> Earn
            Rewards.
          </h1>

          <p className={styles.heroSubtitle}>
            PerkPost is a clean, fast social community where you can share posts, photos, polls,
            and promotions — connect with people, and earn reward points as you engage.
          </p>

          <div className={styles.heroCtas}>
            <Link to="/feed" className={styles.primaryCta}>
              <span>Get Started</span>
              <ArrowRight size={18} />
            </Link>
            <Link to="/signup" className={styles.secondaryCta}>
              Create Free Account
            </Link>
          </div>

          <div className={styles.trustRow}>
            <span className={styles.trustItem}>
              <CheckCircle2 size={15} className={styles.trustCheck} />
              Public feed, no wait
            </span>
            <span className={styles.trustItem}>
              <CheckCircle2 size={15} className={styles.trustCheck} />
              +50 welcome points
            </span>
            <span className={styles.trustItem}>
              <CheckCircle2 size={15} className={styles.trustCheck} />
              Mobile & desktop ready
            </span>
          </div>
        </div>

        {/* Clean Product Preview Mockup */}
        <div className={styles.heroVisual} aria-hidden="true">
          <div className={styles.visualGlow} />

          <div className={styles.mockCard}>
            <div className={styles.mockHeader}>
              <div className={styles.mockAuthor}>
                <span className={styles.mockAvatar}>PP</span>
                <div>
                  <div className={styles.mockName}>@pulse_creator</div>
                  <div className={styles.mockTime}>Just now · Community Poll</div>
                </div>
              </div>
              <span className={styles.mockFollowPill}>Follow</span>
            </div>

            <p className={styles.mockBody}>
              What do you enjoy sharing most on PerkPost? Vote below and join the conversation!
            </p>

            <div className={styles.mockPoll}>
              <div className={styles.mockPollBar}>
                <span className={styles.mockPollFill} style={{ width: '64%' }} />
                <span>Photos & Stories</span>
                <span className={styles.mockPollPct}>64%</span>
              </div>
              <div className={styles.mockPollBar}>
                <span className={styles.mockPollFill} style={{ width: '36%' }} />
                <span>Ideas & Quick Polls</span>
                <span className={styles.mockPollPct}>36%</span>
              </div>
            </div>

            <div className={styles.mockActions}>
              <span className={`${styles.mockActionItem} ${styles.mockLike}`}>
                <Heart size={15} fill="currentColor" />
                24
              </span>
              <span className={styles.mockActionItem}>
                <MessageCircle size={15} />
                8
              </span>
              <span className={styles.mockActionItem}>
                <Share2 size={15} />
                5
              </span>
            </div>
          </div>

          <div className={styles.floatingBadge}>
            <Star size={15} fill="currentColor" className={styles.floatingStar} />
            <span>+100 Daily Post</span>
          </div>

          <div className={styles.floatingWallet}>
            <Wallet size={15} />
            <span>500 Pts → ₹50.00</span>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section
        ref={featuresRef}
        className={`${styles.reveal} ${featuresVisible ? styles.revealVisible : ''}`}
      >
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Everything you need in one clean feed</h2>
          <p className={styles.sectionSub}>
            Designed for clarity, quick interactions, and smooth performance on every screen size.
          </p>
        </div>

        <div className={styles.featuresGrid}>
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className={styles.featureCard}>
                <span className={`${styles.featureIcon} ${styles[item.iconClass]}`}>
                  <Icon size={21} />
                </span>
                <h3 className={styles.featureTitle}>{item.title}</h3>
                <p className={styles.featureDesc}>{item.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        ref={stepsRef}
        className={`${styles.reveal} ${stepsVisible ? styles.revealVisible : ''}`}
      >
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>How PerkPost works</h2>
          <p className={styles.sectionSub}>
            Start exploring right away, or sign up in seconds to publish and collect daily rewards.
          </p>
        </div>

        <div className={styles.stepsGrid}>
          {STEPS.map((step) => (
            <article key={step.num} className={styles.stepCard}>
              <span className={styles.stepNumber}>Step {step.num}</span>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepDesc}>{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Final Call to Action */}
      <section
        ref={ctaRef}
        className={`${styles.ctaBand} ${styles.reveal} ${ctaVisible ? styles.revealVisible : ''}`}
      >
        <h2 className={styles.ctaTitle}>Ready to jump into the conversation?</h2>
        <p className={styles.ctaSub}>
          Browse the live public feed instantly or create an account to post, vote, follow, and earn
          daily points.
        </p>
        <div className={styles.ctaActions}>
          <Link to="/feed" className={styles.ctaWhiteBtn}>
            <span>Get Started</span>
            <ArrowRight size={17} />
          </Link>
          <Link to="/signup" className={styles.ctaGhostBtn}>
            Sign up Free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} PerkPost · Built with React, Express & MongoDB</span>
        <div className={styles.footerLinks}>
          <Link to="/feed">Explore Feed</Link>
          <Link to="/login">Log in</Link>
          <Link to="/signup">Sign up</Link>
        </div>
      </footer>
    </div>
  );
}
