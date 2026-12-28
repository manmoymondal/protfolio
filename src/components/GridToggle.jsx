export default function GridToggle({ active, onToggle }) {
  return (
    <button
      type="button"
      className="grid-toggle"
      aria-pressed={active}
      onClick={onToggle}
    >
      GRID: {active ? "ON" : "OFF"}
    </button>
  );
}
