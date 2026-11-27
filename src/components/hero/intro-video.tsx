"use client";

import { useRef, useState } from "react";

const VIDEO = "/media/preloader-facility.mp4";
const PLAYBACK_RATE = 1.35;

export function IntroVideo() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);

  return (
    <>
      <button className="signal-text-link intro-trigger" type="button" aria-haspopup="dialog" onClick={() => {
        dialog.current?.showModal();
        setPlaying(true);
      }}>Play intro film <span aria-hidden="true">↗</span></button>
      <noscript><style>{`.intro-trigger{display:none}`}</style></noscript>

      <dialog ref={dialog} className="intro-film" aria-label="BSides Delhi intro film" onClose={() => setPlaying(false)}>
        <form method="dialog" className="intro-film__controls">
          <button className="signal-text-link" type="submit">Close intro</button>
        </form>
        {playing && (
          <video
            className="intro-film__video"
            src={VIDEO}
            controls
            autoPlay
            muted
            playsInline
            onLoadedMetadata={event => { event.currentTarget.playbackRate = PLAYBACK_RATE; }}
          />
        )}
      </dialog>
    </>
  );
}
