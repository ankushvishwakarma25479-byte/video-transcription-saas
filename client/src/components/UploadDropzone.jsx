import React, { useCallback, useRef, useState } from 'react';
import styles from './UploadDropzone.module.css';

export const UploadDropzone = ({ onFileSelected, disabled }) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef(null);

  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragActive(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (disabled) return;

    const file = e.dataTransfer.files[0];

    if (file && file.type.startsWith('video/')) {
      onFileSelected(file);
    } else {
      alert('Please drop a valid video file.');
    }
  }, [disabled, onFileSelected]);

  const handleChange = (e) => {
    const file = e.target.files[0];

    if (file && file.type.startsWith('video/')) {
      onFileSelected(file);
    } else {
      alert('Please select valid video.');
    }

    e.target.value = null;
  };

  return (
    <div
      className={`${styles.dropzone} ${isDragActive ? styles.active : ''}`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragEnter}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) handleDragLeave(e);
      }}
      onDrop={handleDrop}
      onClick={() => inputRef.current.click()}
    >
      <div className={styles.content}>
        <div className={styles.icon}>📁</div>
        <h3>Drag & Drop your video here</h3>
        <p>or click to browse</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className={styles.fileInput}
        onChange={handleChange}
        hidden
      />
    </div>
  );
};