import { useEffect, useState } from "react";
import { LandingHero } from "./components/LandingHero";
import { Navbar } from "./components/Navbar";
import { QrDropPopup } from "./components/QrDropPopup";
import { TabBar } from "./components/TabBar";
import { DonatePage } from "./pages/DonatePage";
import { SttPage } from "./pages/SttPage";
import { TtsPage } from "./pages/TtsPage";
import { VoiceClonePage } from "./pages/VoiceClonePage";
import type { AppRoute } from "./types";

const routePaths: Record<Exclude<AppRoute, "home">, string> = {
  tts: "/tts",
  stt: "/stt",
  clone: "/voice-clone",
  donate: "/donate",
};

function routeFromPath(): AppRoute {
  if (window.location.pathname === "/") return "home";
  return (Object.entries(routePaths).find(([, path]) => path === window.location.pathname)?.[0] as AppRoute | undefined) || "home";
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => routeFromPath());
  const [qrVisible, setQrVisible] = useState(false);
  const [qrLeaving, setQrLeaving] = useState(false);

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeQrDrop();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  function navigate(nextRoute: AppRoute) {
    const nextPath = nextRoute === "home" ? "/" : routePaths[nextRoute];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ route: nextRoute }, "", nextPath);
    }
    setRoute(nextRoute);
  }

  function showQrDrop() {
    setQrLeaving(false);
    setQrVisible(true);
  }

  function showQrDropAfterAudio(audio: HTMLAudioElement | null) {
    if (!audio) {
      showQrDrop();
      return;
    }

    audio.onended = () => window.setTimeout(showQrDrop, 800);
    audio.onerror = () => window.setTimeout(showQrDrop, 1600);
  }

  function showQrDropAfterDownload() {
    window.setTimeout(showQrDrop, 700);
  }

  function closeQrDrop() {
    setQrLeaving(true);
    window.setTimeout(() => {
      setQrVisible(false);
      setQrLeaving(false);
    }, 360);
  }

  return (
    <>
      <Navbar />
      {route === "home" && <LandingHero onNavigate={navigate} />}
      <TabBar activeRoute={route} onNavigate={navigate} />
      <main className="main-content">
        <div className="main-container">
          {route === "tts" && <TtsPage onAudioReady={showQrDropAfterAudio} onDownload={showQrDropAfterDownload} />}
          {route === "stt" && <SttPage onResult={showQrDrop} />}
          {route === "clone" && <VoiceClonePage onAudioReady={showQrDropAfterAudio} onDownload={showQrDropAfterDownload} />}
          {route === "donate" && <DonatePage />}
        </div>
      </main>
      <footer className="footer">
        <div className="footer-container">
          <p className="footer-text">Ép Chữ AI — Powered by Edge TTS, Faster Whisper & một chiếc server đang gồng</p>
        </div>
      </footer>
      <QrDropPopup visible={qrVisible} leaving={qrLeaving} onClose={closeQrDrop} />
    </>
  );
}
