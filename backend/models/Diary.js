const mongoose = require('mongoose');

const DiarySchema = new mongoose.Schema({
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
  watchedAt: {
    type: Date,
    default: Date.now
  },
  username: {
    type: String,
    default: 'Anonymous'
  },
  userRating: {
    type: Number
  },
  reviewContent: {
    type: String
  },
  // Genre data stored for affinity calculation (e.g. [{ id: 28, name: "Action" }])
  genres: [
    {
      id: { type: Number },
      name: { type: String }
    }
  ]
});

// Enforce unique log entry per user per movie
DiarySchema.index({ userId: 1, movieId: 1 }, { unique: true });
DiarySchema.index({ userId: 1, watchedAt: -1 });
DiarySchema.index({ watchedAt: -1 });

module.exports = mongoose.model('Diary', DiarySchema);

