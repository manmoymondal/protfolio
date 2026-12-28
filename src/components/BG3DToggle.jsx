export default function BG3DToggle({ mode, onCycle }) {
  return (
    <button
      type="button"
      className="bg-3d-toggle"
      aria-pressed={mode !== "OFF"}
      onClick={onCycle}
      title="Cycle background quality: ON / LOW / OFF"
    >
      3D: {mode}
    </button>
  );
}
