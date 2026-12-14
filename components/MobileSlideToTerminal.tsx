import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Terminal, ChevronRight, Check } from 'lucide-react';
import { playEnterSound } from '../utils/soundEffects';

interface MobileSlideToTerminalProps {
  onSlideComplete: () => void;
  className?: string;
}

export const MobileSlideToTerminal: React.FC<MobileSlideToTerminalProps> = ({
  onSlideComplete,
  className = '',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragX, setDragX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const startXRef = useRef<number>(0);
  const currentXRef = useRef<number>(0);

  // Compact transparent iOS capsule geometry: 174x34px track, 4px padding, 26px knob
  const KNOB_WIDTH = 26;
  const PADDING = 4;

  const getMaxDrag = useCallback(() => {
    if (!trackRef.current) return 140;
    return Math.max(48, trackRef.current.clientWidth - KNOB_WIDTH - PADDING * 2);
  }, []);

  const triggerComplete = useCallback(
    (maxDrag: number) => {
      setIsSuccess(true);
      setDragX(maxDrag);
      try {
        playEnterSound();
      } catch {
        // ignore audio errors
      }
      setTimeout(() => {
        onSlideComplete();
        setTimeout(() => {
          setIsSuccess(false);
          setDragX(0);
          currentXRef.current = 0;
        }, 350);
      }, 150);
    },
    [onSlideComplete]
  );

  const handleStart = (clientX: number) => {
    if (isSuccess) return;
    setIsDragging(true);
    startXRef.current = clientX - currentXRef.current;
  };

  const handleMove = useCallback(
    (clientX: number) => {
      if (!isDragging || isSuccess) return;
      const maxDrag = getMaxDrag();
      const newX = Math.min(Math.max(0, clientX - startXRef.current), maxDrag);
      currentXRef.current = newX;
      setDragX(newX);
    },
    [isDragging, isSuccess, getMaxDrag]
  );

  const handleEnd = useCallback(() => {
    if (!isDragging || isSuccess) return;
    setIsDragging(false);

    const maxDrag = getMaxDrag();
    if (currentXRef.current >= maxDrag * 0.55) {
      triggerComplete(maxDrag);
    } else {
      setDragX(0);
      currentXRef.current = 0;
    }
  }, [isDragging, isSuccess, getMaxDrag, triggerComplete]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) handleMove(e.clientX);
    };
    const onPointerUp = () => {
      if (isDragging) handleEnd();
    };

    if (isDragging) {
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [isDragging, handleMove, handleEnd]);

  const maxDrag = getMaxDrag();
  const progress = maxDrag > 0 ? Math.min(1, Math.max(0, dragX / maxDrag)) : 0;

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label="Slide to open Terminal"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={`
        relative w-[174px] h-[34px] rounded-full p-1 select-none touch-none
        bg-transparent border border-white/[0.22]
        overflow-hidden flex items-center
        ${className}
      `}
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
      }}
      onClick={(e) => {
        const rect = trackRef.current?.getBoundingClientRect();
        if (rect && !isDragging && !isSuccess) {
          const clickRelX = e.clientX - rect.left;
          if (clickRelX > rect.width * 0.55) {
            triggerComplete(maxDrag);
          }
        }
      }}
    >
      <style>{`
        @keyframes iosSlideHint {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.9; }
        }
      `}</style>

      {/* Subtle transparent progress fill only while dragging/completing */}
      <div
        className="absolute inset-y-0 left-0 rounded-full pointer-events-none transition-all duration-75"
        style={{
          width: `${dragX + KNOB_WIDTH + PADDING * 2}px`,
          background: isSuccess
            ? 'rgba(48, 209, 88, 0.28)'
            : progress > 0.01
            ? `rgba(255, 255, 255, ${progress * 0.14})`
            : 'transparent',
        }}
      />

      {/* SF Label + Chevron */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none pl-7 pr-2 transition-opacity duration-150"
        style={{ opacity: Math.max(0.05, 1 - progress * 1.45) }}
      >
        <span className="text-[11px] font-medium tracking-[-0.01em] text-white/85 flex items-center gap-0.5 whitespace-nowrap">
          <span>Slide to Terminal</span>
          <span className="inline-flex items-center text-white/55">
            <ChevronRight
              className="w-2.5 h-2.5 -mr-1"
              style={{ animation: 'iosSlideHint 1.6s ease-in-out infinite 0s' }}
            />
            <ChevronRight
              className="w-2.5 h-2.5"
              style={{ animation: 'iosSlideHint 1.6s ease-in-out infinite 0.35s' }}
            />
          </span>
        </span>
      </div>

      {/* Concentric iOS Circular Thumb Knob */}
      <div
        onPointerDown={(e) => handleStart(e.clientX)}
        onTouchStart={(e) => handleStart(e.touches[0].clientX)}
        onTouchMove={(e) => handleMove(e.touches[0].clientX)}
        onTouchEnd={handleEnd}
        className={`
          relative z-10 w-[26px] h-[26px] rounded-full flex items-center justify-center
          cursor-grab active:cursor-grabbing select-none shadow-[0_2px_6px_rgba(0,0,0,0.35)]
          ${isSuccess ? 'bg-[#30D158] text-white' : 'bg-white text-[#1c1c1e]'}
          ${isDragging ? 'scale-105' : 'scale-100'}
        `}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: isDragging
            ? 'none'
            : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease',
        }}
      >
        {isSuccess ? (
          <Check className="w-3 h-3 stroke-[2.5]" />
        ) : (
          <Terminal className="w-3 h-3 stroke-[2.1]" />
        )}
      </div>
    </div>
  );
};
