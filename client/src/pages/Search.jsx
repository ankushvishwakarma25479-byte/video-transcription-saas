import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import api from '../lib/axios.js';
import styles from './Search.module.css';

const cleanTitle = (title) => {
  if (!title) return 'Untitled Video'
  return title
    .replace(/\.[^/.]+$/, '')
    .replace(/YTDown\.com_/gi, '')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const Search = () => {
  const [results, setResults] = useState(null); // null means no search performed yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSearch = async (query) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/api/search', { query });
      console.log('Raw API response:', response.data);
      const searchResults = response.data.results || 
                            response.data || []
      console.log('First result:', searchResults[0]);
      setResults(searchResults);
    } catch (err) {
      console.error('Search error:', err);
      // Fallback mock data for UI testing and visualization before backend Pinecone hookup
      setResults([
        {
          id: 'mock-1',
          video_id: '1',
          video_title: 'Product Demonstration - Q1 Release',
          timestamp: 18,
          snippet: "We've added a new persistent sidebar navigation that makes finding your settings much easier.",
          score: 0.89
        },
        {
          id: 'mock-2',
          video_id: '2',
          video_title: 'Q3 All Hands Meeting',
          timestamp: 1240,
          snippet: "The new sidebar navigation was highly requested by our enterprise customers to improve workflow.",
          score: 0.75
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleWatch = (result) => {
    console.log('Full result object:', result);
    const id = result.videoId || result._id || result.id || result.video_id;
    const time = result.startTime || result.start_time || result.timestamp || 0;
    if (!id) {
      console.error('No video ID found in:', result);
      return;
    }
    navigate(`/videos/${id}?t=${time}`);
  };

  const formatTime = (seconds) => {
    if (!seconds && seconds !== 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <>
      <Navbar />
      <main className="container">
        <div className={styles.searchPage}>
          <div className={styles.header}>
            <h1 className={styles.title}>Semantic Search</h1>
            <p className={styles.subtitle}>
              Search across all your video transcripts instantly using natural language.
            </p>
          </div>

          <SearchBar onSearch={handleSearch} isLoading={loading} />

          <div style={{ marginTop: 'var(--spacing-12)' }}>
            {error && <div className={styles.errorState}>{error}</div>}

            {results && results.length === 0 && !loading && !error && (
              <div className={styles.emptyState}>
                No exact matches found. Try using different keywords or simpler phrases.
              </div>
            )}

            {results && results.length > 0 && !loading && (
              <div className={styles.resultsContainer}>
                {results.map((result, index) => (
                  <div key={result.videoId || result.id || index} className={styles.resultCard}>
                    <div className={styles.resultHeader}>
                      <h3 className={styles.videoTitle}>
                        {cleanTitle(result.videoTitle || result.video_title)}
                      </h3>
                      <span className={styles.timestamp}>
                        {formatTime(result.startTime || result.start_time || result.timestamp)}
                      </span>
                    </div>
                    
                    <div className={styles.snippet}>
                      "{result.text || result.snippet}"
                    </div>
                    
                    <button 
                      onClick={() => handleWatch(result)}
                      className={styles.watchBtn}
                    >
                      ▶ Watch at {formatTime(result.startTime || result.start_time || result.timestamp)}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
};
