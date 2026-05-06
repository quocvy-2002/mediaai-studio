interface LandingHeroProps {
  onNavigate: (route: "tts" | "donate") => void;
}

export function LandingHero({ onNavigate }: LandingHeroProps) {
  return (
    <section className="hero">
      <div className="hero-container hero-grid">
        <div className="hero-copy">
          <div className="hero-badge-row">
            <span className="hero-badge">⚡ AI voice studio</span>
            <span className="hero-badge hero-badge--hot">Gen Z edition</span>
          </div>
          <h1 className="hero-title">
            Ép chữ ra giọng
            <br />
            <span className="gradient-text">nghe dính như trend</span>
          </h1>
          <p className="hero-subtitle">
            Tạo voice, gỡ băng, clone giọng và nhận donate trong một chiếc web xịn mịn — mở lên là làm content liền.
          </p>
          <div className="hero-actions">
            <button className="btn-primary hero-cta" type="button" onClick={() => onNavigate("tts")}>
              🔊 Rặn chữ ngay
            </button>
            <button className="btn-secondary hero-cta" type="button" onClick={() => onNavigate("donate")}>
              💖 Nuôi server
            </button>
          </div>
          <div className="hero-chip-row">
            <span className="feature-chip">Không đăng ký</span>
            <span className="feature-chip">Giọng đa ngôn ngữ</span>
            <span className="feature-chip">Upload bill donate</span>
          </div>
        </div>
        <div className="hero-showcase" aria-hidden="true">
          <div className="showcase-card showcase-card--main">
            <span>Now cooking</span>
            <strong>Text → Voice</strong>
            <div className="showcase-wave">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="showcase-card showcase-card--mini">🎤 STT ready</div>
          <div className="showcase-card showcase-card--mini second">🧬 Clone vibe</div>
        </div>
      </div>
    </section>
  );
}
