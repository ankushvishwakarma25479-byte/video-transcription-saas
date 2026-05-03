require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const ffmpeg = require('fluent-ffmpeg')
const ffmpegStatic = require('ffmpeg-static')
ffmpeg.setFfmpegPath(ffmpegStatic)

const fs = require('fs');
const path = require('path');
const os = require('os');
const { Worker } = require('bullmq');
const { Resend } = require('resend');
const { v4: uuidv4 } = require('uuid');

const { connectDB } = require('../lib/mongoClient');
const Video = require('../models/Video');
const TranscriptChunk = require('../models/TranscriptChunk');
const User = require('../models/User');
const { supabaseClient } = require('../lib/supabaseStorageClient');
const { groqClient } = require('../lib/groqClient');
const { pineconeClient } = require('../lib/pineconeClient');

const { chunkWordsToWindows } = require('../utils/chunker');
const { generateEmbeddingsInBatches } = require('../utils/embedder');

const resend = new Resend(process.env.RESEND_API_KEY);

// Simple retry utility to replace p-retry
async function withRetry(fn, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn()
    } catch (err) {
      if (i === retries - 1) throw err
      console.log(`Retry ${i + 1}/${retries} after error: ${err.message}`)
      await new Promise(res => setTimeout(res, delay * (i + 1)))
    }
  }
}

// BullMQ connection configuration for Upstash Redis
const connection = {
  host: new URL(process.env.UPSTASH_REDIS_URL).hostname,
  port: 6379,
  password: process.env.UPSTASH_REDIS_TOKEN,
  tls: { rejectUnauthorized: false },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

/**
 * Downloads a file from Supabase Storage to a local path.
 */
const downloadFromSupabase = async (s3Key, downloadPath) => {
  const { data, error } = await supabaseClient
    .storage
    .from('videos')
    .download(s3Key);
  
  if (error) {
    throw new Error(`Failed to download from Supabase: ${error.message}`);
  }
  
  // data is a Blob, convert to Buffer
  const buffer = Buffer.from(await data.arrayBuffer());
  
  return new Promise((resolve, reject) => {
    fs.writeFile(downloadPath, buffer, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve(true);
      }
    });
  });
};

/**
 * Compresses an audio/video file using ffmpeg to an mp3 format
 * aiming to get under the 25MB Whisper limit.
 */
const compressAudio = (inputPath, outputPath) => {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .toFormat('mp3')
      .audioCodec('libmp3lame')
      // 64kbps is generally enough for voice, keeping files small
      .audioBitrate(64) 
      .on('end', () => resolve(outputPath))
      .on('error', (err) => reject(err))
      .save(outputPath);
  });
};

// Initialize the worker
const transcriptionWorker = new Worker('transcription', async job => {
  console.log(`[${new Date().toISOString()}] Job ${job.id} started processing...`);
  const { videoId, s3Key, userId, language } = job.data;
  
  // Create a unique temporary directory for this job to avoid conflicts
  const jobTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `transcription-${job.id}-`));
  const rawFilePath = path.join(jobTmpDir, 'raw-download');
  const compressedFilePath = path.join(jobTmpDir, 'compressed.mp3');
  
  let targetAudioPath = rawFilePath;

  try {
    // 1. Ensure DB is connected (in workers we might independently connect)
    await connectDB();

    // 2. Download from Supabase Storage
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Downloading from Supabase Storage...`);
    await downloadFromSupabase(s3Key, rawFilePath);

    // 3. Size check and ffmpeg compress if needed (> 25MB)
    const stats = fs.statSync(rawFilePath);
    const fileSizeMB = stats.size / (1024 * 1024);
    
    if (fileSizeMB > 24) {
      console.log(`[${new Date().toISOString()}] Job ${job.id} - File is ${fileSizeMB.toFixed(2)}MB, compressing...`);
      await compressAudio(rawFilePath, compressedFilePath);
      targetAudioPath = compressedFilePath;
    } else {
      // Also compress if it's not an audio/mp3 file to strip video track and save openai time
      // For simplicity, we just compress everything to mp3 to be safe for whisper
      console.log(`[${new Date().toISOString()}] Job ${job.id} - Extracting audio track to mp3...`);
      await compressAudio(rawFilePath, compressedFilePath);
      targetAudioPath = compressedFilePath;
    }

    // 4. Send to Groq Whisper
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Sending to Groq API...`);
    const whisperResponse = await withRetry(
      async () => {
        return groqClient.audio.transcriptions.create({
          file: fs.createReadStream(targetAudioPath),
          model: 'whisper-large-v3',
          response_format: 'verbose_json',
          timestamp_granularities: ['word']
        });
      }
    );

    // 5. Parse Whisper response into ~30 sec chunks
    const words = whisperResponse.words || [];
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Chunking ${words.length} words...`);
    const chunks = chunkWordsToWindows(words, 30, 5);

    // 6. Generate UUIDs for Pinecone and prepare data
    const chunkDocs = chunks.map(c => ({
      videoId,
      userId,
      startTime: c.startTime,
      endTime: c.endTime,
      text: c.text,
      pineconeId: uuidv4()
    }));

    // 7. Embed chunks (batched in 20)
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Generating embeddings...`);
    const chunkTexts = chunkDocs.map(c => c.text);
    const embeddings = await generateEmbeddingsInBatches(chunkTexts, 20);

    // 8. Upsert to Pinecone
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Upserting to Pinecone...`);
    const pineconeIndex = pineconeClient.index(process.env.PINECONE_INDEX_NAME);
    
    const pineconeRecords = chunkDocs.map((doc, idx) => ({
      id: doc.pineconeId,
      values: embeddings[idx],
      metadata: {
        userId,
        videoId: videoId.toString(),
        startTime: doc.startTime,
        endTime: doc.endTime,
        text: doc.text
      }
    }));
    
    // Pinecone upsert limit per request is usually ~1000, we'll batch 100
    for (let i = 0; i < pineconeRecords.length; i += 100) {
      await pineconeIndex.upsert(pineconeRecords.slice(i, i + 100));
    }

    // 9. Save all chunks to MongoDB
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Saving to MongoDB...`);
    await TranscriptChunk.insertMany(chunkDocs);

    // Update video duration based on Whisper response
    const durationSeconds = whisperResponse.duration || 0;

    // 10. Update Video status
    await Video.findByIdAndUpdate(videoId, { 
      status: 'done',
      durationSeconds
    });

    // 11. Send email via Resend
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Sending email...`);
    
    // Attempt to lookup user email from DB if we synced it, alternatively use fallback
    const userDoc = await User.findOne({ supabaseId: userId });
    if (userDoc && userDoc.email) {
      await resend.emails.send({
        from: process.env.FROM_EMAIL,
        to: userDoc.email,
        subject: 'Video Transcription Complete',
        html: `<p>Your video transcription is complete and ready for semantic search!</p>`
      });
    }

    console.log(`[${new Date().toISOString()}] Job ${job.id} completed successfully.`);
  } catch (error) {
    console.error(`[Error] ${new Date().toISOString()} - Job ${job.id} failed:`, error);
    
    // Update status to failed
    await Video.findByIdAndUpdate(videoId, { status: 'failed' }).catch(err => 
      console.error('Failed to update status to "failed":', err.message)
    );
    throw error; // Rethrow to let BullMQ handle retries/failure stats
  } finally {
    // Clean up temp files
    fs.rmSync(jobTmpDir, { recursive: true, force: true });
    console.log(`[${new Date().toISOString()}] Job ${job.id} - Cleaned up temp files.`);
  }
}, {
  connection
});

module.exports = transcriptionWorker;
