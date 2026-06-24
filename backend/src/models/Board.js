const mongoose = require('mongoose')
const { randomBytes } = require('crypto')

const boardSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100,
  },
  // shareId goes in the URL — anyone with it can access the board.
  // No auth means the board ID is the access control, like Figma view-only links.
  shareId: {
    type: String,
    unique: true,
    default: () => randomBytes(5).toString('hex'), // 10-char hex
  },
  color: {
    type: String,
    default: '#6366F1',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

module.exports = mongoose.model('Board', boardSchema)
