const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  movieId: {
    type: Number,
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  content: {
    type: String,
    required: true
  },
  author: {
    type: String,
    default: 'Anonymous'
  },
  gifUrl: {
    type: String,
    default: ''
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review',
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Optimized Indexes for Fast Lookup
ReviewSchema.index({ movieId: 1, createdAt: -1 });
ReviewSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Review', ReviewSchema);
