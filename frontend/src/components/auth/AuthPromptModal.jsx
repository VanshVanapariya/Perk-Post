import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import styles from './AuthPromptModal.module.css';

export default function AuthPromptModal({ isOpen, onClose, actionLabel = 'interact with posts' }) {
  return (
    <Modal isOpen={isOpen} title="Join PerkPost" onClose={onClose} maxWidth="380px">
      <div className={styles.content}>
        <div className={styles.iconCircle}>
          <Lock size={24} />
        </div>
        <p className={styles.message}>
          Log in or create a free PerkPost account to {actionLabel}.
        </p>
        <div className={styles.actions}>
          <Link to="/login" className={styles.actionLink} onClick={onClose}>
            <Button variant="secondary" fullWidth>
              Log in
            </Button>
          </Link>
          <Link to="/signup" className={styles.actionLink} onClick={onClose}>
            <Button variant="primary" fullWidth>
              Sign up
            </Button>
          </Link>
        </div>
      </div>
    </Modal>
  );
}
