const mongoose = require('mongoose');

const TranscriptChunkSchema = new mongoose.Schema({
  videoId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Video' 
  },
  userId: { 
    type: String, 
    required: true 
  },
  startTime: { 
    type: Number, 
    required: true 
  },
  endTime: { 
    type: Number, 
    required: true 
  },
  text: { 
    type: String, 
    required: true 
  },
  pineconeId: { 
    type: String 
  }
});

// Add index on videoId for fast lookups
TranscriptChunkSchema.index({ videoId: 1 });

module.exports = mongoose.model('TranscriptChunk', TranscriptChunkSchema);
