import React, { useRef, useEffect } from 'react';
import styles from './TranscriptViewer.module.css';

export const TranscriptViewer = ({ transcript, currentTime, onSeek }) => {
  const listRef = useRef(null);
  const activeLineRef = useRef(null);

  // Auto-scroll logic: only run when the active line changes to prevent jitter
  useEffect(() => {
    if (activeLineRef.current && listRef.current) {
      // Calculate if the active element is out of view
      const container = listRef.current;
      const element = activeLineRef.current;
      
      const elementTop = element.offsetTop;
      const elementBottom = elementTop + element.clientHeight;
      const containerTop = container.scrollTop;
      const containerBottom = containerTop + container.clientHeight;

      // If element is not fully visible, scroll it into the center
      if (elementTop < containerTop || elementBottom > containerBottom) {
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }
  }, [currentTime]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (!transcript || transcript.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>Transcript</h3>
        </div>
        <div className={styles.emptyState}>
          <p>No transcript available for this video yet. It might still be processing.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>Transcript</h3>
      </div>
      <div className={styles.transcriptList} ref={listRef}>
        {transcript.map((line, index) => {
          // Determine if this specific line is currently playing
          const isActive = currentTime >= line.start && currentTime < line.end;
          
          return (
            <div 
              key={index} 
              ref={isActive ? activeLineRef : null}
              className={`${styles.transcriptLine} ${isActive ? styles.active : ''}`}
              onClick={() => onSeek(line.start)}
            >
              <span className={styles.timestamp}>[{formatTime(line.start)}]</span>
              <p className={styles.text}>{line.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
