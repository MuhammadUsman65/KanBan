/* eslint-disable no-unused-vars */
import { create } from "zustand";

const useStore = create((set, get) => ({
  board: null,
  lists: [],
  cards: {}, // keyed by listId: { [listId]: Card[] }
  activities: [],
  loading: false,
  error: null,

  setBoard: (board) => set({ board }),

  setInitialData: ({ board, lists, cards, activities }) => {
    // Group cards by listId
    const cardsByList = {};
    lists.forEach((l) => {
      cardsByList[l._id] = [];
    });
    cards.forEach((c) => {
      if (!cardsByList[c.listId]) cardsByList[c.listId] = [];
      cardsByList[c.listId].push(c);
    });
    // Sort cards by position within each list
    Object.keys(cardsByList).forEach((lid) => {
      cardsByList[lid].sort((a, b) => a.position - b.position);
    });
    set({
      board,
      lists: [...lists].sort((a, b) => a.position - b.position),
      cards: cardsByList,
      activities,
    });
  },

  // ─── List mutations ──────────────────────────────────────────────────────

  addList: (list) =>
    set((s) => ({
      lists: [...s.lists, list].sort((a, b) => a.position - b.position),
      cards: { ...s.cards, [list._id]: [] },
    })),

  updateList: (updated) =>
    set((s) => ({
      lists: s.lists.map((l) => (l._id === updated._id ? updated : l)),
    })),

  removeList: (listId) =>
    set((s) => {
      const { [listId]: _, ...rest } = s.cards;
      return {
        lists: s.lists.filter((l) => l._id !== listId),
        cards: rest,
      };
    }),

  reorderLists: (lists) =>
    set({
      lists: [...lists].sort((a, b) => a.position - b.position),
    }),

  // Optimistic list reorder — called immediately on drag end
  setListOrder: (orderedIds) =>
    set((s) => {
      const map = Object.fromEntries(s.lists.map((l) => [l._id, l]));
      return { lists: orderedIds.map((id) => map[id]).filter(Boolean) };
    }),

  // ─── Card mutations ──────────────────────────────────────────────────────

  addCard: (card) =>
    set((s) => ({
      cards: {
        ...s.cards,
        [card.listId]: [...(s.cards[card.listId] || []), card].sort(
          (a, b) => a.position - b.position,
        ),
      },
    })),

  updateCard: (updated) =>
    set((s) => ({
      cards: {
        ...s.cards,
        [updated.listId]: (s.cards[updated.listId] || []).map((c) =>
          c._id === updated._id ? updated : c,
        ),
      },
    })),

  removeCard: (cardId, listId) =>
    set((s) => ({
      cards: {
        ...s.cards,
        [listId]: (s.cards[listId] || []).filter((c) => c._id !== cardId),
      },
    })),

  applyCardMove: ({ cardId, fromListId, toListId, updatedCards }) =>
    set((s) => {
      const next = { ...s.cards };

      // Remove card from source list
      if (next[fromListId]) {
        next[fromListId] = next[fromListId].filter((c) => c._id !== cardId);
      }

      // Apply updated positions in destination list
      const destMap = Object.fromEntries(
        (next[toListId] || [])
          .filter((c) => c._id !== cardId)
          .map((c) => [c._id, c]),
      );
      updatedCards.forEach((c) => {
        destMap[c._id] = c;
      });
      next[toListId] = Object.values(destMap).sort(
        (a, b) => a.position - b.position,
      );

      return { cards: next };
    }),

  // Optimistic card move — called immediately on drag end
  optimisticCardMove: (cardId, fromListId, toListId, newOrder) =>
    set((s) => {
      const next = { ...s.cards };
      const card =
        (next[fromListId] || []).find((c) => c._id === cardId) ||
        Object.values(next)
          .flat()
          .find((c) => c._id === cardId);
      if (!card) return s;

      next[fromListId] = (next[fromListId] || []).filter(
        (c) => c._id !== cardId,
      );
      const updatedCard = { ...card, listId: toListId };
      const destList = (next[toListId] || []).filter((c) => c._id !== cardId);
      next[toListId] = newOrder
        .map((id) =>
          id === cardId ? updatedCard : destList.find((c) => c._id === id),
        )
        .filter(Boolean);

      return { cards: next };
    }),

  // ─── Activity ────────────────────────────────────────────────────────────

  addActivity: (activity) =>
    set((s) => ({
      activities: [activity, ...s.activities].slice(0, 50),
    })),

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));

export default useStore;
