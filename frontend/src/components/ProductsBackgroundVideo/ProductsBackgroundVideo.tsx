'use client';

import React, { useRef, useState } from 'react';

export default function ProductsBackgroundVideo() {
  const introRef = useRef<HTMLVideoElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);

  const [isLoopActive, setIsLoopActive] = useState(false);
  const [loopAvailable, setLoopAvailable] = useState(true);

  const handleIntroEnded = () => {
    if (!loopAvailable || !loopRef.current) {
      // Hold gracefully on the final logo frame of intro.mp4 until logo_loop.mp4 is added
      return;
    }

    loopRef.current.currentTime = 0;
    const playPromise = loopRef.current.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsLoopActive(true);
        })
        .catch(() => {
          // If autoplay or playback fails, keep showing the crisp final frame of intro.mp4
        });
    } else {
      setIsLoopActive(true);
    }
  };

  return (
    <>
      {loopAvailable && (
        <video
          ref={loopRef}
          loop
          muted
          playsInline
          preload="auto"
          src="/logo_loop.mp4"
          onError={() => setLoopAvailable(false)}
          className="background-video"
          style={{
            opacity: isLoopActive ? 1 : 0,
            transition: 'opacity 300ms ease',
            zIndex: -21,
          }}
        />
      )}

      <video
        ref={introRef}
        autoPlay
        muted
        playsInline
        preload="auto"
        src="/intro.mp4"
        onEnded={handleIntroEnded}
        className="background-video"
        style={{
          opacity: isLoopActive ? 0 : 1,
          transition: 'opacity 300ms ease',
          zIndex: -20,
        }}
      />
    </>
  );
}
