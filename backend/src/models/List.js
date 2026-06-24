const mongoose = require('mongoose')

const listSchema = new mongoose.Schema({
  boardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Board',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100,
  },
  // Gap-based integer positions (1000, 2000, 3000...).
  // Allows inserting between items without reindexing everything.
  // On full reorder via drag-and-drop, server reassigns 1000, 2000, 3000...
  position: {
    type: Number,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

listSchema.index({ boardId: 1, position: 1 })

module.exports = mongoose.model('List', listSchema)
