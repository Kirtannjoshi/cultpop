const mongoose = require('mongoose');

const WatchlistSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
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
  vote_average: {
    type: Number
  },
  release_date: {
    type: String
  },
  listType: {
    type: String,
    enum: ['watchlist', 'watch_later'],
    default: 'watchlist'
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
});

// Enforce unique movie per user per list type
WatchlistSchema.index({ userId: 1, movieId: 1, listType: 1 }, { unique: true });

module.exports = mongoose.model('Watchlist', WatchlistSchema);
