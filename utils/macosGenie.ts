import React, { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';

export type GeniePhase = 'idle' | 'minimizing' | 'restoring';

export const GENIE_MINIMIZE_MS = 400;
export const GENIE_RESTORE_MS = 420;

export type GenieFallbackCorner = 'bottom-left' | 'bottom-right' | 'bottom-center';

const GENIE_ROWS = [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1];
const GENIE_STEPS = 32;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

interface GenieTargets {
  dx: number;
  dy: number;
  width: number;
  hasDockTarget: boolean;
}

function measureGenieTargets(
  windowEl: HTMLElement,
  dockSelector?: string,
  fallbackCorner: GenieFallbackCorner = 'bottom-center'
): GenieTargets | null {
  const wRect = windowEl.getBoundingClientRect();
  if (!wRect.width || !wRect.height) return null;

  const targetEl = dockSelector
    ? (document.querySelector(dockSelector) as HTMLElement | null)
    : null;

  const tRect = targetEl ? targetEl.getBoundingClientRect() : null;
  const hasDockTarget = Boolean(tRect && tRect.width > 0 && tRect.height > 0);

  let tx: number;
  let ty: number;

  if (hasDockTarget && tRect) {
    tx = tRect.left + tRect.width / 2;
    ty = tRect.top + tRect.height / 2;
  } else {
    ty = window.innerHeight - 28;
    tx =
      fallbackCorner === 'bottom-left'
        ? 90
        : fallbackCorner === 'bottom-right'
        ? window.innerWidth - 90
        : window.innerWidth / 2;
  }

  // Matches transform-origin: 50% 100%
  const originX = wRect.left + wRect.width / 2;
  const originY = wRect.bottom;

  return {
    dx: tx - originX,
    dy: ty - originY,
    width: wRect.width,
    hasDockTarget,
  };
}

/**
 * Computes and applies CSS variables relative to the window's bottom-center origin (50% 100%)
 * and its target Dock icon (or fallback corner).
 */
export function applyGenieTargetVars(
  windowEl: HTMLElement,
  dockSelector?: string,
  fallbackCorner: GenieFallbackCorner = 'bottom-center'
): boolean {
  const targets = measureGenieTargets(windowEl, dockSelector, fallbackCorner);
  if (!targets) return false;

  const skewEnd = Math.max(-14, Math.min(14, targets.dx / 36));
  const skewMid = skewEnd * 0.45;

  windowEl.style.setProperty('--genie-dx', `${Math.round(targets.dx)}px`);
  windowEl.style.setProperty('--genie-dy', `${Math.round(targets.dy)}px`);
  windowEl.style.setProperty('--genie-skew-mid', `${skewMid.toFixed(2)}deg`);
  windowEl.style.setProperty('--genie-skew-end', `${skewEnd.toFixed(2)}deg`);

  return targets.hasDockTarget;
}

function buildGenieClipPath(p: number, dx: number, width: number): string {
  const bottomPinch = smoothstep(0.0, 0.5, p);
  const topPinch = smoothstep(0.28, 0.96, p);

  const hwTop = 50 - 22 * topPinch;
  const hwBottom = 50 - 39 * bottomPinch - 3 * topPinch;

  const maxBend = Math.max(-14, Math.min(14, (dx / Math.max(width, 320)) * 18));
  const bendPhase = Math.sin(Math.PI * smoothstep(0.0, 0.88, p));

  const leftPts: string[] = [];
  const rightPts: string[] = [];

  for (let i = 0; i < GENIE_ROWS.length; i++) {
    const v = GENIE_ROWS[i];
    const s = v * v * (3 - 2 * v);
    const hw = hwTop + (hwBottom - hwTop) * s;
    const center = 50 + maxBend * bendPhase * (v * v);

    const left = Math.max(0, Math.min(100, center - hw));
    const right = Math.max(left, Math.min(100, center + hw));
    const yPct = (v * 100).toFixed(1);

    rightPts.push(`${right.toFixed(2)}% ${yPct}%`);
    leftPts.unshift(`${left.toFixed(2)}% ${yPct}%`);
  }

  return `polygon(${rightPts.join(', ')}, ${leftPts.join(', ')})`;
}

function buildGenieKeyframe(p: number, dx: number, dy: number, width: number): Keyframe {
  const glideX = smoothstep(0.1, 0.96, p);
  const glideY = Math.pow(smoothstep(0.14, 1.0, p), 1.28);

  const tx = dx * glideX;
  const ty = dy * glideY;

  const sx = 1 - 0.94 * Math.pow(smoothstep(0.1, 1.0, p), 1.12);
  const stretch = 0.032 * Math.sin(Math.PI * smoothstep(0.0, 0.44, p));
  const sy = Math.max(0.04, 1 + stretch - 0.96 * Math.pow(smoothstep(0.2, 1.0, p), 1.22));
  const opacity = 1 - smoothstep(0.76, 1.0, p);

  return {
    transformOrigin: '50% 100%',
    transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) scale3d(${sx.toFixed(4)}, ${sy.toFixed(4)}, 1)`,
    clipPath: buildGenieClipPath(p, dx, width),
    opacity: Number(opacity.toFixed(3)),
  };
}

function buildGenieKeyframes(
  direction: 'minimize' | 'restore',
  dx: number,
  dy: number,
  width: number
): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let i = 0; i <= GENIE_STEPS; i++) {
    const t = i / GENIE_STEPS;
    const p = direction === 'minimize' ? t : Math.pow(1 - t, 2.35);
    frames.push(buildGenieKeyframe(p, dx, dy, width));
  }
  return frames;
}

interface UseMacOSGenieOptions {
  isOpen?: boolean;
  isMinimized: boolean;
  setIsMinimized: React.Dispatch<React.SetStateAction<boolean>>;
  dockSelector?: string;
  fallbackCorner?: GenieFallbackCorner;
  animateOnOpenFromDock?: boolean;
  keepMounted?: boolean;
}

export function useMacOSGenie({
  isOpen = true,
  isMinimized,
  setIsMinimized,
  dockSelector,
  fallbackCorner = 'bottom-center',
  animateOnOpenFromDock = true,
  keepMounted = false,
}: UseMacOSGenieOptions) {
  const windowRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<GeniePhase>('idle');
  const [dockBouncing, setDockBouncing] = useState(false);

  const animRef = useRef<Animation | null>(null);
  const timerRef = useRef<number | null>(null);
  const bounceTimerRef = useRef<number | null>(null);
  const prevMinimizedRef = useRef<boolean>(isMinimized);
  const prevOpenRef = useRef<boolean>(isOpen);
  const phaseRef = useRef<GeniePhase>(phase);
  phaseRef.current = phase;

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cancelAnimation = useCallback(() => {
    if (animRef.current) {
      animRef.current.onfinish = null;
      animRef.current.oncancel = null;
      try {
        animRef.current.cancel();
      } catch {}
      animRef.current = null;
    }
  }, []);

  const triggerDockBounce = useCallback(() => {
    if (bounceTimerRef.current !== null) {
      window.clearTimeout(bounceTimerRef.current);
    }
    setDockBouncing(true);
    bounceTimerRef.current = window.setTimeout(() => {
      setDockBouncing(false);
      bounceTimerRef.current = null;
    }, 430);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      cancelAnimation();
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
    };
  }, [clearTimers, cancelAnimation]);

  const finishMinimize = useCallback(() => {
    clearTimers();
    setPhase('idle');
    setIsMinimized(true);
    triggerDockBounce();
  }, [clearTimers, setIsMinimized, triggerDockBounce]);

  const finishRestore = useCallback(() => {
    clearTimers();
    setPhase('idle');
  }, [clearTimers]);

  const triggerMinimize = useCallback(() => {
    if (isMinimized || phaseRef.current === 'minimizing') return;
    clearTimers();
    setPhase('minimizing');
  }, [isMinimized, clearTimers]);

  const triggerRestore = useCallback(() => {
    if (phaseRef.current === 'restoring' && !isMinimized) return;
    clearTimers();
    triggerDockBounce();
    setPhase('restoring');
    setIsMinimized(false);
  }, [isMinimized, clearTimers, triggerDockBounce, setIsMinimized]);

  // Synchronously handle external state transitions (e.g., Spotlight / Dock / Contact setting isMinimized=false, or modal opening from Dock)
  useLayoutEffect(() => {
    const wasMinimized = prevMinimizedRef.current;
    const wasOpen = prevOpenRef.current;
    prevMinimizedRef.current = isMinimized;
    prevOpenRef.current = isOpen;

    if (!isOpen) {
      clearTimers();
      cancelAnimation();
      if (phaseRef.current !== 'idle') setPhase('idle');
      return;
    }

    // Restored externally (e.g., setIsTerminalMinimized(false) from Spotlight or Contact button)
    if (wasMinimized && !isMinimized && phaseRef.current !== 'restoring') {
      clearTimers();
      setPhase('restoring');
      triggerDockBounce();
      return;
    }

    // Opened from Dock
    if (!wasOpen && isOpen && !isMinimized && animateOnOpenFromDock && dockSelector) {
      const hasDockTarget = Boolean(document.querySelector(dockSelector));
      if (hasDockTarget) {
        clearTimers();
        setPhase('restoring');
        triggerDockBounce();
      }
    }
  }, [
    isOpen,
    isMinimized,
    animateOnOpenFromDock,
    dockSelector,
    clearTimers,
    cancelAnimation,
    triggerDockBounce,
  ]);

  // Drive smooth Web Animations API Genie trajectory before browser paint
  useLayoutEffect(() => {
    const el = windowRef.current;
    cancelAnimation();
    clearTimers();

    if (phase === 'idle' || !el) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const onDone = phase === 'minimizing' ? finishMinimize : finishRestore;

    if (prefersReducedMotion || typeof el.animate !== 'function') {
      const duration = 140;
      if (typeof el.animate === 'function') {
        const anim = el.animate(
          phase === 'minimizing' ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }],
          { duration, easing: 'ease-out', fill: 'forwards' }
        );
        animRef.current = anim;
        anim.onfinish = () => {
          if (animRef.current === anim) onDone();
        };
      }
      timerRef.current = window.setTimeout(onDone, duration + 40);
      return;
    }

    const targets = measureGenieTargets(el, dockSelector, fallbackCorner);
    if (!targets) {
      onDone();
      return;
    }

    const direction = phase === 'minimizing' ? 'minimize' : 'restore';
    const duration = direction === 'minimize' ? GENIE_MINIMIZE_MS : GENIE_RESTORE_MS;
    const keyframes = buildGenieKeyframes(direction, targets.dx, targets.dy, targets.width);

    const anim = el.animate(keyframes, {
      duration,
      easing: 'linear',
      fill: 'forwards',
    });

    animRef.current = anim;
    anim.onfinish = () => {
      if (animRef.current === anim) {
        onDone();
      }
    };
    timerRef.current = window.setTimeout(() => {
      if (animRef.current === anim) {
        onDone();
      }
    }, duration + 60);
  }, [
    phase,
    dockSelector,
    fallbackCorner,
    cancelAnimation,
    clearTimers,
    finishMinimize,
    finishRestore,
  ]);

  const handleAnimationEnd = useCallback((_e: React.AnimationEvent<HTMLDivElement>) => {
    // Lifecycle is managed deterministically via Web Animations API
  }, []);

  const shouldRenderWindow = isOpen && (keepMounted || !isMinimized || phase === 'minimizing');
  const isHidden = Boolean(keepMounted && isMinimized && phase === 'idle');
  const genieClassName = '';

  return {
    windowRef,
    phase,
    dockBouncing,
    shouldRenderWindow,
    isHidden,
    genieClassName,
    triggerMinimize,
    triggerRestore,
    handleAnimationEnd,
  };
}
