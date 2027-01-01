import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "../data/music";

const STATE_KEY = "manmoy_portfolio_music_v1";
const PROMPT_DELAY_MS = 700;
const PROMPT_FALLBACK_MS = 3400;
const PROMPT_AUTO_COLLAPSE_MS = 6500;
const PROMPT_SCROLL_COLLAPSE_PX = 90;

const pad = (n) => String(n).padStart(2, "0");

const PROMPT_WAVE = [
  { h: 4, d: 0.92, dl: -0.1 },
  { h: 8, d: 1.08, dl: -0.24 },
  { h: 13, d: 0.84, dl: -0.38 },
  { h: 6, d: 1.18, dl: -0.52 },
  { h: 17, d: 0.78, dl: -0.66 },
  { h: 10, d: 1.02, dl: -0.8 },
  { h: 5, d: 0.88, dl: -0.94 },
  { h: 14, d: 1.14, dl: -1.08 },
  { h: 8, d: 0.82, dl: -1.22 },
  { h: 19, d: 1.06, dl: -1.36 },
  { h: 11, d: 0.9, dl: -1.5 },
  { h: 6, d: 1.2, dl: -1.64 },
  { h: 16, d: 0.8, dl: -1.78 },
  { h: 9, d: 1.04, dl: -1.92 },
  { h: 4, d: 0.94, dl: -2.06 },
  { h: 12, d: 1.12, dl: -2.2 },
  { h: 7, d: 0.86, dl: -2.34 },
  { h: 15, d: 1.0, dl: -2.48 },
  { h: 6, d: 0.9, dl: -2.62 },
  { h: 10, d: 1.16, dl: -2.76 },
  { h: 4, d: 0.84, dl: -2.9 },
  { h: 7, d: 1.02, dl: -3.04 },
];

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function readSavedState() {
  const fallback = { trackIndex: 0, volume: 0.65, muted: false };
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw);
    const index = Number.isInteger(saved?.trackIndex)
      ? Math.min(Math.max(saved.trackIndex, 0), tracks.length - 1)
      : 0;
    const nextVolume =
      typeof saved?.volume === "number"
        ? Math.min(1, Math.max(0, saved.volume))
        : fallback.volume;
    return { trackIndex: index, volume: nextVolume, muted: Boolean(saved?.muted) };
  } catch {
    return fallback;
  }
}

