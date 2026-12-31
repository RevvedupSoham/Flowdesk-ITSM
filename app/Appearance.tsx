import { useEffect, useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const root = document.documentElement;
const key = "flowdesk.theme";
function readTheme() {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Storage may be disabled. The switch still works until the page closes.
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
root.dataset.theme = readTheme();

function subscribeTheme(notify: () => void) {
  window.addEventListener("flowdesk-theme", notify);
  return () => window.removeEventListener("flowdesk-theme", notify);
}
export function ThemeSwitch() {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => root.dataset.theme === "dark",
  );
  function toggle() {
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    window.dispatchEvent(new Event("flowdesk-theme"));
    try {
      localStorage.setItem(key, next);
    } catch {}
  }
  return (
    <button
      type="button"
      role="switch"
      aria-label="Dark mode"
      aria-checked={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="themeSwitch"
      onClick={toggle}
    >
      <span aria-hidden="true">
        <Sun size={14} />
        <Moon size={14} />
      </span>
    </button>
  );
}

// Only the visual number interpolates. The button's accessible name always uses the real total.
export function Counter({ total }: { total: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || display === total) {
      setDisplay(total);
      return;
    }
    const start = performance.now();
    let frame: number;
    const finish = () => {
      cancelAnimationFrame(frame);
      setDisplay(total);
    };
    function step(now: number) {
      const progress = Math.min(1, Math.max(0, (now - start) / 420));
      setDisplay(Math.round(total + (display - total) * (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    reduced.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", finish);
    };
  }, [total]);
  return <b aria-hidden="true">{display}</b>;
}

export function QueueSkeleton() {
  return (
    <div role="status" aria-label="Loading tickets" className="queueLoading">
      <div className="metrics" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="metric">
            <i className="bone tile" />
            <div>
              <i className="bone" />
              <i className="bone" />
            </div>
          </div>
        ))}
      </div>
      <article aria-hidden="true">
        <div className="loadingTools">
          <i className="bone" />
          <i className="bone" />
        </div>
        {Array.from({ length: 5 }, (_, i) => (
          <div className="loadingRow" key={i}>
            <i className="bone" />
            <i className="bone" />
            <i className="bone" />
            <i className="bone" />
            <i className="bone" />
            <i className="bone" />
          </div>
        ))}
      </article>
    </div>
  );
}
