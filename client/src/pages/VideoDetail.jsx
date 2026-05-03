import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { TranscriptViewer } from '../components/TranscriptViewer.jsx';
import api from '../lib/axios.js';
import styles from './VideoDetail.module.css';

const cleanTitle = (title) => {
  if (!title) return 'Untitled Video'
  return title
    .replace(/\.[^/.]+$/, '')
    .replace(/YTDown\.com_/gi, '')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const VideoDetail = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const videoRef = useRef(null);
  
  const [video, setVideo] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const fetchVideoDetails = async () => {
      try {
        const response = await api.get(`/api/videos/${id}`);
        const { video, chunks } = response.data;
        setVideo(video);
        setTranscript(chunks || []);
      } catch (err) {
        console.error('Error fetching video details:', err);
        // Provide rich mock data to visualize the UI before backend integration
        setVideo({
          id,
          _id: id,
          title: 'Product Demonstration - Q1 Release',
          description: 'A detailed walkthrough of our new features released in the first quarter, highlighting the new interface and speed improvements.',
          // Using a reliable public sample video for testing the HTML5 player
          url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          created_at: new Date().toISOString()
        });
        
        setTranscript([
          { start: 0, end: 5, text: "Welcome to the product demonstration for the new quarter." },
          { start: 5, end: 12, text: "Today we're going to cover the new features we've been building and testing extensively." },
          { start: 12, end: 18, text: "As you can see right off the bat, the dashboard interface has been completely redesigned." },
          { start: 18, end: 25, text: "We've added a new persistent sidebar navigation that makes finding your settings much easier." },
          { start: 25, end: 32, text: "Furthermore, the core rendering performance has been optimized significantly." },
          { start: 32, end: 40, text: "Let's dive right into the analytics page next, where we've added new visualization charts." },
          { start: 40, end: 50, text: "These charts allow you to drill down into your user metrics faster than ever before." },
          { start: 50, end: 60, text: "And that concludes the high-level overview. Thank you for watching!" }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchVideoDetails();
  }, [id]);

  // Debug logging for signedUrl
  useEffect(() => {
    if (video?.signedUrl) {
      console.log('SignedURL exists:', video.signedUrl);
    } else {
      console.log('NO signed URL in video object:', video);
    }
  }, [video]);

  // Seek to query parameter timestamp if it exists
  useEffect(() => {
    const t = searchParams.get('t');
    if (t && videoRef.current && video) {
      const onLoadedMetadata = () => {
        videoRef.current.currentTime = parseFloat(t);
        videoRef.current.play().catch(e => console.error("Autoplay prevented:", e));
      };
      
      if (videoRef.current.readyState >= 1) { // HAVE_METADATA or higher
        onLoadedMetadata();
      } else {
        videoRef.current.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
      }
    }
  }, [searchParams, video]);

  // Hook into the native HTML5 video player's time update event
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Called when a user clicks a timestamp in the TranscriptViewer
  const handleSeek = (timeInSeconds) => {
    if (videoRef.current) {
      videoRef.current.currentTime = timeInSeconds;
      videoRef.current.play().catch(e => console.error("Autoplay prevented:", e));
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Unknown date';
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? 'Unknown date' : 
      date.toLocaleDateString('en-US', { 
        year: 'numeric', month: 'long', day: 'numeric' 
      });
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={styles.loadingState}>Loading video details...</div>
      </>
    );
  }

  if (error || !video) {
    return (
      <>
        <Navbar />
        <div className={styles.errorState}>{error || 'Video not found.'}</div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className={`container ${styles.container}`}>
        <div className={styles.header}>
          <h1 className={styles.title}>{cleanTitle(video.title)}</h1>
          <div className={styles.meta}>
            <span>Uploaded on {formatDate(video.created_at)}</span>
          </div>
        </div>

        <div className={styles.contentWrapper}>
          <div className={styles.videoSection}>
            <div className={styles.videoContainer}>
              <video 
                key={video?.signedUrl}
                ref={videoRef}
                src={video?.signedUrl || video?.url || ''} 
                className={styles.videoPlayer}
                controls
                onTimeUpdate={handleTimeUpdate}
                onError={(e) => console.error('Video error:', e.target.error)}
                playsInline
              />
            </div>
            
            {video.description && (
              <div className={styles.description}>
                <p>{video.description}</p>
              </div>
            )}
          </div>

          <div className={styles.transcriptSection}>
            <TranscriptViewer 
              transcript={transcript} 
              currentTime={currentTime} 
              onSeek={handleSeek} 
            />
          </div>
        </div>
      </main>
    </>
  );
};
