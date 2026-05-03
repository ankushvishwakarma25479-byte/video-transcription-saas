const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { Queue } = require('bullmq');

const { supabaseClient } = require('../lib/supabaseStorageClient');
const Video = require('../models/Video');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// BullMQ connection configuration for Upstash Redis
const connection = {
  host: new URL(process.env.UPSTASH_REDIS_URL).hostname,
  port: 6379,
  password: process.env.UPSTASH_REDIS_TOKEN,
  tls: { rejectUnauthorized: false },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

// Initialize BullMQ Queue
const transcriptionQueue = new Queue('transcription', { connection });

/**
 * POST /api/upload/presign
 * Generates a signed upload URL for Supabase Storage, creates a pending Video document.
 * Expected body: { title: string, language?: string }
 */
router.post('/presign', authMiddleware, async (req, res, next) => {
  try {
    const { title, language = 'en' } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }

    const s3Key = `videos/${req.user.id}/${uuidv4()}`;

    // Create the Video document in pending state
    const video = await Video.create({
      userId: req.user.id,
      title,
      s3Key,
      language,
      status: 'pending'
    });

    // Generate signed upload URL
    console.log('=== Creating Signed Upload URL ===');
    console.log('Bucket: videos');
    console.log('S3Key:', s3Key);
    
    let signedUrlData;
    try {
      const { data, error } = await supabaseClient
        .storage
        .from('videos')
        .createSignedUploadUrl(s3Key);
      
      if (error) {
        console.error('=== Supabase Storage Error ===');
        console.error('Error message:', error.message);
        console.error('Error status:', error.status);
        console.error('Full error object:', error);
        console.error('================================');
        throw new Error(`Failed to generate signed upload URL: ${error.message}`);
      }
      
      signedUrlData = data;
      console.log('Signed URL generated successfully');
      console.log('===================================');
    } catch (storageErr) {
      console.error('=== Storage Error Catch ===');
      console.error('Storage error:', storageErr);
      console.error('===========================');
      throw storageErr;
    }

    res.json({
      presignedUrl: signedUrlData.signedUrl,
      videoId: video._id,
      s3Key
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/upload/complete
 * Updates video status to processing and enqueues transcription job.
 * Expected body: { videoId: string }
 */
router.post('/complete', authMiddleware, async (req, res, next) => {
  try {
    const { videoId } = req.body;

    if (!videoId) {
      return res.status(400).json({ error: 'videoId is required' });
    }

    const video = await Video.findOneAndUpdate(
      { _id: videoId, userId: req.user.id },
      { status: 'processing' },
      { new: true }
    );

    if (!video) {
      return res.status(404).json({ error: 'Video not found or unauthorized' });
    }

    // Enqueue transcription job
    const job = await transcriptionQueue.add('transcribeVideo', {
      videoId: video._id,
      s3Key: video.s3Key,
      userId: req.user.id,
      language: video.language
    }, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000
      }
    });

    res.json({
      jobId: job.id,
      videoId: video._id
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
