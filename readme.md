# Kanban Board

A real-time collaborative Kanban board built with the MERN stack and Socket.io. You create a board, share the link, and anyone with it can join and collaborate instantly. No accounts, no login, no friction.

---

## What it does

- Create boards and share them via a single link
- Boards have lists, lists have cards (the classic Kanban structure)
- Drag and drop to reorder cards within a list, move cards between lists, and reorder lists
- Everything syncs in real time across all open tabs and browsers via Socket.io rooms
- Optimistic UI updates so the drag feels instant, with automatic rollback if the server rejects the change
- Click any card to open a detail view and add a description
- Activity log shows a live feed of what has happened on the board
- Recent boards are saved locally so you can get back to them quickly

---

## Tech stack

**Frontend**

- React (Vite)
- React Router v6
- dnd-kit (drag and drop)
- Zustand (global state)
- Socket.io client

**Backend**

- Node.js with Express
- Socket.io
- MongoDB with Mongoose
- No auth library needed (the board share ID is the access control)

---

## Project structure

```
Kanban-Board/
├── backend/
│   ├── src/
│   │   ├── index.js              # Express + Socket.io server entry point
│   │   ├── models/
│   │   │   ├── Board.js          # title, shareId, color
│   │   │   ├── List.js           # boardId, title, position
│   │   │   ├── Card.js           # listId, boardId, title, description, position
│   │   │   └── Activity.js       # boardId, text, createdAt
│   │   ├── routes/
│   │   │   └── boards.js         # POST /api/boards, GET /api/boards/:shareId
│   │   └── socket/
│   │       └── handlers.js       # all real-time event handlers
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Home.jsx           # create or join a board
    │   │   └── BoardPage.jsx      # loads board data and manages socket connection
    │   ├── components/
    │   │   ├── Board.jsx          # DnD context, list layout, drag logic
    │   │   ├── BoardList.jsx      # individual list with cards
    │   │   ├── BoardCard.jsx      # sortable card component
    │   │   ├── CardModal.jsx      # card detail view with description editing
    │   │   └── ActivityLog.jsx    # live activity sidebar
    │   ├── store/
    │   │   └── index.js           # Zustand store with optimistic update helpers
    │   ├── lib/
    │   │   ├── api.js             # axios REST client
    │   │   └── socket.js          # socket.io client singleton
    │   └── main.jsx
    └── package.json
```

---

## How the real-time sync works

This is the core engineering story of the project, so it is worth explaining.

The board page loads initial data once via a REST call. After that, everything goes through Socket.io. When a user does something (moves a card, adds a list, renames something), two things happen at the same time:

1. The local Zustand store updates immediately so the UI responds without any delay. This is the optimistic update.
2. A socket event fires to the server with an acknowledgment callback.

The server validates the action, writes it to MongoDB, then broadcasts the confirmed result to everyone in the board room, including the original sender. All clients (including the one who made the change) apply the authoritative server state when the broadcast arrives.

If the server returns an error in the acknowledgment callback, the client restores its previous snapshot and the UI rolls back to where it was before the action. The user sees the change undo itself cleanly rather than getting stuck in a broken state.

---

## Getting started

### Requirements

- Node.js 18 or higher
- MongoDB Atlas free tier or a local MongoDB instance

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and fill in your MongoDB URI:

```
PORT=4000
MONGODB_URI=mongodb://localhost:27017/kanban
CLIENT_URL=http://localhost:5173
```

Start the server:

```bash
npm run dev
```

Check it is running at `http://localhost:4000/api/health`. You should get back `{"status":"ok"}`.

### Frontend

```bash
cd frontend
npm install
```

Create a `.env` file in the `frontend/` folder:

```
VITE_API_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:5173`, create a board, and open the same link in another tab. Anything you do on one tab shows up on the other in real time.

---

## API endpoints

There are only two REST endpoints. Everything else happens through Socket.io.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/boards` | Create a board |
| GET | `/api/boards/:shareId` | Load a board with all its lists, cards, and recent activity |

### Socket.io events

**Client sends:**

| Event | Payload | What it does |
|-------|---------|--------------|
| `board:join` | shareId | Joins the board room |
| `list:create` | boardId, title | Creates a new list |
| `list:update` | listId, title | Renames a list |
| `list:delete` | listId, boardId | Deletes list and all its cards |
| `lists:reorder` | boardId, orderedIds | Saves new list order after drag |
| `card:create` | listId, boardId, title | Creates a new card |
| `card:update` | cardId, title, description | Updates card content |
| `card:delete` | cardId, boardId | Deletes a card |
| `card:move` | cardId, fromListId, toListId, boardId, orderedIds | Moves card within or between lists |

**Server broadcasts to room:**

| Event | When |
|-------|------|
| `list:created` | A list was added |
| `list:updated` | A list was renamed |
| `list:deleted` | A list was deleted |
| `lists:reordered` | Lists were reordered |
| `card:created` | A card was added |
| `card:updated` | A card was edited |
| `card:deleted` | A card was deleted |
| `card:moved` | A card was moved |
| `activity:new` | Any board action that generates an activity entry |

---

## License

Built as a portfolio project by Muhammad Usman.