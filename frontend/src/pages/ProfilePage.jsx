import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Loader2,
  Share2,
  Target,
  Wallet,
} from 'lucide-react';
import { fetchFullProfileRequest } from '../api/authApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import PostCard from '../components/post/PostCard';
import styles from './ProfilePage.module.css';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MILESTONE_STEP = 500;

export default function ProfilePage() {
  const { user, uploadAvatar, syncPoints } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('posts');
  const [profileData, setProfileData] = useState({
    user: user,
    stats: { postsCount: 0, likedCount: 0, commentedCount: 0 },
    myPosts: [],
    likedPosts: [],
    commentedPosts: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const fileInputRef = useRef(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchFullProfileRequest();
      setProfileData({
        user: data.user,
        stats: data.stats,
        myPosts: data.myPosts || [],
        likedPosts: data.likedPosts || [],
        commentedPosts: data.commentedPosts || [],
      });
      if (typeof data.user?.points === 'number') {
        syncPoints(data.user.points);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load profile.'));
    } finally {
      setIsLoading(false);
    }
  }, [syncPoints]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleAvatarChange = async (event) => {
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

    setIsUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      showToast('Profile photo updated!', 'success');
      loadProfile();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not upload profile photo.'), 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleShareProfile = async () => {
    const shareText = `Check out @${displayUser?.username} on PerkPost`;
    try {
      await navigator.clipboard.writeText(`${shareText} — ${window.location.href}`);
      showToast('Profile link copied!', 'success');
    } catch (_err) {
      showToast(shareText, 'info');
    }
  };

  const updatePostInLists = (updatedPost) => {
    const patchList = (list) =>
      list.map((item) => (item._id === updatedPost._id ? updatedPost : item));

    setProfileData((prev) => {
      const nextMy = patchList(prev.myPosts);
      const wasInLiked = prev.likedPosts.some((item) => item._id === updatedPost._id);
      const nextLiked = updatedPost.isLikedByMe
        ? wasInLiked
          ? patchList(prev.likedPosts)
          : [updatedPost, ...prev.likedPosts]
        : prev.likedPosts.filter((item) => item._id !== updatedPost._id);

      const userCommented =
        user && updatedPost.comments?.some((c) => c.userId === user._id);
      const wasInCommented = prev.commentedPosts.some((item) => item._id === updatedPost._id);
      const nextCommented = userCommented
        ? wasInCommented
          ? patchList(prev.commentedPosts)
          : [updatedPost, ...prev.commentedPosts]
        : prev.commentedPosts.filter((item) => item._id !== updatedPost._id);

      return {
        ...prev,
        myPosts: nextMy,
        likedPosts: nextLiked,
        commentedPosts: nextCommented,
        stats: {
          postsCount: nextMy.length,
          likedCount: nextLiked.length,
          commentedCount: nextCommented.length,
        },
      };
    });
  };

  const removePostFromLists = (deletedId) => {
    setProfileData((prev) => {
      const nextMy = prev.myPosts.filter((item) => item._id !== deletedId);
      const nextLiked = prev.likedPosts.filter((item) => item._id !== deletedId);
      const nextCommented = prev.commentedPosts.filter((item) => item._id !== deletedId);
      return {
        ...prev,
        myPosts: nextMy,
        likedPosts: nextLiked,
        commentedPosts: nextCommented,
        stats: {
          postsCount: nextMy.length,
          likedCount: nextLiked.length,
          commentedCount: nextCommented.length,
        },
      };
    });
  };

  const displayUser = profileData.user || user;
  const totalEarned = displayUser?.totalPointsEarned ?? displayUser?.points ?? 0;
  const nextMilestone = Math.max(MILESTONE_STEP, Math.ceil((totalEarned + 1) / MILESTONE_STEP) * MILESTONE_STEP);
  const milestonePercent = Math.min(100, Math.round((totalEarned / nextMilestone) * 100));

  const joinedLabel = displayUser?.createdAt
    ? new Date(displayUser.createdAt).toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric',
      })
    : '';

  const visiblePosts =
    activeTab === 'posts'
      ? profileData.myPosts
      : activeTab === 'liked'
        ? profileData.likedPosts
        : profileData.commentedPosts;

  if (isLoading) {
    return (
      <div className={styles.centerState}>
        <Loader2 size={24} className="spin" />
        <span>Loading profile...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.emptyCard}>
        <p>{error}</p>
        <div style={{ marginTop: 12 }}>
          <Button variant="soft" size="sm" onClick={loadProfile}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Link to="/feed" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to Feed
      </Link>

      <section className={styles.profileCard}>
        <div className={styles.cover}>
          <button
            type="button"
            className={styles.shareBtn}
            onClick={handleShareProfile}
            aria-label="Share profile"
            title="Share profile"
          >
            <Share2 size={17} />
          </button>
        </div>

        <div className={styles.profileContent}>
          <div className={styles.avatarRow}>
            <div className={styles.avatarWrap}>
              <Avatar
                username={displayUser?.username || '?'}
                color={displayUser?.avatarColor || '#1D6BFF'}
                imageUrl={displayUser?.avatarUrl || null}
                size="lg"
                className={styles.bigAvatar}
              />
              <button
                type="button"
                className={styles.cameraBadge}
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                aria-label="Upload profile photo"
                title="Upload profile photo"
              >
                {isUploadingAvatar ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <Camera size={15} />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarChange}
                className={styles.hiddenInput}
              />
            </div>

            <Link to="/wallet" className={styles.actionPill}>
              <Wallet size={15} />
              My Wallet
            </Link>
          </div>

          <div className={styles.infoGrid}>
            <div className={styles.identity}>
              <h1 className={styles.displayName}>{displayUser?.username}</h1>
              <span className={styles.handle}>@{displayUser?.username}</span>
              {joinedLabel && (
                <span className={styles.joinedRow}>
                  <Calendar size={14} />
                  Joined {joinedLabel}
                </span>
              )}
            </div>

            <div className={styles.rightStats}>
              <div className={styles.metricBox}>
                <span className={styles.metricLabel}>Earned Points</span>
                <span className={styles.metricValue}>{totalEarned}</span>
              </div>
              <div className={styles.metricBox}>
                <span className={styles.metricLabel}>Total Posts</span>
                <span className={styles.metricValue}>{profileData.stats.postsCount}</span>
              </div>
            </div>
          </div>

          <div className={styles.countersRow}>
            <div className={styles.counterItem}>
              <span className={styles.counterNum}>{displayUser?.followingCount ?? 0}</span>
              <span className={styles.counterLabel}>Following</span>
            </div>
            <div className={styles.counterDivider} />
            <div className={styles.counterItem}>
              <span className={styles.counterNum}>{displayUser?.followersCount ?? 0}</span>
              <span className={styles.counterLabel}>Followers</span>
            </div>
            <div className={styles.counterDivider} />
            <div className={styles.counterItem}>
              <span className={styles.counterNum}>{profileData.stats.postsCount}</span>
              <span className={styles.counterLabel}>Posts</span>
            </div>
          </div>

          <div className={styles.milestoneWrap}>
            <div className={styles.milestoneHeader}>
              <span className={styles.milestoneTitle}>
                Points Milestone
                <Target size={15} className={styles.milestoneIcon} />
              </span>
              <span className={styles.milestoneTarget}>
                {totalEarned} / {nextMilestone}{' '}
                <span className={styles.milestonePct}>({milestonePercent}%)</span>
              </span>
            </div>
            <div className={styles.progressTrack} role="progressbar" aria-valuenow={milestonePercent} aria-valuemin={0} aria-valuemax={100}>
              <div
                className={styles.progressFill}
                style={{ width: `${milestonePercent}%` }}
              />
            </div>
          </div>

          <div className={styles.tabsBar} role="tablist" aria-label="Profile tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'posts'}
              className={`${styles.tabBtn} ${activeTab === 'posts' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('posts')}
            >
              My Posts ({profileData.stats.postsCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'liked'}
              className={`${styles.tabBtn} ${activeTab === 'liked' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('liked')}
            >
              Liked ({profileData.stats.likedCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'commented'}
              className={`${styles.tabBtn} ${activeTab === 'commented' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('commented')}
            >
              Commented ({profileData.stats.commentedCount})
            </button>
          </div>
        </div>
      </section>

      {visiblePosts.length === 0 ? (
        <div className={styles.emptyCard}>
          {activeTab === 'posts'
            ? 'No posts yet.'
            : activeTab === 'liked'
              ? 'You have not liked any posts yet.'
              : 'You have not commented on any posts yet.'}
        </div>
      ) : (
        <div className={styles.postsList}>
          {visiblePosts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onPostUpdated={updatePostInLists}
              onPostDeleted={removePostFromLists}
            />
          ))}
        </div>
      )}
    </div>
  );
}
