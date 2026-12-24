"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Clapperboard,
  RotateCcw,
  Gauge,
  Check,
} from "lucide-react";
import { EXPLAINER_POSTER_DATA_URI } from "@/data/explainer-video";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * PixelMart custom video player — no default browser controls.
 * Cream/ink/violet/coral theme, works in light and dark mode.
 * preload="none" + poster keeps the homepage fast; the MP4 (range-streamed
 * from /api/explainer-video) only downloads after the visitor presses play.
 */
export function ExplainerVideo() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const pipSupported = useSyncExternalStore(
    () => () => {},
    () =>
      typeof document !== "undefined" &&
      "pictureInPictureEnabled" in document &&
      Boolean(document.pictureInPictureEnabled),
    () => false,
  );

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const pokeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
        setSpeedOpen(false);
      }
    }, 2600);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      if (v.ended) v.currentTime = 0;
      void v.play();
    } else {
      v.pause();
    }
    pokeControls();
  }, [pokeControls]);

  const seekToRatio = useCallback(
    (ratio: number) => {
      const v = videoRef.current;
      if (!v || !duration) return;
      const t = Math.min(1, Math.max(0, ratio)) * duration;
      v.currentTime = t;
      setCurrent(t);
      setEnded(false);
      pokeControls();
    },
    [duration, pokeControls],
  );

  const ratioFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (e.clientX - rect.left) / rect.width;
  };

  const onSeekPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    seekToRatio(ratioFromEvent(e));
    const move = (ev: PointerEvent) => {
      const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
      seekToRatio((ev.clientX - rect.left) / rect.width);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const setVol = (ratio: number) => {
    const v = videoRef.current;
    const next = Math.min(1, Math.max(0, ratio));
    setVolume(next);
    setMuted(next === 0);
    if (v) {
      v.volume = next;
      v.muted = next === 0;
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    setMuted(next);
    v.muted = next;
    if (!next && volume === 0) setVol(0.6);
    pokeControls();
  };

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrapRef.current?.requestFullscreen?.();
    pokeControls();
  }, [pokeControls]);

  const togglePip = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      /* PiP unavailable — ignore */
    }
    pokeControls();
  };

  const chooseRate = (r: number) => {
    setRate(r);
    if (videoRef.current) videoRef.current.playbackRate = r;
    setSpeedOpen(false);
    pokeControls();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const v = videoRef.current;
    if (!v) return;
    const key = e.key.toLowerCase();
    if (key === " " || key === "k") {
      e.preventDefault();
      togglePlay();
    } else if (key === "arrowright") {
      e.preventDefault();
      seekToRatio(duration ? (current + 5) / duration : 0);
    } else if (key === "arrowleft") {
      e.preventDefault();
      seekToRatio(duration ? (current - 5) / duration : 0);
    } else if (key === "arrowup") {
      e.preventDefault();
      setVol(volume + 0.1);
      pokeControls();
    } else if (key === "arrowdown") {
      e.preventDefault();
      setVol(volume - 0.1);
      pokeControls();
    } else if (key === "f") toggleFullscreen();
    else if (key === "m") toggleMute();
  };

  const progress = duration ? current / duration : 0;
  const bufferedRatio = duration ? Math.min(1, buffered / duration) : 0;
  const effectiveVolume = muted ? 0 : volume;

  const iconBtn =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/90 transition hover:bg-violet hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral sm:h-10 sm:w-10";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="relative overflow-hidden rounded-[1.75rem] bg-[#16142b] shadow-[0_24px_60px_rgba(22,20,43,0.28)] ring-1 ring-black/5 dark:ring-white/10"
    >
      <div
        ref={wrapRef}
        tabIndex={0}
        role="region"
        aria-label="PixelMart explainer video player"
        onKeyDown={onKeyDown}
        onMouseMove={pokeControls}
        onTouchStart={pokeControls}
        className={`group/player relative aspect-video w-full bg-[#16142b] outline-none focus-visible:ring-2 focus-visible:ring-violet ${
          playing && !controlsVisible ? "cursor-none" : ""
        }`}
      >
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          poster={EXPLAINER_POSTER_DATA_URI}
          preload="none"
          playsInline
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onPlay={() => {
            setStarted(true);
            setPlaying(true);
            setEnded(false);
            pokeControls();
          }}
          onPause={() => {
            setPlaying(false);
            setControlsVisible(true);
          }}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            setControlsVisible(true);
          }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onProgress={(e) => {
            const v = e.currentTarget;
            if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
          }}
          onVolumeChange={(e) => {
            setVolume(e.currentTarget.volume);
            setMuted(e.currentTarget.muted);
          }}
        >
          <source src="/api/explainer-video" type="video/mp4" />
          Your browser does not support the video tag.
        </video>

        {/* Big center play / replay */}
        <AnimatePresence>
          {(!started || ended) && (
            <motion.button
              key="center-play"
              type="button"
              onClick={togglePlay}
              aria-label={ended ? "Replay the PixelMart explainer video" : "Play the PixelMart explainer video"}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.06 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 grid place-items-center bg-gradient-to-t from-[#16142b]/60 via-transparent to-[#16142b]/10"
            >
              <span className="flex flex-col items-center gap-3">
                <span className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-violet to-coral text-white shadow-[0_16px_40px_rgba(108,76,241,0.55)] transition duration-300 hover:scale-110 sm:h-20 sm:w-20">
                  <span className="absolute inset-0 animate-ping rounded-full bg-violet/30" />
                  {ended ? (
                    <RotateCcw className="relative h-7 w-7 sm:h-8 sm:w-8" />
                  ) : (
                    <Play className="relative ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
                  )}
                </span>
                <span className="rounded-full bg-[#16142b]/75 px-4 py-1.5 text-xs font-bold text-white backdrop-blur sm:text-sm">
                  {ended ? "Watch again" : "Watch in 1 minute · 1:07"}
                </span>
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Brief center flash on pause */}
        <AnimatePresence>
          {started && !playing && !ended && (
            <motion.button
              key="center-pause"
              type="button"
              onClick={togglePlay}
              aria-label="Play"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 grid place-items-center"
            >
              <span className="grid h-14 w-14 place-items-center rounded-full bg-[#16142b]/60 text-white backdrop-blur transition hover:scale-105 sm:h-16 sm:w-16">
                <Play className="ml-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7" />
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Custom control bar */}
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#16142b]/90 via-[#16142b]/55 to-transparent px-3 pb-2.5 pt-10 transition-all duration-300 sm:px-4 sm:pb-3 ${
            controlsVisible || !playing
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-2 opacity-0"
          }`}
        >
          {/* Seek bar */}
          <div
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(current)}
            aria-valuetext={`${formatTime(current)} of ${formatTime(duration)}`}
            tabIndex={-1}
            onPointerDown={onSeekPointerDown}
            onPointerMove={(e) => setHoverRatio(ratioFromEvent(e))}
            onPointerLeave={() => setHoverRatio(null)}
            className="group/seek relative flex h-5 cursor-pointer items-center"
          >
            {hoverRatio !== null && duration > 0 && (
              <span
                className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded-md bg-[#16142b]/90 px-2 py-0.5 text-[11px] font-bold text-white ring-1 ring-white/15"
                style={{ left: `${Math.min(96, Math.max(4, hoverRatio * 100))}%` }}
              >
                {formatTime(hoverRatio * duration)}
              </span>
            )}
            <div className="relative h-1.5 w-full overflow-visible rounded-full bg-white/25 transition-all group-hover/seek:h-2">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-white/40"
                style={{ width: `${bufferedRatio * 100}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet to-coral"
                style={{ width: `${progress * 100}%` }}
              />
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.45)] ring-2 ring-coral transition-transform group-hover/seek:scale-125"
                style={{ left: `${progress * 100}%` }}
              />
            </div>
          </div>

          <div className="mt-0.5 flex items-center gap-1 sm:gap-1.5">
            <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"} className={iconBtn}>
              {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
            </button>

            <div className="group/vol flex items-center">
              <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className={iconBtn}>
                {effectiveVolume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <div
                role="slider"
                aria-label="Volume"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(effectiveVolume * 100)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setVol(ratioFromEvent(e));
                  const move = (ev: PointerEvent) => {
                    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                    setVol((ev.clientX - rect.left) / rect.width);
                  };
                  const up = () => {
                    window.removeEventListener("pointermove", move);
                    window.removeEventListener("pointerup", up);
                  };
                  window.addEventListener("pointermove", move);
                  window.addEventListener("pointerup", up);
                }}
                className="hidden h-5 w-0 cursor-pointer items-center overflow-hidden opacity-0 transition-all duration-300 group-hover/vol:w-20 group-hover/vol:opacity-100 sm:flex"
              >
                <div className="relative h-1.5 w-full rounded-full bg-white/25">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet to-coral"
                    style={{ width: `${effectiveVolume * 100}%` }}
                  />
                  <div
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-coral"
                    style={{ left: `${effectiveVolume * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <span className="ml-1 select-none text-xs font-bold tabular-nums text-white/90 sm:text-[13px]">
              {formatTime(current)} <span className="text-white/50">/ {formatTime(duration || 67)}</span>
            </span>

            <span className="flex-1" />

            {/* Speed menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSpeedOpen((o) => !o);
                  pokeControls();
                }}
                aria-label="Playback speed"
                aria-haspopup="menu"
                aria-expanded={speedOpen}
                className={`${iconBtn} w-auto gap-1 px-2.5 text-xs font-extrabold`}
              >
                <Gauge className="h-4.5 w-4.5" />
                {rate}×
              </button>
              <AnimatePresence>
                {speedOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Playback speed options"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute bottom-full right-0 mb-2 w-32 overflow-hidden rounded-2xl bg-[#1d1a33]/95 p-1.5 shadow-2xl ring-1 ring-white/10 backdrop-blur"
                  >
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="menuitemradio"
                        aria-checked={rate === s}
                        onClick={() => chooseRate(s)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-sm font-bold transition ${
                          rate === s ? "bg-violet text-white" : "text-white/85 hover:bg-white/10"
                        }`}
                      >
                        {s === 1 ? "Normal" : `${s}×`}
                        {rate === s && <Check className="h-4 w-4" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {pipSupported && (
              <button type="button" onClick={togglePip} aria-label="Picture in picture" className={`${iconBtn} hidden sm:grid`}>
                <PictureInPicture2 className="h-5 w-5" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              className={iconBtn}
            >
              {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 px-5 py-4 text-white sm:px-6">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-coral px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">
          <Clapperboard className="h-3.5 w-3.5" /> Explainer
        </span>
        <p className="text-sm font-semibold text-white/85">
          Buyer, Seller &amp; Admin roles · cinematic landing · Stripe + SSLCommerz · instant delivery
        </p>
      </div>
    </motion.div>
  );
}
