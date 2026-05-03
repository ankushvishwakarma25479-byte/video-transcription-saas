const express = require('express');

const Video = require('../models/Video');
const TranscriptChunk = require('../models/TranscriptChunk');
const authMiddleware = require('../middleware/authMiddleware');
const { supabaseClient } = require('../lib/supabaseStorageClient');

const router = express.Router();

/**
 * GET /api/videos
 * Returns all videos for the authenticated user.
 */
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const videos = await Video.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .select({ title: 1, status: 1, durationSeconds: 1, createdAt: 1 })
      .lean();

    res.json(videos);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/videos/:id
 * Fetches a single video and all its transcript chunks.
 */
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, userId: req.user.id }).lean();
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Generate signed URL for the video file
    let signedUrl = null;
    if (video.s3Key) {
      const { data: signedData, error: signedError } = await supabaseClient
        .storage
        .from('videos')
        .createSignedUrl(video.s3Key, 3600);
      
      if (!signedError && signedData?.signedUrl) {
        signedUrl = signedData.signedUrl;
      }
    }

    const chunks = await TranscriptChunk.find({ videoId: video._id })
      .sort({ startTime: 1 })
      .lean();

    console.log('Chunks found:', chunks.length);

    res.json({ video: { ...video, signedUrl }, chunks });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/videos/:id/status
 * Returns just the status for polling.
 */
router.get('/:id/status', authMiddleware, async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, userId: req.user.id }).select('status').lean();

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json({ videoId: video._id, status: video.status });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/videos/:id
 * Deletes the video, chunks, and file from Supabase Storage.
 */
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, userId: req.user.id });

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Delete file from Supabase Storage
    if (video.s3Key) {
      try {
        await supabaseClient
          .storage
          .from('videos')
          .remove([video.s3Key]);
      } catch (storageErr) {
        console.error(`[Error] Failed to delete Supabase object ${video.s3Key}:`, storageErr.message);
        // Continue to delete local records even if Storage delete fails
      }
    }

    // Delete chunks
    await TranscriptChunk.deleteMany({ videoId: video._id });

    // Delete video document
    await Video.deleteOne({ _id: video._id });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
