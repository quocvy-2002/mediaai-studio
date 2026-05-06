import type { AppRoute } from "../types";

interface TabBarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const tabs: Array<{ route: AppRoute; label: string }> = [
  { route: "tts", label: "🔊 Chữ → Giọng" },
  { route: "stt", label: "🎤 Giọng → Chữ" },
  { route: "clone", label: "🧬 Nhân bản giọng" },
  { route: "donate", label: "💖 Cúng dường" },
];

export function TabBar({ activeRoute, onNavigate }: TabBarProps) {
  return (
    <div className="tab-bar">
      <div className="tab-bar-container">
        {tabs.map((tab) => (
          <button
            key={tab.route}
            className={`tab-btn ${activeRoute === tab.route ? "active" : ""}`}
            type="button"
            onClick={() => onNavigate(tab.route)}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
