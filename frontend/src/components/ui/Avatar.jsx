import { useEffect, useState } from 'react';
import { getInitials } from '../../utils/formatDate';
import styles from './Avatar.module.css';

export default function Avatar({
  username = '?',
  color = '#1D6BFF',
  imageUrl = null,
  size = 'md',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const showImage = Boolean(imageUrl && !imgFailed);

  return (
    <span
      className={`${styles.avatar} ${styles[size] || styles.md} ${className}`}
      style={{ backgroundColor: showImage ? 'var(--bg-subtle)' : color }}
      aria-label={username}
      title={`@${username}`}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={username}
          className={styles.image}
          onError={() => setImgFailed(true)}
        />
      ) : (
        getInitials(username)
      )}
    </span>
  );
}
