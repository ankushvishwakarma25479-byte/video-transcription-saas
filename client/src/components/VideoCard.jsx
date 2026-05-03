import React from 'react';
import styles from './VideoCard.module.css';

const cleanTitle = (title) => {
  if (!title) return 'Untitled Video'
  return title
    .replace(/\.[^/.]+$/, '')
    .replace(/YTDown\.com_/gi, '')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const VideoCard = ({ video, onClick }) => {
  const { _id, id, title, status, created_at, duration } = video;
  const videoId = _id || id;

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return `${styles.badge} ${styles.badgePending}`;
      case 'processing':
        return `${styles.badge} ${styles.badgeProcessing}`;
      case 'completed':
        return `${styles.badge} ${styles.badgeCompleted}`;
      case 'failed':
        return `${styles.badge} ${styles.badgeFailed}`;
      default:
        return `${styles.badge}`;
    }
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  return (
    <div onClick={handleClick} className={styles.card} style={{ cursor: 'pointer' }}>
      <h3 className={styles.title} title={title}>{cleanTitle(title)}</h3>
      <div className={styles.meta}>
        <span className={getStatusBadge(status)}>{status}</span>
        {duration && <span>{formatDuration(duration)}</span>}
      </div>
      <div className={styles.meta}>
        <span>Added {formatDate(created_at)}</span>
      </div>
    </div>
  );
};
