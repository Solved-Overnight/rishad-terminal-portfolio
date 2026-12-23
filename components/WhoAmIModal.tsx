import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2, Volume2, VolumeX } from 'lucide-react';
import { playUIClickSound } from '../utils/soundEffects';

export interface WhoAmIModalProps {
  isOpen: boolean;
  playId: number;
  onClose: () => void;
  isUndercover?: boolean;
}

const INTRO_VIDEO_SRC = '/assets/aistudio/rishad_intro_51c757f2.mp4';
const CLOSE_ANIMATION_MS = 460;

export const WhoAmIModal: React.FC<WhoAmIModalProps> = ({
  isOpen,
  playId,
  onClose,
}) => {
  const [entered, setEntered] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [needsSoundTap, setNeedsSoundTap] = useState(false);
  const [progress, setProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isClosingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const progressRafRef = useRef<number | null>(null);

  const stopProgressLoop = useCallback(() => {
    if (progressRafRef.current !== null) {
      cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
  }, []);

  const triggerSmoothClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    stopProgressLoop();
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    setIsClosing(true);
    setEntered(false);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, CLOSE_ANIMATION_MS);
  }, [onClose, stopProgressLoop]);

  // Smooth entrance + fresh playback with sound on every open
  useEffect(() => {
    if (!isOpen) return;
    isClosingRef.current = false;
    setIsClosing(false);
    setIsReady(false);
    setIsMuted(false);
    setNeedsSoundTap(false);
    setProgress(0);
    setEntered(false);

    const id = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        setEntered(true);
      });
    });

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.muted = false;
      video.volume = 1;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If browser blocks unmuted autoplay, play muted and offer one-tap unmute
          if (isClosingRef.current) return;
          video.muted = true;
          setIsMuted(true);
          setNeedsSoundTap(true);
          video.play().catch(() => {});
        });
      }
    }

    const tickProgress = () => {
      const v = videoRef.current;
      if (v && v.duration && Number.isFinite(v.duration) && v.duration > 0) {
        setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
      }
      if (!isClosingRef.current) {
        progressRafRef.current = requestAnimationFrame(tickProgress);
      }
    };
    progressRafRef.current = requestAnimationFrame(tickProgress);

    return () => {
      cancelAnimationFrame(id);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      stopProgressLoop();
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen, playId, stopProgressLoop]);

  // Allow dismissing early with Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerSmoothClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, triggerSmoothClose]);

  const handleToggleMute = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      video.volume = 1;
      setNeedsSoundTap(false);
      video.play().catch(() => {});
    }
  }, []);

  if (!isOpen) return null;

  const isVisible = entered && !isClosing;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Intro video"
    >
      {/* Dimmed frosted backdrop */}
      <div
        onClick={() => {
          playUIClickSound();
          triggerSmoothClose();
        }}
        className="absolute inset-0 bg-black/72 backdrop-blur-md transition-opacity"
        style={{
          opacity: isVisible ? 1 : 0,
          transitionDuration: `${isClosing ? CLOSE_ANIMATION_MS : 300}ms`,
          transitionTimingFunction: isClosing
            ? 'cubic-bezier(0.4, 0, 0.2, 1)'
            : 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Frameless Rounded Video Card */}
      <div
        className="group relative w-[min(94vw,860px)] aspect-video rounded-[20px] sm:rounded-[22px] bg-[#0d0d0f] border border-white/[0.12] overflow-hidden shadow-[0_36px_96px_rgba(0,0,0,0.88)]"
        style={{
          opacity: isVisible ? 1 : 0,
          transform: isVisible
            ? 'scale(1) translateY(0px)'
            : isClosing
            ? 'scale(0.92) translateY(14px)'
            : 'scale(0.95) translateY(18px)',
          filter: isClosing ? 'blur(2px)' : 'blur(0px)',
          transitionProperty: 'opacity, transform, filter',
          transitionDuration: `${isClosing ? CLOSE_ANIMATION_MS : 340}ms`,
          transitionTimingFunction: isClosing
            ? 'cubic-bezier(0.4, 0, 0.2, 1)'
            : 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {!isReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-white/60 text-xs z-10">
            <Loader2 className="w-5 h-5 animate-spin text-[#FF6B00]" />
            <span>Loading intro...</span>
          </div>
        )}

        <video
          key={playId}
          ref={videoRef}
          src={INTRO_VIDEO_SRC}
          autoPlay
          playsInline
          preload="auto"
          muted={isMuted}
          onCanPlay={() => setIsReady(true)}
          onPlaying={() => setIsReady(true)}
          onEnded={triggerSmoothClose}
          onError={triggerSmoothClose}
          className="w-full h-full object-cover transition-opacity duration-300"
          style={{ opacity: isReady ? 1 : 0 }}
        />

        {/* Subtle mute button revealed on hover (or always visible if autoplay muted) */}
        <button
          type="button"
          onClick={handleToggleMute}
          className={`absolute top-3 right-3 z-20 h-8 px-2.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white/90 hover:bg-black/75 transition-all cursor-pointer flex items-center gap-1.5 text-[11.5px] font-medium ${
            needsSoundTap
              ? 'opacity-100 border-[#FF6B00]/80'
              : 'opacity-0 group-hover:opacity-100'
          }`}
          title={isMuted ? 'Unmute' : 'Mute'}
          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          {needsSoundTap && <span>Enable sound</span>}
        </button>

        {/* Razor-thin burnt-orange progress hairline */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/[0.08] z-20">
          <div
            className="h-full bg-[#FF6B00]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default WhoAmIModal;
