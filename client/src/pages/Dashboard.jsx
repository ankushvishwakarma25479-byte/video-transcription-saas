import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { VideoCard } from '../components/VideoCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import api from '../lib/axios.js';
import styles from './Dashboard.module.css';

export const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleCardClick = (videoId) => {
    console.log('Clicking video:', videoId);
    navigate(`/videos/${videoId}`);
  };

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        // Once the backend is fully connected, this will hit /api/videos
        const response = await api.get('/api/videos');
        setVideos(response.data);
      } catch (err) {
        console.error('Error fetching videos:', err);
        // Fallback to mock data to visualize the UI before the backend is fully integrated
        setVideos([
          { _id: '1', title: 'Product Demo Recording', status: 'completed', created_at: new Date().toISOString(), duration: 125 },
          { _id: '2', title: 'Q3 All Hands Meeting', status: 'processing', created_at: new Date(Date.now() - 86400000).toISOString(), duration: 3600 },
          { _id: '3', title: 'Customer Interview', status: 'pending', created_at: new Date(Date.now() - 172800000).toISOString(), duration: 1800 },
          { _id: '4', title: 'Failed Upload Test', status: 'failed', created_at: new Date(Date.now() - 259200000).toISOString(), duration: null },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, []);

  return (
    <>
      <Navbar />
      <main className="container">
        <div className={styles.dashboardContainer}>
          <div className={styles.header}>
            <h1 className={styles.title}>Your Library</h1>
            <Link to="/upload" className={styles.uploadBtn}>
              + Upload Video
            </Link>
          </div>

          {loading ? (
            <div className={styles.loadingState}>Loading your library...</div>
          ) : error ? (
            <div style={{ color: 'var(--color-danger)', textAlign: 'center' }}>{error}</div>
          ) : videos.length > 0 ? (
            <div className={styles.grid}>
              {videos.map((video) => (
                <VideoCard 
                  key={video._id || video.id} 
                  video={video} 
                  onClick={() => {
                    console.log('Clicking video:', video._id, video.title);
                    handleCardClick(video._id);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🎥</div>
              <h2 className={styles.emptyTitle}>No videos yet</h2>
              <p className={styles.emptyText}>
                Upload your first video to automatically transcribe it and make its contents instantly searchable.
              </p>
              <Link to="/upload" className={styles.uploadBtn}>
                Upload First Video
              </Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
};
