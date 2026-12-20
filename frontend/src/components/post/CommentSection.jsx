import { useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCompactTime } from '../../utils/formatDate';
import Avatar from '../ui/Avatar';
import styles from './CommentSection.module.css';

const MAX_COMMENT_LENGTH = 500;

export default function CommentSection({
  comments = [],
  postAuthorId,
  onAddComment,
  onDeleteComment,
  onRequireAuth,
}) {
  const { user, isAuthenticated } = useAuth();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isAuthenticated) {
      if (onRequireAuth) onRequireAuth('add a comment');
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please write a comment before sending.');
      return;
    }

    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setError(`Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await onAddComment(trimmed);
      setText('');
    } catch (err) {
      setError(err.message || 'Could not post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    setDeletingId(commentId);
    try {
      await onDeleteComment(commentId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={styles.section}>
      {comments.length === 0 ? (
        <p className={styles.empty}>No comments yet. Start the conversation!</p>
      ) : (
        <div className={styles.list}>
          {comments.map((comment) => {
            const canDelete =
              isAuthenticated &&
              user &&
              (comment.userId === user._id || postAuthorId === user._id);

            return (
              <div key={comment._id} className={styles.item}>
                <Avatar
                  username={comment.username}
                  color={comment.avatarColor || '#1D6BFF'}
                  imageUrl={comment.avatarUrl || null}
                  size="xs"
                />
                <div className={styles.bubble}>
                  <div className={styles.bubbleHeader}>
                    <div className={styles.authorRow}>
                      <span className={styles.username}>@{comment.username}</span>
                      <span className={styles.time}>{formatCompactTime(comment.createdAt)}</span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        onClick={() => handleDelete(comment._id)}
                        disabled={deletingId === comment._id}
                        aria-label="Delete comment"
                        title="Delete comment"
                      >
                        {deletingId === comment._id ? (
                          <Loader2 size={13} className="spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    )}
                  </div>
                  <p className={styles.text}>{comment.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <input
          type="text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (error) setError('');
          }}
          onFocus={() => {
            if (!isAuthenticated && onRequireAuth) {
              onRequireAuth('add a comment');
            }
          }}
          placeholder={isAuthenticated ? 'Write a comment...' : 'Log in to write a comment...'}
          maxLength={MAX_COMMENT_LENGTH}
          className={styles.input}
          disabled={isSubmitting}
          aria-label="Write a comment"
        />
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isSubmitting || (isAuthenticated && !text.trim())}
          aria-label="Submit comment"
        >
          {isSubmitting ? <Loader2 size={17} className="spin" /> : <Send size={16} />}
        </button>
      </form>
      {error && <p className={styles.errorText}>{error}</p>}
    </div>
  );
}
