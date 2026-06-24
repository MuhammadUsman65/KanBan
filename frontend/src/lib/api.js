import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
});

export const createBoard = (title, color) =>
  api.post("/boards", { title, color }).then((r) => r.data);

export const loadBoard = (shareId) =>
  api.get(`/boards/${shareId}`).then((r) => r.data);
