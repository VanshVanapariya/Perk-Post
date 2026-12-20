import { Heart } from 'lucide-react';
import Modal from '../ui/Modal';
import Avatar from '../ui/Avatar';
import styles from './LikesModal.module.css';

export default function LikesModal({ isOpen, onClose, likes = [] }) {
  return (
    <Modal isOpen={isOpen} title={`Liked by (${likes.length})`} onClose={onClose} maxWidth="380px">
      {likes.length === 0 ? (
        <p className={styles.empty}>No likes yet. Be the first to like this post!</p>
      ) : (
        <div className={styles.list}>
          {likes.map((like) => (
            <div key={`${like.userId}-${like.username}`} className={styles.row}>
              <div className={styles.user}>
                <Avatar username={like.username} color="#1D6BFF" size="sm" />
                <span className={styles.username}>@{like.username}</span>
              </div>
              <span className={styles.heartIcon} aria-hidden="true">
                <Heart size={16} fill="currentColor" />
              </span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
