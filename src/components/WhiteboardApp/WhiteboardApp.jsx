import { useEffect } from "react";
import TopBar from "../TopBar/TopBar";
import Toolbar from "../Toolbar/Toolbar";
import Sidebar from "../Sidebar/Sidebar";
import Canvas from "../Canvas/Canvas";
import { useBoardStore, getCurrentPage } from "../../store/useBoardStore";
import "./WhiteboardApp.css";

const WhiteboardApp = () => {
  const deleteSelected = useBoardStore((s) => s.deleteSelected);
  const undo = useBoardStore((s) => s.undo);
  const redo = useBoardStore((s) => s.redo);
  const setTool = useBoardStore((s) => s.setTool);
  const setSelectedIds = useBoardStore((s) => s.setSelectedIds);
  const clearSelection = useBoardStore((s) => s.clearSelection);
  const selectedIds = useBoardStore((s) => s.selectedIds);
  const editingId = useBoardStore((s) => s.editingId);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable;
      if (isTyping) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const page = getCurrentPage(useBoardStore.getState());
        setSelectedIds(page.elements.map((el) => el.id));
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length && !editingId) {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === "Escape") {
        clearSelection();
        setTool("select");
      } else if (!mod) {
        const map = {
          v: "select",
          p: "pen",
          e: "eraser",
          r: "rectangle",
          o: "circle",
          l: "line",
          a: "arrow",
          t: "text",
          s: "sticky",
        };
        const tool = map[e.key.toLowerCase()];
        if (tool) setTool(tool);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteSelected, undo, redo, setTool, setSelectedIds, clearSelection, selectedIds, editingId]);

  return (
    <div className="wb-app">
      <TopBar />
      <div className="wb-app__body">
        <Toolbar />
        <Canvas />
        <Sidebar />
      </div>
    </div>
  );
};

export default WhiteboardApp;
