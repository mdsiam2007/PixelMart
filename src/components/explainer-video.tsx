"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, Clapperboard } from "lucide-react";
import { EXPLAINER_POSTER_DATA_URI } from "@/data/explainer-video";

/**
 * Click-to-play explainer video. preload="none" + poster keeps the homepage
 * fast; the MP4 only downloads after the visitor presses play.
 */
export function ExplainerVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const play = () => {
    setStarted(true);
    void videoRef.current?.play();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="relative overflow-hidden rounded-[1.75rem] bg-ink shadow-[0_24px_60px_rgba(22,20,43,0.28)] ring-1 ring-black/5"
    >
      <div className="relative aspect-video w-full">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          poster={EXPLAINER_POSTER_DATA_URI}
          preload="none"
          controls={started}
          playsInline
          onPlay={() => setStarted(true)}
        >
          <source src="/api/explainer-video" type="video/mp4" />
          Your browser does not support the video tag.
        </video>

        {!started && (
          <button
            type="button"
            onClick={play}
            aria-label="Play the PixelMart explainer video"
            className="group absolute inset-0 grid place-items-center bg-gradient-to-t from-ink/55 via-transparent to-ink/10 transition hover:from-ink/65"
          >
            <span className="flex flex-col items-center gap-3">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 text-violet shadow-2xl transition duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
                <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
              </span>
              <span className="rounded-full bg-ink/70 px-4 py-1.5 text-xs font-bold text-white backdrop-blur sm:text-sm">
                Watch in 1 minute · 1:07
              </span>
            </span>
          </button>
        )}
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
