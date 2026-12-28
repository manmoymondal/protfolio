import { useState, useEffect, useRef } from "react";

export default function WelcomeModal() {
  const [isOpen, setIsOpen] = useState(
    () => !localStorage.getItem("manmoy_portfolio_welcomed")
  );
  const [typedText, setTypedText] = useState("");
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiRef = useRef(null);

  const welcomeMessage =
    "I'm a Backend & AI Agent Developer building scalable systems and intelligent agents. Feel free to explore my projects and get in touch.";

  useEffect(() => {
    if (!isOpen) return;
    localStorage.setItem("manmoy_portfolio_welcomed", "1");
    setShowConfetti(true);

    // Typewriter effect
    let i = 0;
    const timer = setInterval(() => {
      setTypedText((prev) => {
        if (prev.length >= welcomeMessage.length) {
          clearInterval(timer);
          return prev;
        }
        return welcomeMessage.slice(0, prev.length + 1);
      });
    }, 35);

    return () => clearInterval(timer);
  }, [isOpen, welcomeMessage]);

  // Hide confetti after animation
  useEffect(() => {
    if (!showConfetti) return;
    const t = setTimeout(() => setShowConfetti(false), 2500);
    return () => clearTimeout(t);
  }, [showConfetti]);

  if (!isOpen) return null;

  return (
    <div className="welcome-overlay" onClick={() => setIsOpen(false)}>
      <div
        className="welcome-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="welcome-icon">👋</div>
        <h2 className="welcome-title">Welcome to Manmoy Mondal's Portfolio</h2>
        <p className="welcome-text" ref={confettiRef}>
          {typedText}
          {typedText.length < welcomeMessage.length && (
            <span className="typing-cursor">|</span>
          )}
        </p>
        <button className="welcome-btn" onClick={() => setIsOpen(false)}>
          Enter Portfolio
        </button>
      </div>

      {showConfetti && (
        <div className="confetti-container" aria-hidden="true">
          {[...Array(60)].map((_, i) => (
            <div
              key={i}
              className="confetti"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${-10 - Math.random() * 20}%`,
                backgroundColor: `hsl(${Math.random() * 360}, 70%, 60%)`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${1.5 + Math.random() * 1.5}s`,
                width: `${6 + Math.random() * 8}px`,
                height: `${6 + Math.random() * 8}px`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
