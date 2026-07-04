import { create } from "zustand";
import { uid } from "../utils/id";
import { loadState, saveState, getStorageBytes } from "../utils/storage";

const MAX_HISTORY = 50;

function makePage(name = "Page 1") {
  return { id: uid(), name, elements: [] };
}

function makeDefaultState() {
  const page = makePage("Page 1");
  return {
    boardName: "My Whiteboard",
    pages: [page],
    currentPageId: page.id,
    background: true,
    showGrid: true,
    snapToGrid: false,
    viewport: { scale: 1, x: 0, y: 0 },
  };
}

function loadPersisted() {
  const saved = loadState();
  if (saved && Array.isArray(saved.pages) && saved.pages.length > 0) {
    return {
      boardName: saved.boardName || "My Whiteboard",
      pages: saved.pages,
      currentPageId: saved.pages.some((p) => p.id === saved.currentPageId)
        ? saved.currentPageId
        : saved.pages[0].id,
      background: saved.background ?? true,
      showGrid: saved.showGrid ?? true,
      snapToGrid: saved.snapToGrid ?? false,
      viewport: saved.viewport || { scale: 1, x: 0, y: 0 },
    };
  }
  return makeDefaultState();
}

const initial = loadPersisted();

let saveTimer = null;
function schedulePersist(get, set) {
  set({ saveStatus: "saving" });
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const s = get();
    saveState({
      boardName: s.boardName,
      pages: s.pages,
      currentPageId: s.currentPageId,
      background: s.background,
      showGrid: s.showGrid,
      snapToGrid: s.snapToGrid,
      viewport: s.viewport,
    });
    set({ saveStatus: "saved", storageBytes: getStorageBytes() });
  }, 400);
}

