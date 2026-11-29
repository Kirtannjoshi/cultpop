const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isBanned: {
    type: Boolean,
    default: false
  },
  lastActiveAt: {
    type: Date,
    default: Date.now
  },
  displayName: {
    type: String,
    default: ''
  },
  bio: {
    type: String,
    default: ''
  },
  socialLinks: {
    instagram: { type: String, default: '' },
    twitter: { type: String, default: '' },
    letterboxd: { type: String, default: '' },
    spotify: { type: String, default: '' },
    website: { type: String, default: '' }
  },
  privacy: {
    isPublicProfile: { type: Boolean, default: true },
    showActivity: { type: Boolean, default: true },
    showWatchlist: { type: Boolean, default: true },
    allowMessages: { type: Boolean, default: true }
  },
  notifications: {
    likes: { type: Boolean, default: true },
    followers: { type: Boolean, default: true },
    messages: { type: Boolean, default: true },
    friendRequests: { type: Boolean, default: true },
    announcements: { type: Boolean, default: true }
  },
  // Genre affinity map: { "28": 12, "878": 8 } = watched 12 Action, 8 Sci-Fi movies
  genreAffinities: {
    type: Map,
    of: Number,
    default: {}
  },
  // Followed actors, directors, composers, and filmmakers
  followedArtists: {
    type: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        role: { type: String, default: 'Artist' },
        profile_path: { type: String, default: '' },
        followedAt: { type: Date, default: Date.now }
      }
    ],
    default: []
  },
  following: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    default: []
  },
  followers: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    default: []
  }
});

// Optimized query indexes
UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', UserSchema);

