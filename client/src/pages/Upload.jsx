import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '../lib/axios.js';
import { Navbar } from '../components/Navbar.jsx';
import { UploadDropzone } from '../components/UploadDropzone.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import styles from './Upload.module.css';

export const Upload = () => {
  const [file, setFile] = useState(null);
  const [uploadState, setUploadState] = useState('idle'); // idle, uploading, processing, complete, error
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState(null);
  const [videoId, setVideoId] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const navigate = useNavigate();

  const handleFileSelected = (selectedFile) => {
    setFile(selectedFile);
    setError(null);
  };

  // Poll for status every 3 seconds
  useEffect(() => {
    if (!videoId || !isProcessing) return
    
    const interval = setInterval(async () => {
      try {
        const response = await api.get(`/api/videos/${videoId}/status`)
        const { status } = response.data
        
        if (status === 'done') {
          clearInterval(interval)
          navigate(`/videos/${videoId}`)
        } else if (status === 'failed') {
          clearInterval(interval)
          setError('Processing failed. Please try again.')
          setIsProcessing(false)
        }
      } catch (err) {
        console.error('Status poll error:', err)
      }
    }, 3000)
    
    return () => clearInterval(interval)
  }, [videoId, isProcessing, navigate])

  const startUpload = async () => {
    if (!file) return;
    
    setUploadState('uploading');
    setStatusMessage('Preparing upload...');
    setError(null);
    setProgress(0);

    try {
      // 1. Get presigned URL from backend
      setStatusMessage('Requesting upload credentials...');
      const presignedRes = await api.post('/api/upload/presign', {
        title: file.name,
        language: 'en',
      });
      
      const { presignedUrl, videoId: newVideoId } = presignedRes.data;
      setVideoId(newVideoId);

      // 2. Upload file directly to Supabase Storage
      setStatusMessage('Uploading video to secure storage...');
      await axios.put(presignedUrl, file, {
        headers: {
          'Content-Type': file.type,
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percentCompleted);
        },
      });

      // 3. Call upload complete endpoint
      setStatusMessage('Upload complete. Notifying transcription workers...');
      setUploadState('processing');
      setIsProcessing(true);
      await api.post('/api/upload/complete', { videoId: newVideoId });

      // 4. Set status message for processing
      setStatusMessage('Extracting audio & running transcription models...');

    } catch (err) {
      console.error('Upload flow error:', err);
      setUploadState('error');
      setError(err.response?.data?.message || err.message || 'An error occurred during upload.');
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="container">
        <div className={styles.uploadContainer}>
          <h1 className={styles.pageTitle}>Upload a Video</h1>
          
          <div className={styles.uploadCard}>
            {uploadState === 'idle' && (
              <>
                <UploadDropzone onFileSelected={handleFileSelected} />
                
                {file && (
                  <div className={styles.filePreview}>
                    <div className={styles.fileInfo}>
                      <span className={styles.fileName}>{file.name}</span>
                      <span className={styles.fileSize}>{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                    </div>
                    <button 
                      className={styles.uploadBtn} 
                      onClick={startUpload}
                    >
                      Start Upload
                    </button>
                  </div>
                )}
                
                {error && <div className={styles.errorMessage}>{error}</div>}
              </>
            )}

            {(uploadState === 'uploading' || uploadState === 'processing') && (
              <div className={styles.progressContainer}>
                <h3 className={styles.progressTitle}>
                  {uploadState === 'uploading' ? 'Uploading...' : 'Processing...'}
                </h3>
                <ProgressBar 
                  progress={uploadState === 'uploading' ? progress : 100} 
                  statusMessage={statusMessage} 
                />
                {uploadState === 'processing' && (
                  <p className={styles.processingNote}>
                    We are currently extracting audio and creating semantic search embeddings. 
                    This might take a few minutes depending on the video length. 
                    You can safely navigate away, and we'll keep processing in the background.
                  </p>
                )}
              </div>
            )}

            {uploadState === 'complete' && (
              <div className={styles.successContainer}>
                <div className={styles.successIcon}>✅</div>
                <h2>Upload & Processing Complete!</h2>
                <p>Redirecting you to the video details page...</p>
              </div>
            )}

            {uploadState === 'error' && (
              <div className={styles.errorContainer}>
                <div className={styles.errorIcon}>❌</div>
                <h2>Upload Failed</h2>
                <p className={styles.errorMessage}>{error}</p>
                <button 
                  className={styles.retryBtn} 
                  onClick={() => {
                    setUploadState('idle');
                    setError(null);
                  }}
                >
                  Try Again
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
};
