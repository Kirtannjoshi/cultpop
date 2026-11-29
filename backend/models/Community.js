const mongoose = require('mongoose');

const CommunitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: 280,
    },
    category: {
      type: String,
      enum: ['cinema', 'music', 'books', 'games', 'general'],
      default: 'general',
    },
    creatorId: {
      type: String,
      required: true,
    },
    creatorUsername: {
      type: String,
      default: 'cinephile',
    },
    members: {
      type: [String],
      default: [],
    },
    memberCount: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

CommunitySchema.index({ memberCount: -1, createdAt: -1 });
CommunitySchema.index({ name: 'text', description: 'text' });

module.exports =
  mongoose.models.Community || mongoose.model('Community', CommunitySchema);