export const useBoardStore = create((set, get) => ({
  boardName: initial.boardName,
  pages: initial.pages,
  currentPageId: initial.currentPageId,
  background: initial.background,
  showGrid: initial.showGrid,
  snapToGrid: initial.snapToGrid,
  viewport: initial.viewport,

  tool: "select",
  color: "#2b2b2b",
  thickness: 2,
  selectedIds: [],
  editingId: null,
  saveStatus: "saved",
  storageBytes: getStorageBytes(),

  past: [],
  future: [],

  setTool: (tool) => set({ tool, selectedIds: [], editingId: null }),

  setColor: (color) => {
    const s = get();
    set({ color });
    if (s.selectedIds.length) {
      const page = s.pages.find((p) => p.id === s.currentPageId);
      const targets = page ? page.elements.filter((e) => s.selectedIds.includes(e.id)) : [];
      if (targets.length) {
        get().pushHistory();
        targets.forEach((el) => {
          const key = el.type === "text" ? "fill" : "stroke";
          get().updateElement(el.id, { [key]: color });
        });
        get().commitElementChange();
      }
    }
  },

  setThickness: (thickness) => {
    const s = get();
    set({ thickness });
    if (s.selectedIds.length) {
      const page = s.pages.find((p) => p.id === s.currentPageId);
      const targets = page
        ? page.elements.filter(
            (e) => s.selectedIds.includes(e.id) && !["text", "sticky", "image"].includes(e.type)
          )
        : [];
      if (targets.length) {
        get().pushHistory();
        targets.forEach((el) => get().updateElement(el.id, { strokeWidth: thickness }));
        get().commitElementChange();
      }
    }
  },

  setSelectedIds: (ids) => set({ selectedIds: ids }),
  selectOnly: (id) => set({ selectedIds: id ? [id] : [] }),
  toggleSelected: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((x) => x !== id)
        : [...s.selectedIds, id],
    })),
  clearSelection: () => set({ selectedIds: [] }),

  setEditingId: (id) => set({ editingId: id }),

  setBoardName: (name) => {
    set({ boardName: name });
    schedulePersist(get, set);
  },

  setViewport: (viewport) => {
    set({ viewport });
    schedulePersist(get, set);
  },

  toggleBackground: () => {
    set((s) => ({ background: !s.background }));
    schedulePersist(get, set);
  },
  toggleGrid: () => {
    set((s) => ({ showGrid: !s.showGrid }));
    schedulePersist(get, set);
  },
  toggleSnap: () => {
    set((s) => ({ snapToGrid: !s.snapToGrid }));
    schedulePersist(get, set);
  },

  addPage: () => {
    const s = get();
    const page = makePage(`Page ${s.pages.length + 1}`);
    set({ pages: [...s.pages, page], currentPageId: page.id, selectedIds: [] });
    schedulePersist(get, set);
  },

  switchPage: (id) => set({ currentPageId: id, selectedIds: [], editingId: null }),

  deletePage: (id) => {
    const s = get();
    if (s.pages.length <= 1) return;
    const idx = s.pages.findIndex((p) => p.id === id);
    const pages = s.pages.filter((p) => p.id !== id);
    const currentPageId =
      s.currentPageId === id ? pages[Math.max(0, idx - 1)].id : s.currentPageId;
    set({ pages, currentPageId, selectedIds: [] });
    schedulePersist(get, set);
  },

  renamePage: (id, name) => {
    set((s) => ({ pages: s.pages.map((p) => (p.id === id ? { ...p, name } : p)) }));
    schedulePersist(get, set);
  },

  pushHistory: () => {
    const s = get();
    const snapshot = JSON.stringify(s.pages);
    set({ past: [...s.past.slice(-(MAX_HISTORY - 1)), snapshot], future: [] });
  },

  addElement: (element) => {
    get().pushHistory();
    const s = get();
    set({
      pages: s.pages.map((p) =>
        p.id === s.currentPageId ? { ...p, elements: [...p.elements, element] } : p
      ),
    });
    schedulePersist(get, set);
  },

  updateElement: (id, patch) => {
    const s = get();
    set({
      pages: s.pages.map((p) =>
        p.id === s.currentPageId
          ? { ...p, elements: p.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)) }
          : p
      ),
    });
  },

  commitElementChange: () => {
    schedulePersist(get, set);
  },

  removeElement: (id) => {
    const s = get();
    set({
      pages: s.pages.map((p) =>
        p.id === s.currentPageId ? { ...p, elements: p.elements.filter((el) => el.id !== id) } : p
      ),
      selectedIds: s.selectedIds.filter((x) => x !== id),
    });
  },

  deleteSelected: () => {
    const s = get();
    if (!s.selectedIds.length) return;
    get().pushHistory();
    const idsSet = new Set(s.selectedIds);
    set((st) => ({
      pages: st.pages.map((p) =>
        p.id === st.currentPageId
          ? { ...p, elements: p.elements.filter((el) => !idsSet.has(el.id)) }
          : p
      ),
      selectedIds: [],
    }));
    schedulePersist(get, set);
  },

  clearBoard: () => {
    get().pushHistory();
    const s = get();
    set({
      pages: s.pages.map((p) => (p.id === s.currentPageId ? { ...p, elements: [] } : p)),
      selectedIds: [],
    });
    schedulePersist(get, set);
  },

  newBoard: () => {
    const fresh = makeDefaultState();
    set({ ...fresh, tool: "select", selectedIds: [], editingId: null, past: [], future: [] });
    schedulePersist(get, set);
  },

  undo: () => {
    const s = get();
    if (!s.past.length) return;
    const previous = s.past[s.past.length - 1];
    set({
      pages: JSON.parse(previous),
      past: s.past.slice(0, -1),
      future: [...s.future, JSON.stringify(s.pages)],
      selectedIds: [],
    });
    schedulePersist(get, set);
  },

  redo: () => {
    const s = get();
    if (!s.future.length) return;
    const next = s.future[s.future.length - 1];
    set({
      pages: JSON.parse(next),
      future: s.future.slice(0, -1),
      past: [...s.past, JSON.stringify(s.pages)],
      selectedIds: [],
    });
    schedulePersist(get, set);
  },

  importData: (data) => {
    const fallback = makeDefaultState();
    const pages = data.pages && data.pages.length ? data.pages : fallback.pages;
    set({
      boardName: data.boardName || "My Whiteboard",
      pages,
      currentPageId: pages[0].id,
      past: [],
      future: [],
      selectedIds: [],
    });
    schedulePersist(get, set);
  },
}));

export function getCurrentPage(state) {
  return state.pages.find((p) => p.id === state.currentPageId) || state.pages[0];
}
