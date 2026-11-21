const mongoose = require('mongoose');

const CollectionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: '',
    trim: true
  },
  movies: [{
    movieId: {
      type: Number,
      required: true
    },
    title: {
      type: String,
      required: true
    },
    poster_path: {
      type: String
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Enforce unique collection name per user
CollectionSchema.index({ userId: 1, name: 1 }, { unique: true });
CollectionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Collection', CollectionSchema);
