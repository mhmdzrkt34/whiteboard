import { Fragment } from "react";
import Modal from "../common/Modal";

const shortcuts = [
  ["V", "Select"],
  ["P", "Pen"],
  ["E", "Eraser"],
  ["R", "Rectangle"],
  ["O", "Circle"],
  ["L", "Line"],
  ["A", "Arrow"],
  ["T", "Text"],
  ["S", "Sticky note"],
  ["Delete / Backspace", "Delete selection"],
  ["Ctrl / Cmd + Z", "Undo"],
  ["Ctrl / Cmd + Shift + Z", "Redo"],
  ["Esc", "Switch to Select"],
  ["Scroll", "Pan canvas"],
  ["Ctrl / Cmd + Scroll", "Zoom canvas"],
];

const HelpModal = ({ onClose }) => {
  return (
    <Modal title="Help & shortcuts" onClose={onClose} width={440}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", rowGap: 10 }}>
        {shortcuts.map(([key, label]) => (
          <Fragment key={label}>
            <span style={{ color: "var(--text-muted)" }}>{label}</span>
            <kbd
              style={{
                justifySelf: "end",
                background: "var(--bg-app)",
                border: "1px solid var(--border)",
                borderRadius: 6,
                padding: "2px 8px",
                fontSize: 12,
                fontFamily: "inherit",
              }}
            >
              {key}
            </kbd>
          </Fragment>
        ))}
      </div>
      <p style={{ marginTop: 18, color: "var(--text-faint)", fontSize: 12 }}>
        Everything you draw is saved automatically to this browser's local storage — nothing
        leaves your device.
      </p>
    </Modal>
  );
};

export default HelpModal;
