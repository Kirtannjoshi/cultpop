const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  reporterId: { type: String, required: true },
  reporterUsername: { type: String, default: 'Anonymous' },
  targetType: { type: String, enum: ['user', 'review', 'post', 'comment'], required: true },
  targetId: { type: String, required: true },
  reason: { type: String, required: true },
  details: { type: String, default: '' },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
  createdAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
});

module.exports = mongoose.model('Report', ReportSchema);

