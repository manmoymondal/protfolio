import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "../data/music";

const STATE_KEY = "manmoy_portfolio_music_v1";
const PROMPT_KEY = "manmoy_portfolio_sound_prompt_v1";
const PROMPT_DELAY_MS = 700;
const PROMPT_FALLBACK_MS = 3400;

const pad = (n) => String(n).padStart(2, "0");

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

function hasSeenPrompt() {
  try {
    return localStorage.getItem(PROMPT_KEY) === "seen";
  } catch {
    return false;
  }
}

function markPromptSeen() {
  try {
    localStorage.setItem(PROMPT_KEY, "seen");
  } catch {
    /* ignore */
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
  const [promptVisible, setPromptVisible] = useState(false);
  const [promptDone, setPromptDone] = useState(hasSeenPrompt);

  const audioRef = useRef(null);
  const trackIndexRef = useRef(trackIndex);
  const promptShownRef = useRef(false);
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
    markPromptSeen();
    setPromptVisible(false);
    setPromptDone(true);
    playIndex(trackIndexRef.current);
  };

  const dismissPrompt = () => {
    markPromptSeen();
    setPromptVisible(false);
    setPromptDone(true);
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

  return (
    <>
      <audio ref={audioRef} preload="none" />

      {promptVisible ? (
        <aside
          className="sound-prompt"
          aria-label="Music suggestion"
          aria-live="polite"
        >
          <div className="sound-prompt-head">
            <span className="label">Soundtrack</span>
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

          <p className="sound-prompt-title">
            Want some music while you browse?
          </p>
          <p className="sound-prompt-copy">
            A quiet soundtrack for the site. It only plays if you ask.
          </p>

          <div className="sound-prompt-actions">
            <button
              type="button"
              className="sound-prompt-play"
              onClick={handlePromptPlay}
            >
              Play music
            </button>
            <button
              type="button"
              className="sound-prompt-later"
              onClick={dismissPrompt}
            >
              No thanks
            </button>
          </div>
        </aside>
      ) : hasStarted ? (
        <div className="player">
          {expanded && (
            <div className="player-panel" id="player-panel">
              <div className="player-panel-head">
                <span className="label">Soundtrack</span>
                <span className="label">
                  {pad(trackIndex + 1)} / {pad(tracks.length)}
                </span>
              </div>

              <div className="player-list">
                {tracks.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`player-list-item${i === trackIndex ? " is-current" : ""}`}
                    onClick={() => selectTrack(i)}
                    aria-label={`Play ${item.title} by ${item.artist}`}
                    aria-current={i === trackIndex ? "true" : undefined}
                  >
                    <span className="player-list-no">{pad(i + 1)}</span>
                    <span className="player-list-title">{item.title}</span>
                    <span className="player-list-artist">{item.artist}</span>
                  </button>
                ))}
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
                <div
                  className="player-progress-fill"
                  style={{ width: `${progress}%` }}
                />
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
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(parseFloat(e.target.value));
                  }}
                  aria-label="Volume"
                />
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
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="5" y="4" width="5" height="16" />
                  <rect x="14" y="4" width="5" height="16" />
                </svg>
              ) : (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M6 3.5 20 12 6 20.5v-17Z" />
                </svg>
              )}
            </button>

            <div
              className={`player-bars${isPlaying ? " is-playing" : ""}`}
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="player-meta">
              <span className="player-kicker">
                {isPlaying ? "Now Playing" : "Paused"} · {track.artist}
              </span>
              <span className="player-track" title={track.title}>
                {track.title}
              </span>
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
                  <rect x="16.5" y="4.5" width="2.5" height="15" />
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
          </div>
        </div>
      ) : promptDone ? (
        <button
          type="button"
          className="sound-idle"
          onClick={() => playIndex(trackIndexRef.current)}
          aria-label={`Play music — ${track.title}`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18V5l11-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="17" cy="16" r="3" />
          </svg>
          <span>Music: off</span>
        </button>
      ) : null}
    </>
  );
}
