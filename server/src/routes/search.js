const express = require('express');
const { Types } = require('mongoose');

const Video = require('../models/Video');
const authMiddleware = require('../middleware/authMiddleware');
const { generateEmbeddingsInBatches } = require('../utils/embedder');
const { pineconeClient } = require('../lib/pineconeClient');

const router = express.Router();

/**
 * POST /api/search
 * Semantically searches video transcripts for the authenticated user.
 * Expected body: { query: string, limit?: number }
 */
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { query, limit = 5 } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // 1. Embed the query
    const embeddings = await generateEmbeddingsInBatches([query]);
    const queryEmbedding = embeddings[0];

    // 2. Query Pinecone
    const pineconeIndex = pineconeClient.index(process.env.PINECONE_INDEX_NAME);
    
    const searchResults = await pineconeIndex.query({
      vector: queryEmbedding,
      topK: parseInt(Math.min(limit, 50).toString()),
      includeMetadata: true,
      filter: {
        userId: { $eq: req.user.id }
      }
    });

    const matches = searchResults?.matches || [];

    if (matches.length === 0) {
      return res.json({ results: [] });
    }

    // Get unique videoIds from Pinecone results
    const videoIds = [...new Set(
      matches.map(m => m.metadata.videoId)
    )];

    // Filter out invalid IDs
    const validVideoIds = videoIds.filter(id => 
      id && Types.ObjectId.isValid(id)
    );

    if (validVideoIds.length === 0) {
      return res.json({ results: [] });
    }

    // Fetch video titles from MongoDB
    const videos = await Video.find({ 
      _id: { $in: validVideoIds.map(id => 
        new Types.ObjectId(id)) 
      }
    }).lean();

    const videoMap = {};
    videos.forEach(v => {
      videoMap[v._id.toString()] = v.title;
    });

    // Build results directly from Pinecone metadata
    const results = matches.map(match => ({
      videoId: match.metadata.videoId,
      videoTitle: videoMap[match.metadata.videoId] 
        || 'Unknown Video',
      startTime: match.metadata.startTime,
      endTime: match.metadata.endTime,
      text: match.metadata.text,
      score: match.score
    }));

    // Filter out results where video doesn't exist in MongoDB anymore
    const validResults = results.filter(r => 
      videoMap[r.videoId]
    );

    // Deduplicate results so same video does not appear multiple times
    const seen = new Set();
    const uniqueResults = validResults.filter(r => {
      const key = `${r.videoId}-${r.startTime}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return res.json({ results: uniqueResults });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
