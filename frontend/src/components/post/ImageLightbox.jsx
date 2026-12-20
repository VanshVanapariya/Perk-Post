import { useEffect } from 'react';
import { X } from 'lucide-react';
import styles from './ImageLightbox.module.css';

export default function ImageLightbox({ imageUrl, alt = 'Post image', onClose }) {
  useEffect(() => {
    if (!imageUrl) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true">
      <button
        type="button"
        className={styles.closeBtn}
        onClick={onClose}
        aria-label="Close image preview"
      >
        <X size={20} />
      </button>
      <img
        src={imageUrl}
        alt={alt}
        className={styles.fullImage}
        onClick={(event) => event.stopPropagation()}
      />
    </div>
  );
}
