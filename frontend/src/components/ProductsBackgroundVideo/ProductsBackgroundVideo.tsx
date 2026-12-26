'use client';

import React, { useEffect, useRef, useState } from 'react';

export default function ProductsBackgroundVideo() {
  const introRef = useRef<HTMLVideoElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);

  const [isLoopActive, setIsLoopActive] = useState(false);
  const [loopAvailable, setLoopAvailable] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mobile =
      window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches;
    setIsMobile(mobile);

    const intro = introRef.current;
    if (!intro) return;

    const seekIntroToEndFrame = () => {
      const jump = () => {
        if (Number.isFinite(intro.duration) && intro.duration > 0.1) {
          intro.currentTime = Math.max(0, intro.duration - 0.05);
        }
      };
      if (intro.readyState >= 1) {
        jump();
      } else {
        intro.addEventListener('loadedmetadata', jump, { once: true });
      }
    };

    const p = intro.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        // Only warm up the continuous loop video on desktop; on mobile hold cleanly on final logo frame
        if (!mobile) {
          loopRef.current?.load();
        }
      }).catch(() => {
        // iOS Low Power Mode or strict autoplay blocker: jump cleanly to the final logo frame
        seekIntroToEndFrame();
      });
    }
  }, []);

  const handleIntroEnded = () => {
    if (isMobile || !loopAvailable || !loopRef.current) {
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
          // Hold gracefully on the final logo frame of intro.mp4
        });
    } else {
      setIsLoopActive(true);
    }
  };

  return (
    <>
      {!isMobile && loopAvailable && (
        <video
          ref={loopRef}
          loop
          muted
          playsInline
          preload="metadata"
          src="/logo_loop.mp4"
          onError={() => setLoopAvailable(false)}
          className="background-video"
          style={{
            opacity: 1,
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
          transition: 'opacity 250ms ease',
          zIndex: -20,
        }}
      />
    </>
  );
}
