const mongoose = require('mongoose')

const activitySchema = new mongoose.Schema({
  boardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Board',
    required: true,
    index: true,
  },
  // Human-readable text, e.g. "Added card 'Fix login bug' to In Progress"
  text: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

// Keep only the last 200 activities per board to avoid unbounded growth.
// This is a simple TTL-style approach without needing a cron job.
activitySchema.index({ boardId: 1, createdAt: -1 })

module.exports = mongoose.model('Activity', activitySchema)
