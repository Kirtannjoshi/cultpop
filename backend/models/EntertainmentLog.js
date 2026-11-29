const mongoose = require('mongoose');

const EntertainmentLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mediaId: {
      type: String,
      required: true,
      trim: true,
    },
    mediaType: {
      type: String,
      enum: ['movie', 'tv', 'music', 'book', 'game'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    posterUrl: {
      type: String,
      default: '',
    },
    releaseYear: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['completed', 'in_progress', 'planned', 'dropped'],
      default: 'completed',
    },
    rating: {
      type: Number,
      min: 0.5,
      max: 5,
    },
    review: {
      type: String,
      default: '',
    },
    isLiked: {
      type: Boolean,
      default: false,
    },
    isRevisit: {
      type: Boolean,
      default: false,
    },
    genres: [
      {
        type: String,
      },
    ],
    externalIds: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    loggedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

EntertainmentLogSchema.index({ userId: 1, mediaType: 1, mediaId: 1 }, { unique: true });
EntertainmentLogSchema.index({ userId: 1, loggedAt: -1 });
EntertainmentLogSchema.index({ mediaType: 1, loggedAt: -1 });

module.exports =
  mongoose.models.EntertainmentLog ||
  mongoose.model('EntertainmentLog', EntertainmentLogSchema);
