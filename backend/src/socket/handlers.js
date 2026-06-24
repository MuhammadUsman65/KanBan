const Board = require('../models/Board')
const List = require('../models/List')
const Card = require('../models/Card')
const Activity = require('../models/Activity')

// Helper: save an activity and broadcast it to the room
async function logActivity(io, boardId, text) {
  try {
    const activity = await Activity.create({ boardId, text })
    // Keep the collection lean - delete oldest if over 200
    const count = await Activity.countDocuments({ boardId })
    if (count > 200) {
      const oldest = await Activity.find({ boardId })
        .sort({ createdAt: 1 })
        .limit(count - 200)
      await Activity.deleteMany({ _id: { $in: oldest.map(a => a._id) } })
    }
    io.to(boardId.toString()).emit('activity:new', activity)
  } catch (_) {}
}

// Helper: reassign clean positions (1000, 2000, 3000...) to a set of docs
// after a reorder. Returns the updated docs.
async function reassignPositions(Model, filter, orderedIds) {
  const updates = orderedIds.map((id, idx) =>
    Model.findByIdAndUpdate(id, { position: (idx + 1) * 1000 }, { new: true })
  )
  return Promise.all(updates)
}

// Helper: next position at the end of a list
async function nextPosition(Model, filter) {
  const last = await Model.findOne(filter).sort({ position: -1 })
  return last ? last.position + 1000 : 1000
}

module.exports = function registerSocketHandlers(io, socket) {
  // ─── Board room ───────────────────────────────────────────────────────────

  socket.on('board:join', async (shareId, ack) => {
    try {
      const board = await Board.findOne({ shareId })
      if (!board) return ack?.({ error: 'Board not found.' })
      socket.join(board._id.toString())
      ack?.({ ok: true, boardId: board._id })
    } catch (err) {
      ack?.({ error: 'Failed to join board.' })
    }
  })

  // ─── Lists ────────────────────────────────────────────────────────────────

  socket.on('list:create', async ({ boardId, title }, ack) => {
    try {
      if (!title?.trim()) return ack?.({ error: 'Title required.' })
      const position = await nextPosition(List, { boardId })
      const list = await List.create({
        boardId,
        title: title.trim().slice(0, 100),
        position,
      })
      io.to(boardId).emit('list:created', list)
      logActivity(io, boardId, `Added list "${list.title}"`)
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to create list.' })
    }
  })

  socket.on('list:update', async ({ listId, title }, ack) => {
    try {
      if (!title?.trim()) return ack?.({ error: 'Title required.' })
      const list = await List.findByIdAndUpdate(
        listId,
        { title: title.trim().slice(0, 100) },
        { new: true }
      )
      if (!list) return ack?.({ error: 'List not found.' })
      io.to(list.boardId.toString()).emit('list:updated', list)
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to update list.' })
    }
  })

  socket.on('list:delete', async ({ listId, boardId }, ack) => {
    try {
      const list = await List.findByIdAndDelete(listId)
      if (!list) return ack?.({ error: 'List not found.' })
      // Cascade delete all cards in this list
      await Card.deleteMany({ listId })
      io.to(boardId).emit('list:deleted', { listId, boardId })
      logActivity(io, boardId, `Deleted list "${list.title}"`)
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to delete list.' })
    }
  })

  // orderedIds: the full array of list IDs in the new desired order
  socket.on('lists:reorder', async ({ boardId, orderedIds }, ack) => {
    try {
      const lists = await reassignPositions(List, { boardId }, orderedIds)
      io.to(boardId).emit('lists:reordered', lists.filter(Boolean))
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to reorder lists.' })
    }
  })

  // ─── Cards ────────────────────────────────────────────────────────────────

  socket.on('card:create', async ({ listId, boardId, title }, ack) => {
    try {
      if (!title?.trim()) return ack?.({ error: 'Title required.' })
      const position = await nextPosition(Card, { listId })
      const card = await Card.create({
        listId,
        boardId,
        title: title.trim().slice(0, 200),
        position,
      })
      io.to(boardId).emit('card:created', card)

      const list = await List.findById(listId)
      logActivity(io, boardId, `Added card "${card.title}" to "${list?.title}"`)
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to create card.' })
    }
  })

  socket.on('card:update', async ({ cardId, title, description }, ack) => {
    try {
      const updates = {}
      if (title !== undefined) updates.title = title.trim().slice(0, 200)
      if (description !== undefined) updates.description = description.slice(0, 5000)
      const card = await Card.findByIdAndUpdate(cardId, updates, { new: true })
      if (!card) return ack?.({ error: 'Card not found.' })
      io.to(card.boardId.toString()).emit('card:updated', card)
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to update card.' })
    }
  })

  socket.on('card:delete', async ({ cardId, boardId }, ack) => {
    try {
      const card = await Card.findByIdAndDelete(cardId)
      if (!card) return ack?.({ error: 'Card not found.' })
      io.to(boardId).emit('card:deleted', { cardId, listId: card.listId.toString() })
      logActivity(io, boardId, `Deleted card "${card.title}"`)
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to delete card.' })
    }
  })

  // card:move handles both reordering within a list AND moving between lists.
  // orderedIds: the full new order of card IDs in the destination list.
  socket.on('card:move', async ({ cardId, fromListId, toListId, boardId, orderedIds }, ack) => {
    try {
      // Update the card's listId first if it changed lists
      if (fromListId !== toListId) {
        await Card.findByIdAndUpdate(cardId, { listId: toListId })
      }

      // Reassign positions for all cards in the destination list
      const updatedCards = await reassignPositions(Card, { listId: toListId }, orderedIds)

      io.to(boardId).emit('card:moved', {
        cardId,
        fromListId,
        toListId,
        updatedCards: updatedCards.filter(Boolean),
      })

      if (fromListId !== toListId) {
        const [card, fromList, toList] = await Promise.all([
          Card.findById(cardId),
          List.findById(fromListId),
          List.findById(toListId),
        ])
        logActivity(io, boardId, `Moved card "${card?.title}" from "${fromList?.title}" to "${toList?.title}"`)
      }

      ack?.({ ok: true })
    } catch (err) {
      ack?.({ error: 'Failed to move card.' })
    }
  })
}
