const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  senderId: { type: String, required: true, index: true },
  senderUsername: { type: String, required: true },
  recipientId: { type: String, required: true, index: true },
  recipientUsername: { type: String, required: true },
  text: { type: String, required: true, trim: true, maxlength: 2000 },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now, index: true },
});

MessageSchema.index({ senderId: 1, recipientId: 1, createdAt: -1 });

module.exports = mongoose.model('Message', MessageSchema);

