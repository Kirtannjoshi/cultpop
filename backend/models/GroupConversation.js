const mongoose = require('mongoose');

const GroupConversationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    creatorId: {
      type: String,
      required: true,
    },
    creatorUsername: {
      type: String,
      default: 'cinephile',
    },
    members: [
      {
        id: { type: String, required: true },
        username: { type: String, required: true },
      },
    ],
    messages: [
      {
        senderId: { type: String, required: true },
        senderUsername: { type: String, required: true },
        text: { type: String, required: true, maxlength: 2000 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

GroupConversationSchema.index({ 'members.id': 1, lastMessageAt: -1 });

module.exports =
  mongoose.models.GroupConversation ||
  mongoose.model('GroupConversation', GroupConversationSchema);

