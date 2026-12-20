import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '../ui/Modal';
import styles from './ReportPostModal.module.css';

const REPORT_REASONS = [
  'Spam',
  'Non Relevant Post',
  'Abuse',
  'Adult Content',
  'Scam',
  'Fake Promotion',
  'Hate Speech',
];

export default function ReportPostModal({ isOpen, onClose, onSubmit, isSubmitting = false }) {
  const [selectedReason, setSelectedReason] = useState('');

  const handleClose = () => {
    setSelectedReason('');
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedReason || isSubmitting) return;
    await onSubmit(selectedReason);
    setSelectedReason('');
  };

  return (
    <Modal isOpen={isOpen} title="Report Post" onClose={handleClose} maxWidth="420px">
      <form onSubmit={handleSubmit} className={styles.container}>
        <p className={styles.prompt}>Why are you reporting this post?</p>

        <div className={styles.reasonList} role="radiogroup" aria-label="Report reason">
          {REPORT_REASONS.map((reason) => {
            const isSelected = selectedReason === reason;
            return (
              <button
                key={reason}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`${styles.reasonRow} ${isSelected ? styles.reasonSelected : ''}`}
                onClick={() => setSelectedReason(reason)}
              >
                <span
                  className={`${styles.radioOuter} ${isSelected ? styles.radioOuterActive : ''}`}
                  aria-hidden="true"
                >
                  {isSelected && <span className={styles.radioInner} />}
                </span>
                <span>{reason}</span>
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          className={styles.submitBtn}
          disabled={!selectedReason || isSubmitting}
        >
          {isSubmitting ? <Loader2 size={18} className="spin" /> : 'Submit Report'}
        </button>
      </form>
    </Modal>
  );
}
