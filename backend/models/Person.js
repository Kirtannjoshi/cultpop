const mongoose = require('mongoose');

const PersonSchema = new mongoose.Schema(
  {
    canonicalId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    primaryRole: {
      type: String,
      enum: ['actor', 'director', 'musician', 'author', 'creator'],
      default: 'creator',
    },
    roles: [
      {
        type: String,
      },
    ],
    biography: {
      type: String,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    birthDate: {
      type: String,
      default: '',
    },
    placeOfBirth: {
      type: String,
      default: '',
    },
    externalIds: {
      tmdb: { type: String },
      imdb: { type: String },
      itunes: { type: String },
      spotify: { type: String },
      wikipedia: { type: String },
      instagram: { type: String },
      twitter: { type: String },
    },
    knownFor: [
      {
        mediaId: { type: String },
        mediaType: { type: String, enum: ['movie', 'tv', 'music', 'book', 'game'] },
        title: { type: String },
        role: { type: String },
        year: { type: String },
        posterUrl: { type: String },
      },
    ],
  },
  { timestamps: true }
);

PersonSchema.index({ name: 'text' });

module.exports = mongoose.models.Person || mongoose.model('Person', PersonSchema);
