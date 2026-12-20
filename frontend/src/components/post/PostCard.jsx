import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Flag,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  addCommentRequest,
  deleteCommentRequest,
  deletePostRequest,
  likePostRequest,
  reportPostRequest,
  sharePostRequest,
  unlikePostRequest,
  updatePostRequest,
  votePollRequest,
} from '../../api/postApi';
import { getApiErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatPostTimestamp } from '../../utils/formatDate';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import CommentSection from './CommentSection';
import LikesModal from './LikesModal';
import ImageLightbox from './ImageLightbox';
import ReportPostModal from './ReportPostModal';
import styles from './PostCard.module.css';

export default function PostCard({ post, onPostUpdated, onPostDeleted, onRequireAuth }) {
  const { user, isAuthenticated, syncPoints, followUser, unfollowUser } = useAuth();
  const { showToast } = useToast();

  const [showComments, setShowComments] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editText, setEditText] = useState('');
  const [editPromo, setEditPromo] = useState(null);
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [isLiking, setIsLiking] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    if (!showMoreMenu) return undefined;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMoreMenu(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setShowMoreMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showMoreMenu]);

  const isOwner = isAuthenticated && user && post.author?.userId === user._id;
  const isFollowingAuthor = Boolean(
    isAuthenticated &&
      user &&
      Array.isArray(user.following) &&
      post.author?.userId &&
      user.following.includes(post.author.userId)
  );
  const isPoll = post.postType === 'poll' && Boolean(post.poll);
  const isPromo = post.postType === 'promotion' && Boolean(post.promotion);

  const handleToggleFollow = async () => {
    if (!isAuthenticated || !user) {
      if (onRequireAuth) onRequireAuth('follow users');
      return;
    }
    if (isFollowBusy || isOwner || !post.author?.userId) return;

    setIsFollowBusy(true);
    try {
      if (isFollowingAuthor) {
        await unfollowUser(post.author.userId);
        showToast(`Unfollowed @${post.author.username}.`, 'info');
      } else {
        await followUser(post.author.userId);
        showToast(`Following @${post.author.username}!`, 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update follow status.'), 'error');
    } finally {
      setIsFollowBusy(false);
    }
  };

  const handleSubmitReport = async (reason) => {
    setIsReporting(true);
    try {
      const data = await reportPostRequest(post._id, reason);
      setShowReportModal(false);
      showToast(data.message || 'Report submitted.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit report.'), 'error');
    } finally {
      setIsReporting(false);
    }
  };

  const handleVote = async (optionId) => {
    if (!isAuthenticated || !user) {
      if (onRequireAuth) onRequireAuth('vote on polls');
      return;
    }
    if (isVoting || post.poll?.userVotedOptionId || post.poll?.isExpired) return;

    setIsVoting(true);
    try {
      const data = await votePollRequest(post._id, optionId);
      onPostUpdated(data.post);
      showToast('Vote recorded!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit your vote.'), 'error');
    } finally {
      setIsVoting(false);
    }
  };

  const formatLikesSummary = () => {
    if (!post.likes || post.likes.length === 0) return null;
    if (post.likes.length === 1) {
      return `Liked by @${post.likes[0].username}`;
    }
    return `Liked by @${post.likes[0].username} and ${post.likes.length - 1} other${
      post.likes.length - 1 > 1 ? 's' : ''
    }`;
  };

  const handleShare = async () => {
    if (isSharing) return;
    setIsSharing(true);

    const shareUrl = `${window.location.origin}/?post=${post._id}`;
    const shareText = isPromo
      ? `${post.promotion.title} — ${post.promotion.description}`
      : isPoll
        ? `Poll: ${post.poll.question}`
        : post.text || `Post by @${post.author?.username}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: 'PerkPost', text: shareText, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showToast('Post link copied to clipboard!', 'success');
      }
    } catch (err) {
      // User cancelled native share sheet — do not increment share count
      if (err?.name === 'AbortError') {
        setIsSharing(false);
        return;
      }
      showToast('Post ready to share!', 'info');
    }

    const previousShares = post.sharesCount || 0;
    onPostUpdated({ ...post, sharesCount: previousShares + 1 });

    try {
      const data = await sharePostRequest(post._id);
      onPostUpdated({ ...post, sharesCount: data.sharesCount });
    } catch (_err) {
      onPostUpdated({ ...post, sharesCount: previousShares });
    } finally {
      setIsSharing(false);
    }
  };

  const handleToggleLike = async () => {
    if (!isAuthenticated || !user) {
      if (onRequireAuth) onRequireAuth('like posts');
      return;
    }

    if (isLiking) return;
    setIsLiking(true);

    // Optimistic update for instant UI feedback
    const previousPost = post;
    const wasLiked = post.isLikedByMe;
    const optimisticLikes = wasLiked
      ? post.likes.filter((like) => like.userId !== user._id)
      : [...post.likes, { userId: user._id, username: user.username, likedAt: new Date().toISOString() }];

    onPostUpdated({
      ...post,
      isLikedByMe: !wasLiked,
      likes: optimisticLikes,
      likesCount: Math.max(0, post.likesCount + (wasLiked ? -1 : 1)),
    });

    try {
      const data = wasLiked
        ? await unlikePostRequest(post._id)
        : await likePostRequest(post._id);

      onPostUpdated({
        ...post,
        isLikedByMe: data.isLikedByMe,
        likes: data.likes,
        likesCount: data.likesCount,
      });
      if (typeof data.rewardPoints === 'number') {
        syncPoints(data.rewardPoints);
      }
    } catch (err) {
      // Sync with server payload on conflict or roll back on error
      const responseData = err?.response?.data;
      if (responseData && typeof responseData.likesCount === 'number') {
        onPostUpdated({
          ...post,
          isLikedByMe: responseData.isLikedByMe,
          likes: responseData.likes || previousPost.likes,
          likesCount: responseData.likesCount,
        });
      } else {
        onPostUpdated(previousPost);
        showToast(getApiErrorMessage(err, 'Could not update like.'), 'error');
      }
    } finally {
      setIsLiking(false);
    }
  };

  const handleAddComment = async (text) => {
    try {
      const data = await addCommentRequest(post._id, text);
      onPostUpdated({
        ...post,
        comments: data.comments,
        commentsCount: data.commentsCount,
      });
      if (typeof data.rewardPoints === 'number') {
        syncPoints(data.rewardPoints);
      }
      setShowComments(true);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not add comment.');
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      const data = await deleteCommentRequest(post._id, commentId);
      onPostUpdated({
        ...post,
        comments: data.comments,
        commentsCount: data.commentsCount,
      });
      if (typeof data.rewardPoints === 'number') {
        syncPoints(data.rewardPoints);
      }
      showToast('Comment removed.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete comment.'), 'error');
    }
  };

  const openEditModal = () => {
    setShowMoreMenu(false);
    setEditError('');
    if (isPromo && post.promotion) {
      setEditPromo({ ...post.promotion });
      setEditText('');
    } else if (isPoll && post.poll) {
      setEditText(post.poll.question || '');
      setEditPromo(null);
    } else {
      setEditText(post.text || '');
      setEditPromo(null);
    }
    setShowEditModal(true);
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    setEditError('');

    let payload;
    if (isPromo && editPromo) {
      payload = { promotion: editPromo };
    } else {
      const trimmed = editText.trim();
      if (!trimmed && !(post.postType === 'post' && post.imageUrl)) {
        setEditError('Text cannot be empty.');
        return;
      }
      payload = { text: trimmed };
    }

    setIsSavingEdit(true);
    try {
      const data = await updatePostRequest(post._id, payload);
      onPostUpdated(data.post);
      setShowEditModal(false);
      showToast('Post updated!', 'success');
    } catch (err) {
      setEditError(getApiErrorMessage(err, 'Could not save changes.'));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeletePost = async () => {
    setIsDeleting(true);
    try {
      await deletePostRequest(post._id);
      setShowDeleteModal(false);
      showToast('Post deleted.', 'success');
      if (onPostDeleted) onPostDeleted(post._id);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete post.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const likesSummary = formatLikesSummary();

  return (
    <article className={`${styles.card} ${isPromo ? styles.promoCard : ''}`}>
      <div className={styles.body}>
        <header className={styles.header}>
          <div className={styles.authorInfo}>
            <Avatar
              username={post.author?.username || '?'}
              color={post.author?.avatarColor || '#1D6BFF'}
              imageUrl={post.author?.avatarUrl || null}
              size="md"
            />
            <div className={styles.authorMeta}>
              <span className={styles.username}>@{post.author?.username}</span>
              <time className={styles.timestamp} dateTime={post.createdAt}>
                {formatPostTimestamp(post.createdAt)}
                {post.editedAt && <span className={styles.editedTag}> · Edited</span>}
              </time>
            </div>
          </div>

          <div className={styles.headerRight}>
            {!isOwner && post.author?.userId && (
              <button
                type="button"
                className={`${styles.followBtn} ${isFollowingAuthor ? styles.followingBtn : ''}`}
                onClick={handleToggleFollow}
                disabled={isFollowBusy}
              >
                {isFollowingAuthor ? 'Following' : 'Follow'}
              </button>
            )}

            <div className={styles.menuWrap} ref={menuRef}>
              <button
                type="button"
                className={styles.moreBtn}
                onClick={() => setShowMoreMenu((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={showMoreMenu}
                aria-label="Post options"
                title="More options"
              >
                <MoreVertical size={18} />
              </button>

              {showMoreMenu && (
                <div className={styles.moreMenu} role="menu">
                  {isOwner ? (
                    <>
                      <button
                        type="button"
                        className={styles.moreMenuItem}
                        role="menuitem"
                        onClick={openEditModal}
                      >
                        <Pencil size={16} />
                        <span>Edit Post</span>
                      </button>
                      <button
                        type="button"
                        className={`${styles.moreMenuItem} ${styles.moreMenuDanger}`}
                        role="menuitem"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setShowDeleteModal(true);
                        }}
                      >
                        <Trash2 size={16} />
                        <span>Delete Post</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className={`${styles.moreMenuItem} ${styles.moreMenuDanger}`}
                      role="menuitem"
                      onClick={() => {
                        setShowMoreMenu(false);
                        if (!isAuthenticated) {
                          if (onRequireAuth) onRequireAuth('report posts');
                          return;
                        }
                        setShowReportModal(true);
                      }}
                    >
                      <Flag size={16} />
                      <span>Report Post</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {isPoll ? (
          <>
            <p className={styles.postText}>{post.poll.question}</p>
            <div className={styles.pollBox}>
              {post.poll.options.map((opt) => {
                const totalVotes = post.poll.totalVotes || 0;
                const pct = totalVotes > 0 ? Math.round((opt.votesCount / totalVotes) * 100) : 0;
                const isSelected = post.poll.userVotedOptionId === opt._id;
                const showResults = Boolean(post.poll.userVotedOptionId || post.poll.isExpired);

                return (
                  <button
                    key={opt._id}
                    type="button"
                    className={`${styles.pollOption} ${isSelected ? styles.pollOptionSelected : ''}`}
                    disabled={isVoting || showResults}
                    onClick={() => handleVote(opt._id)}
                  >
                    {showResults && (
                      <span
                        className={`${styles.pollFill} ${isSelected ? styles.pollFillSelected : ''}`}
                        style={{ width: `${pct}%` }}
                        aria-hidden="true"
                      />
                    )}
                    <span className={styles.pollLabel}>
                      {isSelected && <Check size={15} />}
                      {opt.text}
                    </span>
                    {showResults && <span className={styles.pollPct}>{pct}%</span>}
                  </button>
                );
              })}
              <div className={styles.pollMeta}>
                <span>
                  {post.poll.totalVotes} {post.poll.totalVotes === 1 ? 'vote' : 'votes'}
                </span>
                <span>
                  {post.poll.isExpired
                    ? 'Poll ended'
                    : post.poll.userVotedOptionId
                      ? 'You voted'
                      : 'Tap an option to vote'}
                </span>
              </div>
            </div>
          </>
        ) : isPromo ? (
          <div className={styles.promoBox}>
            <div className={styles.promoTopBadges}>
              <span className={styles.promoAppBadge}>{post.promotion.appName}</span>
              <span className={styles.promoCategoryBadge}>{post.promotion.category}</span>
            </div>
            <h3 className={styles.promoTitle}>{post.promotion.title}</h3>
            <p className={styles.promoDescription}>{post.promotion.description}</p>
            <a
              href={post.promotion.buttonLink}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.promoCtaBtn}
            >
              <span>{post.promotion.buttonText}</span>
              <ArrowRight size={16} />
            </a>
          </div>
        ) : (
          post.text && <p className={styles.postText}>{post.text}</p>
        )}

        {post.imageUrl && (
          <button
            type="button"
            className={styles.mediaFrame}
            onClick={() => setLightboxUrl(post.imageUrl)}
            aria-label="View full image"
          >
            <img
              src={post.imageUrl}
              alt={`Shared by @${post.author?.username}`}
              className={styles.postImage}
              loading="lazy"
            />
          </button>
        )}

        {likesSummary && (
          <div className={styles.statsRow}>
            <button
              type="button"
              className={styles.likedByBtn}
              onClick={() => setShowLikesModal(true)}
            >
              {likesSummary}
            </button>
          </div>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.actionBtn} ${post.isLikedByMe ? styles.liked : ''}`}
            onClick={handleToggleLike}
            disabled={isLiking}
            aria-pressed={post.isLikedByMe}
            aria-label={post.isLikedByMe ? 'Unlike post' : 'Like post'}
          >
            <Heart size={19} fill={post.isLikedByMe ? 'currentColor' : 'none'} />
            <span>{post.likesCount}</span>
          </button>

          <button
            type="button"
            className={`${styles.actionBtn} ${showComments ? styles.commentActive : ''}`}
            onClick={() => setShowComments((prev) => !prev)}
            aria-expanded={showComments}
            aria-label="Toggle comments"
          >
            <MessageCircle size={19} />
            <span>{post.commentsCount}</span>
          </button>

          <button
            type="button"
            className={styles.actionBtn}
            onClick={handleShare}
            disabled={isSharing}
            aria-label="Share post"
          >
            <Share2 size={18} />
            <span>{post.sharesCount || 0}</span>
          </button>
        </div>
      </div>

      {showComments && (
        <CommentSection
          comments={post.comments}
          postAuthorId={post.author?.userId}
          onAddComment={handleAddComment}
          onDeleteComment={handleDeleteComment}
          onRequireAuth={onRequireAuth}
        />
      )}

      <LikesModal
        isOpen={showLikesModal}
        onClose={() => setShowLikesModal(false)}
        likes={post.likes}
      />

      <ImageLightbox
        imageUrl={lightboxUrl}
        alt={`Shared by @${post.author?.username}`}
        onClose={() => setLightboxUrl(null)}
      />

      <ReportPostModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        onSubmit={handleSubmitReport}
        isSubmitting={isReporting}
      />

      <Modal
        isOpen={showEditModal}
        title={isPromo ? 'Edit Promotion' : isPoll ? 'Edit Poll Question' : 'Edit Post'}
        onClose={() => setShowEditModal(false)}
        maxWidth="460px"
      >
        <form onSubmit={handleSaveEdit} className={styles.editForm}>
          {isPromo && editPromo ? (
            <>
              <input
                type="text"
                value={editPromo.appName}
                onChange={(e) => setEditPromo((prev) => ({ ...prev, appName: e.target.value }))}
                placeholder="App/Website Name"
                className={styles.editInput}
                maxLength={80}
              />
              <input
                type="text"
                value={editPromo.title}
                onChange={(e) => setEditPromo((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Promotion Title"
                className={styles.editInput}
                maxLength={120}
              />
              <textarea
                value={editPromo.description}
                onChange={(e) =>
                  setEditPromo((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Promotion Description..."
                className={styles.editTextarea}
                maxLength={600}
              />
              <div className={styles.editTwoCol}>
                <input
                  type="text"
                  value={editPromo.buttonText}
                  onChange={(e) =>
                    setEditPromo((prev) => ({ ...prev, buttonText: e.target.value }))
                  }
                  placeholder="Button Text"
                  className={styles.editInput}
                  maxLength={40}
                />
                <input
                  type="text"
                  value={editPromo.category}
                  onChange={(e) => setEditPromo((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="Category"
                  className={styles.editInput}
                  maxLength={40}
                />
              </div>
              <input
                type="url"
                value={editPromo.buttonLink}
                onChange={(e) =>
                  setEditPromo((prev) => ({ ...prev, buttonLink: e.target.value }))
                }
                placeholder="https://..."
                className={styles.editInput}
                maxLength={500}
              />
            </>
          ) : (
            <textarea
              value={editText}
              onChange={(e) => {
                setEditText(e.target.value);
                if (editError) setEditError('');
              }}
              className={styles.editTextarea}
              maxLength={isPoll ? 300 : 2000}
              placeholder={isPoll ? 'Update poll question...' : 'Update your post text...'}
            />
          )}

          {editError && <p className={styles.editError}>{editError}</p>}

          <div className={styles.confirmActions}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowEditModal(false)}
              disabled={isSavingEdit}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={isSavingEdit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showDeleteModal}
        title="Delete post?"
        onClose={() => setShowDeleteModal(false)}
        maxWidth="380px"
      >
        <div className={styles.confirmBody}>
          <p className={styles.confirmText}>
            This will permanently remove your post, including its likes and comments.
          </p>
          <div className={styles.confirmActions}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDeleteModal(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={isDeleting} onClick={handleDeletePost}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </article>
  );
}
