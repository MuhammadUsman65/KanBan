const express = require('express')
const router = express.Router()
const Board = require('../models/Board')
const List = require('../models/List')
const Card = require('../models/Card')
const Activity = require('../models/Activity')

// POST /api/boards — create a new board and return it
router.post('/', async (req, res) => {
  try {
    const { title, color } = req.body
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Board title is required.' })
    }
    const board = await Board.create({
      title: title.trim().slice(0, 100),
      color: color || '#6366F1',
    })
    res.status(201).json(board)
  } catch (err) {
    res.status(500).json({ error: 'Failed to create board.' })
  }
})

// GET /api/boards/:shareId — load a board with all its lists and cards
// This is the only REST read endpoint. Everything else is via socket.
router.get('/:shareId', async (req, res) => {
  try {
    const board = await Board.findOne({ shareId: req.params.shareId })
    if (!board) return res.status(404).json({ error: 'Board not found.' })

    const [lists, cards, activities] = await Promise.all([
      List.find({ boardId: board._id }).sort({ position: 1 }),
      Card.find({ boardId: board._id }).sort({ position: 1 }),
      Activity.find({ boardId: board._id }).sort({ createdAt: -1 }).limit(50),
    ])

    res.json({ board, lists, cards, activities })
  } catch (err) {
    res.status(500).json({ error: 'Failed to load board.' })
  }
})

module.exports = router
