export default function GridGuide() {
  return (
    <div className="grid-guide" aria-hidden="true">
      {[...Array(12)].map((_, i) => (
        <span key={i}></span>
      ))}
    </div>
  );
}
