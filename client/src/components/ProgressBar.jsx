import React from 'react';
import styles from './ProgressBar.module.css';

export const ProgressBar = ({ progress, statusMessage }) => {
  return (
    <div className={styles.container}>
      <div className={styles.statusText}>{statusMessage}</div>
      <div className={styles.progressBackground}>
        <div 
          className={styles.progressFill} 
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
      <div className={styles.percentage}>{Math.round(progress)}%</div>
    </div>
  );
};
