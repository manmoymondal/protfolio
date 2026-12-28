import { useEffect, useRef, useState } from "react";

const tracks = [
  {
    id: 1,
    title: "Coding in the Dark",
    artist: "Lo-fi Beats",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "Midnight Debug",
    artist: "Synth Wave",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "Terminal Dreams",
    artist: "Chillhop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  },
  {
    id: 4,
    title: "Stack Overflow",
    artist: "Ambient Focus",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
  },
];

const pad = (n) => String(n).padStart(2, "0");

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export default function MusicPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [muted, setMuted] = useState(false);

  const audioRef = useRef(null);
  const track = tracks[currentTrack];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setCurrentTrack((prev) => (prev + 1) % tracks.length);
      setIsPlaying(true);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
    if (isPlaying) {
      audio.play().catch(() => {
        // Autoplay can be blocked until a user gesture; reflect that in the UI.
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack, volume, muted]);

  const selectTrack = (index) => {
    if (index === currentTrack) {
      setIsPlaying((prev) => !prev);
      return;
    }
    setCurrentTrack(index);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(true);
  };

  const nextTrack = () => {
    setCurrentTrack((prev) => (prev + 1) % tracks.length);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(true);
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
    <div className="player">
      {expanded && (
        <div className="player-panel" id="player-panel">
          <div className="player-panel-head">
            <span className="label">Queue</span>
            <span className="label">
              {pad(currentTrack + 1)} / {pad(tracks.length)}
            </span>
          </div>

          <div className="player-list">
            {tracks.map((item, i) => (
              <button
                key={item.id}
                type="button"
                className={`player-list-item${i === currentTrack ? " is-current" : ""}`}
                onClick={() => selectTrack(i)}
                aria-label={`Play ${item.title} by ${item.artist}`}
                aria-current={i === currentTrack ? "true" : undefined}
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
              if (e.key === "ArrowRight") audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
              if (e.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
            }}
          >
            <div className="player-progress-fill" style={{ width: `${progress}%` }} />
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
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
        </div>
      )}

      <div className="player-mini">
        <button
          type="button"
          className="player-toggle"
          onClick={() => setIsPlaying((prev) => !prev)}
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
          <span className="player-kicker">Now Playing</span>
          <span className="player-track">
            {track.title}
            <span className="player-artist"> — {track.artist}</span>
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

      <audio ref={audioRef} src={track.src} preload="none" />
    </div>
  );
}
