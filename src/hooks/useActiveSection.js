import { useEffect, useState } from "react";

/**
 * Returns the id of the section currently in view.
 * Any element with [data-section] is picked up automatically, so new sections
 * wire themselves up. At the bottom of the page the last section wins, which
 * keeps short closing sections (notes, contact) highlighted correctly.
 */
export default function useActiveSection(defaultSection = "intro") {
  const [active, setActive] = useState(defaultSection);

  useEffect(() => {
    const update = () => {
      const nodes = Array.from(document.querySelectorAll("[data-section]"));
      if (!nodes.length) return;

      const doc = document.documentElement;
      const atBottom =
        window.innerHeight + window.scrollY >= doc.scrollHeight - 4;

      if (atBottom) {
        setActive(nodes[nodes.length - 1].getAttribute("data-section"));
        return;
      }

      // A section becomes active once its top passes ~32% down the viewport.
      const line = window.innerHeight * 0.32;
      let current = nodes[0].getAttribute("data-section");

      nodes.forEach((node) => {
        if (node.getBoundingClientRect().top <= line) {
          current = node.getAttribute("data-section");
        }
      });

      setActive(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("hashchange", update);
    };
  }, []);

  return active;
}
