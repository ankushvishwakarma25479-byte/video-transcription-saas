const mongoose = require('mongoose');

const VideoSchema = new mongoose.Schema({
  userId: { 
    type: String, 
    required: true 
  },
  title: { 
    type: String, 
    required: true 
  },
  s3Key: { 
    type: String, 
    required: true 
  },
  durationSeconds: { 
    type: Number 
  },
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'done', 'failed'], 
    default: 'pending' 
  },
  language: { 
    type: String, 
    default: 'en' 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Video', VideoSchema);