export default function MusicPlayer() {
  const [saved] = useState(readSavedState);
  const [trackIndex, setTrackIndex] = useState(saved.trackIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(saved.volume);
  const [muted, setMuted] = useState(saved.muted);
  // Shown after every page load / refresh, then dismissed for this session.
  const [promptVisible, setPromptVisible] = useState(false);
  const [promptLeaving, setPromptLeaving] = useState(false);
  const [promptDone, setPromptDone] = useState(false);

  const audioRef = useRef(null);
  const trackIndexRef = useRef(trackIndex);
  const promptShownRef = useRef(false);
  const promptLeavingRef = useRef(false);
  const wasPlayingBeforeHide = useRef(false);

  const track = tracks[trackIndex];

  useEffect(() => {
    trackIndexRef.current = trackIndex;
  }, [trackIndex]);

  const playIndex = useCallback(async (index) => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = ((index % tracks.length) + tracks.length) % tracks.length;
    trackIndexRef.current = next;
    setTrackIndex(next);
    setCurrentTime(0);
    setDuration(0);
    setHasStarted(true);
    audio.src = tracks[next].src;
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  // Wire the audio element once.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () =>
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      playIndex(trackIndexRef.current + 1);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
    };
  }, [playIndex]);

  // Keep volume in sync.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = muted ? 0 : volume;
  }, [muted, volume]);

  // Remember track choice and volume (never autoplay on return visits).
  useEffect(() => {
    try {
      localStorage.setItem(
        STATE_KEY,
        JSON.stringify({ trackIndex, volume, muted })
      );
    } catch {
      /* ignore */
    }
  }, [trackIndex, volume, muted]);

  // First-visit suggestion, shown only after the preloader has left.
  useEffect(() => {
    if (promptDone) return undefined;

    let cancelled = false;
    let timer = null;

    const show = () => {
      if (cancelled || promptShownRef.current) return;
      promptShownRef.current = true;
      timer = window.setTimeout(() => {
        if (!cancelled) setPromptVisible(true);
      }, PROMPT_DELAY_MS);
    };

    if (window.__manmoyPreloaderDone) {
      show();
    } else {
      window.addEventListener("portfolio:ready", show, { once: true });
      timer = window.setTimeout(show, PROMPT_FALLBACK_MS);
    }

    return () => {
      cancelled = true;
      window.removeEventListener("portfolio:ready", show);
      if (timer) window.clearTimeout(timer);
    };
  }, [promptDone]);

  const closePrompt = useCallback(() => {
    if (promptLeavingRef.current) return;
    promptLeavingRef.current = true;
    setPromptLeaving(true);
    window.dispatchEvent(new Event("portfolio:music-prompt-done"));
  }, []);

  // Collapse the suggestion into a compact chip after a few seconds or on scroll.
  useEffect(() => {
    if (!promptVisible) return undefined;

    const collapse = () => closePrompt();

    const timer = window.setTimeout(collapse, PROMPT_AUTO_COLLAPSE_MS);
    const onScroll = () => {
      if (window.scrollY > PROMPT_SCROLL_COLLAPSE_PX) collapse();
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [promptVisible, closePrompt]);

  // Let the liner note finish fading out before swapping to the chip/player.
  useEffect(() => {
    if (!promptLeaving) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        promptLeavingRef.current = false;
        setPromptVisible(false);
        setPromptDone(true);
        setPromptLeaving(false);
      },
      reduce ? 0 : 320
    );
    return () => window.clearTimeout(timer);
  }, [promptLeaving]);

  // Pause when the tab is hidden; resume only if it was playing.
  useEffect(() => {
    const onVisibility = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) {
        if (!audio.paused) {
          wasPlayingBeforeHide.current = true;
          audio.pause();
          setIsPlaying(false);
        }
      } else if (wasPlayingBeforeHide.current) {
        wasPlayingBeforeHide.current = false;
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handlePromptPlay = () => {
    closePrompt();
    playIndex(trackIndexRef.current);
  };

  const dismissPrompt = () => {
    closePrompt();
  };

  const selectTrack = (index) => {
    if (index === trackIndexRef.current && audioRef.current?.src) {
      togglePlay();
      return;
    }
    playIndex(index);
  };

  const nextTrack = () => {
    playIndex(trackIndexRef.current + 1);
  };

  const seek = (e) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
    setCurrentTime(audio.currentTime);
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const volumePercent = Math.round((muted ? 0 : volume) * 100);

  return (
    <>
      <audio ref={audioRef} preload="none" />

      {promptVisible ? (
        <aside
          className={`sound-prompt${promptLeaving ? " is-leaving" : ""}`}
          aria-label="Music suggestion"
          aria-live="polite"
        >
          <div className="sound-prompt-head">
            <span className="label sound-prompt-label">
              <svg
                className="sound-prompt-spark"
                viewBox="0 0 14 14"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M7 0.8C7.5 4 8.8 5.4 12.2 6.4C8.8 7 7.5 8.4 7 12C6.5 8.4 5.2 7 1.8 6.4C5.2 5.4 6.5 4 7 0.8Z" />
              </svg>
              Soundtrack · Optional
            </span>
            <button
              type="button"
              className="sound-prompt-close"
              onClick={dismissPrompt}
              aria-label="Dismiss music suggestion"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="sound-prompt-body">
            <span className="sound-prompt-deck" aria-hidden="true">
              <span className="sound-disc sound-disc--prompt">
                <span className="sound-disc-label">M</span>
              </span>
            </span>
            <div className="sound-prompt-copy-wrap">
              <p className="sound-prompt-title">
                <span className="sound-prompt-title-top">A quiet score</span>
                <em>
                  for the scroll.
                  <svg
                    className="sound-prompt-underline"
                    viewBox="0 0 100 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      pathLength="1"
                      d="M2 7C22 2.5 46 9.5 68 5.5C80 3 90 4.5 98 3.5"
                    />
                  </svg>
                </em>
              </p>
              <p className="sound-prompt-copy">
                Three instrumental pieces. It only plays if you ask.
              </p>
              <div className="sound-prompt-wave" aria-hidden="true">
                {PROMPT_WAVE.map((bar, i) => (
                  <i
                    key={i}
                    style={{
                      "--h": `${bar.h}px`,
                      "--d": `${bar.d}s`,
                      "--dl": `${bar.dl}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="sound-prompt-actions">
            <button
              type="button"
              className="sound-prompt-play"
              onClick={handlePromptPlay}
            >
              <span className="sound-prompt-play-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 3.5 20 12 6 20.5v-17Z" />
                </svg>
              </span>
              Play soundtrack
            </button>
            <button
              type="button"
              className="sound-prompt-later"
              onClick={dismissPrompt}
            >
              Not now
            </button>
          </div>
        </aside>
      ) : hasStarted ? (
        <div className={`player${isPlaying ? " is-playing" : ""}`}>
          {expanded && (
            <div className="player-panel" id="player-panel">
              <div className="player-panel-head">
                <span className="label">Soundtrack</span>
                <span className="player-panel-count">
                  {pad(trackIndex + 1)}
                  <span> / {pad(tracks.length)}</span>
                </span>
              </div>

              <div className="player-now">
                <span
                  className={`sound-disc sound-disc--deck${isPlaying ? " is-spinning" : ""}`}
                  aria-hidden="true"
                >
                  <span className="sound-disc-label">M</span>
                </span>
                <div className="player-now-meta">
                  <span className="player-now-kicker">
                    {isPlaying ? "Now playing" : "Paused"}
                  </span>
                  <span className="player-now-title" title={track.title}>
                    {track.title}
                  </span>
                  <span className="player-now-artist">{track.artist}</span>
                </div>
                <div
                  className={`player-bars${isPlaying ? " is-playing" : ""}`}
                  aria-hidden="true"
                >
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div
                className="player-progress"
                onClick={seek}
                role="slider"
                aria-label="Seek"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration) || 0}
                aria-valuenow={Math.round(currentTime) || 0}
                tabIndex={0}
                onKeyDown={(e) => {
                  const audio = audioRef.current;
                  if (!audio || !Number.isFinite(audio.duration)) return;
                  if (e.key === "ArrowRight") {
                    audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
                  }
                  if (e.key === "ArrowLeft") {
                    audio.currentTime = Math.max(0, audio.currentTime - 5);
                  }
                }}
              >
                <div className="player-progress-track">
                  <div
                    className="player-progress-fill"
                    style={{ width: `${progress}%` }}
                  >
                    <span className="player-progress-knob" />
                  </div>
                </div>
              </div>
              <div className="player-times">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>

              <div className="player-volume">
                <button
                  type="button"
                  className="player-volume-btn"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? "Unmute" : "Mute"}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                    {muted ? (
                      <path d="m16 9 5 6m0-6-5 6" />
                    ) : (
                      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
                    )}
                  </svg>
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  style={{ "--vol": `${volumePercent}%` }}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(parseFloat(e.target.value));
                  }}
                  aria-label="Volume"
                />
                <span className="player-volume-value">{volumePercent}%</span>
              </div>

              <div className="player-queue">
                <div className="player-queue-head">
                  <span className="label">Queue</span>
                  <span className="label">{pad(tracks.length)} pieces</span>
                </div>
                <div className="player-list">
                  {tracks.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`player-list-item${i === trackIndex ? " is-current" : ""}`}
                      style={{ "--queue-delay": `${i * 45}ms` }}
                      onClick={() => selectTrack(i)}
                      aria-label={`Play ${item.title} by ${item.artist}`}
                      aria-current={i === trackIndex ? "true" : undefined}
                    >
                      <span className="player-list-no">{pad(i + 1)}</span>
                      <span className="player-list-copy">
                        <span className="player-list-title">{item.title}</span>
                        <span className="player-list-artist">{item.artist}</span>
                      </span>
                      <span className="player-list-state" aria-hidden="true">
                        {i === trackIndex ? (
                          <span
                            className={`player-list-eq${isPlaying ? " is-playing" : ""}`}
                          >
                            <i />
                            <i />
                            <i />
                          </span>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 3.5 20 12 6 20.5v-17Z" />
                          </svg>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="player-credit">
                Music by{" "}
                <a
                  href="https://incompetech.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Kevin MacLeod
                </a>
                {" · "}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  CC BY 4.0
                </a>
              </p>
            </div>
          )}

          <div className="player-mini">
            <button
              type="button"
              className="player-toggle"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="5" y="4" width="5" height="16" rx="1" />
                  <rect x="14" y="4" width="5" height="16" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7 3.5 20 12 7 20.5v-17Z" />
                </svg>
              )}
            </button>

            <div className="player-meta">
              <span className="player-kicker">
                {isPlaying ? "Now playing" : "Paused"} · {pad(trackIndex + 1)}/
                {pad(tracks.length)}
              </span>
              <span className="player-track" title={track.title}>
                {track.title}
              </span>
            </div>

            <div
              className={`player-bars${isPlaying ? " is-playing" : ""}`}
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="player-actions">
              <button
                type="button"
                className="player-icon-btn"
                onClick={nextTrack}
                aria-label="Next track"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M5 4.5 15 12 5 19.5v-15Z" />
                  <rect x="16.5" y="4.5" width="2.5" height="15" rx="1" />
                </svg>
              </button>
              <button
                type="button"
                className="player-icon-btn"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={expanded ? "Hide queue" : "Show queue"}
                aria-expanded={expanded}
                aria-controls="player-panel"
              >
                {expanded ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 7h16M4 12h16M4 17h10" />
                  </svg>
                )}
              </button>
            </div>

            <span
              className="player-mini-progress"
              style={{ width: `${progress}%` }}
              aria-hidden="true"
            />
          </div>
        </div>
      ) : promptDone ? (
        <button
          type="button"
          className="sound-idle"
          onClick={() => playIndex(trackIndexRef.current)}
          aria-label={`Play music — ${track.title}`}
        >
          <span className="sound-disc sound-disc--idle" aria-hidden="true">
            <span className="sound-disc-label">M</span>
          </span>
          <span className="sound-idle-copy">
            <span className="sound-idle-kicker">Soundtrack</span>
            <span className="sound-idle-label">Play music</span>
          </span>
          <span className="sound-idle-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 3.5 20 12 6 20.5v-17Z" />
            </svg>
          </span>
        </button>
      ) : null}
    </>
  );
}
