import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, forwardRef } from 'react';
import { PROJECTS } from '../constants';
import { Project } from '../types';
import {
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Star,
  GitFork,
  Copy,
  Check,
  Code,
  Activity,
  ShieldCheck,
  FolderGit2,
  Folder,
  FolderOpen,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useMacOSGenie } from '../utils/macosGenie';

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

const GithubIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
    />
  </svg>
);

const ProjectArtwork: React.FC<{ image?: string; title: string; className?: string }> = ({
  image,
  title,
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (!image || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#2b303c] via-[#1c2028] to-[#12141a] p-3 text-center">
        <FolderGit2 className="w-7 h-7 text-[#5ac8fa]/80" />
        <span className="text-[11px] font-medium text-white/80 line-clamp-2">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={title}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
};

interface ProjectCardProps {
  image?: string;
  title: string;
  delay: number;
  isVisible: boolean;
  index: number;
  totalCards: number;
  onClick: () => void;
  isSelected: boolean;
}

export const ProjectCard = forwardRef<HTMLDivElement, ProjectCardProps>(
  ({ image, title, delay, isVisible, index, totalCards, onClick, isSelected }, ref) => {
    let rotation = 0;
    let translateX = 0;
    let translateY = -120;

    if (totalCards === 1) {
      rotation = 0;
      translateX = 0;
      translateY = -154;
    } else {
      const maxAngle = Math.min(32, 14 * (totalCards - 1));
      const angleStep = (maxAngle * 2) / (totalCards - 1);
      rotation = -maxAngle + index * angleStep;

      const maxTranslateX = Math.min(160, 68 * (totalCards - 1));
      const translateXStep = (maxTranslateX * 2) / (totalCards - 1);
      translateX = -maxTranslateX + index * translateXStep;

      const norm = (index - (totalCards - 1) / 2) / ((totalCards - 1) / 2 || 1);
      translateY = -150 - (1 - norm * norm) * 22;
    }

    return (
      <div
        ref={ref}
        className={cn(
          'absolute w-32 h-44 rounded-[10px] overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.5)] border border-white/[0.2] bg-[#1e1e22] transition-all duration-300 cursor-pointer hover:scale-110 group',
          isSelected && 'opacity-0 pointer-events-none'
        )}
        style={{
          transform: isVisible
            ? `translateY(${translateY}px) translateX(${translateX}px) rotate(${rotation}deg) scale(1)`
            : 'translateY(0px) translateX(0px) rotate(0deg) scale(0.4)',
          opacity: isSelected ? 0 : isVisible ? 1 : 0,
          transition: `all 600ms cubic-bezier(0.34, 1.56, 0.64, 1) ${delay}ms`,
          zIndex: isVisible ? 20 + index : 10 - index,
          left: '-48px',
          top: '-64px',
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <ProjectArtwork
          image={image}
          title={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="absolute bottom-2 left-2 right-2">
          <p className="text-[10.5px] font-medium truncate text-white leading-tight">{title}</p>
        </div>
      </div>
    );
  }
);

ProjectCard.displayName = 'ProjectCard';

interface ImageLightboxProps {
  projects: Project[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  sourceRect: DOMRect | null;
  stageRect?: DOMRect | null;
  onCloseComplete?: () => void;
  onNavigate: (index: number) => void;
}

export function ImageLightbox({
  projects,
  currentIndex,
  isOpen,
  onClose,
  sourceRect,
  stageRect,
  onCloseComplete,
  onNavigate,
}: ImageLightboxProps) {
  const [animationPhase, setAnimationPhase] = useState<'initial' | 'animating' | 'complete'>('initial');
  const [isClosing, setIsClosing] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [internalIndex, setInternalIndex] = useState(currentIndex);
  const [isSliding, setIsSliding] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'features' | 'tech'>('overview');
  const containerRef = useRef<HTMLDivElement>(null);

  const totalProjects = projects.length;
  const hasNext = internalIndex < totalProjects - 1;
  const hasPrev = internalIndex > 0;
  const currentProject = projects[internalIndex];

  useEffect(() => {
    if (isOpen && currentIndex !== internalIndex && !isSliding) {
      setIsSliding(true);
      const timer = setTimeout(() => {
        setInternalIndex(currentIndex);
        setIsSliding(false);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, isOpen, internalIndex, isSliding]);

  useEffect(() => {
    if (isOpen) {
      setInternalIndex(currentIndex);
      setIsSliding(false);
    }
  }, [isOpen, currentIndex]);

  const navigateNext = useCallback(() => {
    if (internalIndex >= totalProjects - 1 || isSliding) return;
    onNavigate(internalIndex + 1);
  }, [internalIndex, totalProjects, isSliding, onNavigate]);

  const navigatePrev = useCallback(() => {
    if (internalIndex <= 0 || isSliding) return;
    onNavigate(internalIndex - 1);
  }, [internalIndex, isSliding, onNavigate]);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    onClose();
    setTimeout(() => {
      setIsClosing(false);
      setShouldRender(false);
      setAnimationPhase('initial');
      onCloseComplete?.();
    }, 360);
  }, [onClose, onCloseComplete]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowRight') navigateNext();
      if (e.key === 'ArrowLeft') navigatePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose, navigateNext, navigatePrev]);

  useLayoutEffect(() => {
    if (isOpen && sourceRect) {
      setShouldRender(true);
      setAnimationPhase('initial');
      setIsClosing(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimationPhase('animating');
        });
      });
      const timer = setTimeout(() => {
        setAnimationPhase('complete');
      }, 480);
      return () => clearTimeout(timer);
    }
  }, [isOpen, sourceRect]);

  const handleDotClick = (idx: number) => {
    if (isSliding || idx === internalIndex) return;
    onNavigate(idx);
  };

  const handleCopyGithub = (url?: string) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!shouldRender || !currentProject) return null;

  const getCardDimensions = () => {
    const explorerW = stageRect ? stageRect.width : Math.min(window.innerWidth * 0.9, 1300);
    const explorerH = stageRect ? stageRect.height : Math.min(window.innerHeight * 0.9, 800);
    const isMobile = window.innerWidth < 768;

    const targetWidth = Math.round(isMobile ? window.innerWidth * 0.94 : explorerW * 0.7);
    const targetHeight = Math.min(explorerH * 0.88, 700);
    return { targetWidth, targetHeight };
  };

  const getInitialStyles = (): React.CSSProperties => {
    if (!sourceRect) return {};
    const { targetWidth, targetHeight } = getCardDimensions();
    const containerW = stageRect ? stageRect.width : window.innerWidth;
    const containerH = stageRect ? stageRect.height : window.innerHeight;
    const targetCenterX = containerW / 2 + (containerW >= 768 ? 20 : 0);
    const targetCenterY = containerH / 2;

    const sourceCenterX = (stageRect ? sourceRect.left - stageRect.left : sourceRect.left) + sourceRect.width / 2;
    const sourceCenterY = (stageRect ? sourceRect.top - stageRect.top : sourceRect.top) + sourceRect.height / 2;

    const deltaX = sourceCenterX - targetCenterX;
    const deltaY = sourceCenterY - targetCenterY;

    const scaleX = sourceRect.width / targetWidth;
    const scaleY = sourceRect.height / targetHeight;

    return {
      transform: `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})`,
      opacity: 1,
    };
  };

  const getFinalStyles = (): React.CSSProperties => ({
    transform: 'translate(0, 0) scale(1, 1)',
    opacity: 1,
  });

  const currentStyles = animationPhase === 'initial' && !isClosing ? getInitialStyles() : getFinalStyles();

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 select-none overflow-hidden"
      onClick={handleClose}
      style={{
        opacity: isClosing ? 0 : 1,
        transition: 'opacity 320ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Quick Look Scrim */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-xl"
        style={{
          opacity: animationPhase === 'initial' && !isClosing ? 0 : 1,
          transition: 'opacity 350ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {/* Quick Look Navigation Chevrons */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          navigatePrev();
        }}
        disabled={!hasPrev || isSliding}
        className="absolute left-3 md:left-7 z-50 w-10 h-10 flex items-center justify-center rounded-full bg-[#2a2a2d]/85 hover:bg-[#3a3a3f] backdrop-blur-xl border border-white/[0.14] text-white/90 shadow-lg transition-all cursor-default disabled:opacity-0 disabled:pointer-events-none"
        style={{
          opacity: animationPhase === 'complete' && !isClosing && hasPrev ? 1 : 0,
        }}
        title="Previous Project"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          navigateNext();
        }}
        disabled={!hasNext || isSliding}
        className="absolute right-3 md:right-7 z-50 w-10 h-10 flex items-center justify-center rounded-full bg-[#2a2a2d]/85 hover:bg-[#3a3a3f] backdrop-blur-xl border border-white/[0.14] text-white/90 shadow-lg transition-all cursor-default disabled:opacity-0 disabled:pointer-events-none"
        style={{
          opacity: animationPhase === 'complete' && !isClosing && hasNext ? 1 : 0,
        }}
        title="Next Project"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Quick Look Sheet */}
      <div
        ref={containerRef}
        className="relative z-10 max-h-[90vh] flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
        style={{
          ...currentStyles,
          width: `${getCardDimensions().targetWidth}px`,
          maxWidth: '96vw',
          transform: isClosing ? 'translate(0, 0) scale(0.94)' : currentStyles.transform,
          transition:
            animationPhase === 'initial' && !isClosing
              ? 'none'
              : 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1), opacity 350ms ease-out',
          transformOrigin: 'center center',
        }}
      >
        <div
          className="relative overflow-hidden flex flex-col bg-[#1c1c1e]/95 backdrop-blur-3xl border border-white/[0.16] shadow-[0_32px_90px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.12)] font-sans text-white"
          style={{
            borderRadius: animationPhase === 'initial' && !isClosing ? '10px' : '14px',
            transition: 'border-radius 450ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Quick Look Titlebar */}
          <div className="h-10 px-3.5 bg-[#2a2a2d]/85 border-b border-white/[0.08] flex items-center justify-between flex-shrink-0 relative">
            <div className="flex items-center gap-2 group/traffic z-10">
              <button
                onClick={handleClose}
                className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
                title="Close Preview"
              >
                <span className="opacity-0 group-hover/traffic:opacity-100">×</span>
              </button>
              <span className="w-3 h-3 rounded-full bg-white/[0.15] border border-white/[0.08]" />
              <span className="w-3 h-3 rounded-full bg-white/[0.15] border border-white/[0.08]" />
            </div>

            <div className="absolute left-1/2 -translate-x-1/2 text-[12.5px] font-medium text-white/85 truncate max-w-[60%] pointer-events-none">
              {currentProject.name}
            </div>

            <button
              onClick={handleClose}
              className="p-1 rounded-[5px] text-white/55 hover:text-white hover:bg-white/[0.08] transition-colors z-10 cursor-default"
              title="Close (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Banner Stage */}
          <div className="relative overflow-hidden h-48 sm:h-60 flex-shrink-0 bg-[#141416]">
            <div
              className="flex h-full"
              style={{
                transform: `translateX(-${internalIndex * 100}%)`,
                transition: isSliding ? 'transform 400ms cubic-bezier(0.32, 0.72, 0, 1)' : 'none',
              }}
            >
              {projects.map((proj) => (
                <div key={proj.id || proj.name} className="w-full h-full flex-shrink-0 relative">
                  <ProjectArtwork image={proj.image} title={proj.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1c1c1e] via-black/25 to-transparent" />
                </div>
              ))}
            </div>

            {/* Pagination Dots */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/[0.1]">
              {projects.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => handleDotClick(idx)}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300 cursor-default',
                    idx === internalIndex ? 'w-5 bg-[#0a84ff]' : 'w-1.5 bg-white/40 hover:bg-white/75'
                  )}
                />
              ))}
            </div>
          </div>

          {/* Segmented Tabs + Stats */}
          <div className="px-5 py-2.5 bg-[#232326]/80 border-y border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-0.5 rounded-[8px] bg-white/[0.07] border border-white/[0.06]">
              {(['overview', 'features', 'tech'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'px-3 py-1 rounded-[6px] text-[12px] font-medium transition-all cursor-default capitalize',
                    activeTab === tab
                      ? 'bg-[#3a3a3f] text-white shadow-sm'
                      : 'text-white/60 hover:text-white/90'
                  )}
                >
                  {tab === 'tech' ? 'Tech Stack' : tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 text-[12px] text-white/65 tabular-nums">
              {currentProject.stars !== undefined && (
                <span className="flex items-center gap-1 font-medium text-white/85">
                  <Star className="w-3.5 h-3.5 fill-[#ff9f0a] text-[#ff9f0a]" />
                  {currentProject.stars}
                </span>
              )}
              {currentProject.forks !== undefined && (
                <span className="flex items-center gap-1">
                  <GitFork className="w-3.5 h-3.5" />
                  {currentProject.forks}
                </span>
              )}
            </div>
          </div>

          {/* Scrollable Details */}
          <div className="p-5 overflow-y-auto max-h-[38vh] custom-scrollbar space-y-4 select-text">
            <div>
              <div className="text-[11.5px] text-[#5ac8fa] font-medium mb-1">
                {currentProject.category || 'AI & Machine Learning'}
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-white">
                {currentProject.name}
              </h2>
              <p className="text-[13px] text-white/60 mt-0.5">
                {currentProject.tagline || currentProject.description}
              </p>
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-4">
                <p className="text-[13.5px] leading-relaxed p-3.5 rounded-[9px] bg-white/[0.04] border border-white/[0.08] text-white/85">
                  {currentProject.longDescription || currentProject.description}
                </p>

                {currentProject.highlights && currentProject.highlights.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[12px] font-semibold text-white/65 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-[#0a84ff]" />
                      <span>Highlights</span>
                    </h4>
                    <div className="grid grid-cols-3 gap-2.5">
                      {currentProject.highlights.map((h, i) => (
                        <div
                          key={i}
                          className="border border-white/[0.08] bg-white/[0.04] p-3 rounded-[9px] text-center"
                        >
                          <div className="text-[11px] text-white/50">{h.label}</div>
                          <div className="text-[15px] font-semibold tabular-nums text-white mt-0.5">
                            {h.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'features' && (
              <div className="space-y-2.5">
                <h4 className="text-[12px] font-semibold text-white/65 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#30d158]" />
                  <span>Capabilities</span>
                </h4>
                <div className="space-y-2">
                  {currentProject.features?.map((feat, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-3 rounded-[9px] bg-white/[0.04] border border-white/[0.08]"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#0a84ff]/20 text-[#5ac8fa] flex items-center justify-center text-[11px] font-semibold tabular-nums flex-shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-[12.5px] leading-relaxed text-white/85">{feat}</span>
                    </div>
                  )) || (
                    <p className="text-[12.5px] text-white/50">
                      Architecture details are documented in the repository.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'tech' && (
              <div className="space-y-2.5">
                <h4 className="text-[12px] font-semibold text-white/65 flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-[#0a84ff]" />
                  <span>Technologies</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {currentProject.tech.map((t) => (
                    <div
                      key={t}
                      className="px-3 py-2 rounded-[8px] bg-white/[0.04] border border-white/[0.08] text-[12.5px] font-medium text-white/90 truncate"
                    >
                      {t}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Footer */}
          <div className="px-5 py-3 bg-[#242427]/85 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11.5px] text-white/45">
              Use arrow keys to navigate
            </div>

            <div className="flex items-center gap-2">
              {currentProject.github && (
                <button
                  onClick={() => handleCopyGithub(currentProject.github)}
                  className="px-3 py-1.5 rounded-[7px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-[12px] font-medium text-white/90 flex items-center gap-1.5 transition-colors cursor-default"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-[#30d158]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Repo'}</span>
                </button>
              )}

              {currentProject.github && (
                <a
                  href={currentProject.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-[7px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-[12px] font-medium text-white/90 flex items-center gap-1.5 transition-colors"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  <span>GitHub</span>
                </a>
              )}

              {currentProject.link && currentProject.link !== '#' && (
                <a
                  href={currentProject.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-1.5 rounded-[7px] bg-[#0a84ff] hover:bg-[#0071e3] text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                >
                  <span>Open Live</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AnimatedFolderProps {
  title: string;
  projects: Project[];
  className?: string;
  onSelectProject: (project: Project, index: number, rect: DOMRect | null) => void;
  hiddenCardId?: string | null;
  isLight?: boolean;
}

export function AnimatedFolder({
  title,
  projects,
  className,
  onSelectProject,
  hiddenCardId,
  isLight = false,
}: AnimatedFolderProps) {
  const [isHovered, setIsHovered] = useState(false);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleProjectClick = (project: Project, index: number) => {
    const cardEl = cardRefs.current[index];
    const rect = cardEl ? cardEl.getBoundingClientRect() : null;
    onSelectProject(project, index, rect);
  };

  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center select-none p-4 sm:p-6 pt-12 sm:pt-14 cursor-pointer group',
        className
      )}
      style={{
        width: '100%',
        maxWidth: '520px',
        minHeight: '400px',
        perspective: '1000px',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative flex items-center justify-center mb-5 mt-4" style={{ height: '250px', width: '340px' }}>
        {/* macOS Folder Back Layer */}
        <div
          className="absolute w-64 h-44 rounded-[16px] shadow-md border border-[#3a86e8]/50"
          style={{
            top: 'calc(50% - 88px)',
            transformOrigin: 'bottom center',
            transform: isHovered ? 'rotateX(-18deg)' : 'rotateX(0deg)',
            transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            zIndex: 10,
            background: 'linear-gradient(180deg, #4b9cf5 0%, #2f77cf 100%)',
          }}
        />

        {/* macOS Folder Tab */}
        <div
          className="absolute w-24 h-7 rounded-t-[10px] border-t border-x border-[#59a7ff]/50"
          style={{
            top: 'calc(50% - 88px - 20px)',
            left: 'calc(50% - 128px + 18px)',
            transformOrigin: 'bottom center',
            transform: isHovered ? 'rotateX(-28deg) translateY(-3px)' : 'rotateX(0deg)',
            transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            zIndex: 10,
            background: '#4b9cf5',
          }}
        />

        {/* Fan-out Project Cards */}
        <div
          className="absolute"
          style={{
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 20,
          }}
        >
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id || project.name}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              image={project.image}
              title={project.name}
              delay={index * 60}
              isVisible={isHovered}
              index={index}
              totalCards={projects.length}
              onClick={() => handleProjectClick(project, index)}
              isSelected={hiddenCardId === (project.id || project.name)}
            />
          ))}
        </div>

        {/* macOS Folder Front Layer */}
        <div
          className="absolute w-64 h-44 rounded-[16px] shadow-[0_20px_42px_rgba(0,0,0,0.45)] border border-[#74b9ff]/45"
          style={{
            top: 'calc(50% - 88px + 4px)',
            transformOrigin: 'bottom center',
            transform: isHovered ? 'rotateX(28deg) translateY(14px)' : 'rotateX(0deg)',
            transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            zIndex: 30,
            background: 'linear-gradient(180deg, #6bb5ff 0%, #3d8de8 100%)',
          }}
        />

        {/* Subtle Top Highlight */}
        <div
          className="absolute w-64 h-44 rounded-[16px] overflow-hidden pointer-events-none"
          style={{
            top: 'calc(50% - 88px + 4px)',
            background: 'linear-gradient(160deg, rgba(255,255,255,0.28) 0%, transparent 48%)',
            transformOrigin: 'bottom center',
            transform: isHovered ? 'rotateX(28deg) translateY(14px)' : 'rotateX(0deg)',
            transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            zIndex: 31,
          }}
        />
      </div>

      {/* Folder Label */}
      <h3
        className={cn(
          'text-[18px] font-semibold tracking-[-0.01em] mt-2 transition-all duration-300 text-center',
          isHovered ? 'text-[#0a84ff] translate-y-1' : isLight ? 'text-[#1d1d1f]' : 'text-white'
        )}
      >
        {title}
      </h3>

      <p className={cn('text-[12px] mt-1 tabular-nums', isLight ? 'text-[#6e6e73]' : 'text-white/55')}>
        {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </p>

      <div
        className={cn(
          'mt-2.5 text-[11.5px] transition-all duration-300',
          isLight ? 'text-[#8e8e93]' : 'text-white/40'
        )}
        style={{
          opacity: isHovered ? 0 : 0.9,
          transform: isHovered ? 'translateY(6px)' : 'translateY(0)',
        }}
      >
        Hover folder to fan out cards
      </div>
    </div>
  );
}

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject?: (project: Project) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({ isOpen, onClose }) => {
  const { currentTheme } = useTheme();
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);

  const genie = useMacOSGenie({
    isOpen,
    isMinimized,
    setIsMinimized,
    dockSelector: '[data-dock-app="projects"]',
    fallbackCorner: 'bottom-right',
  });

  const [currentFolderIndex, setCurrentFolderIndex] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('left');
  const [animationKey, setAnimationKey] = useState<number>(0);
  const [isCardOpen, setIsCardOpen] = useState<boolean>(false);
  const [isDirMinimized, setIsDirMinimized] = useState<boolean>(false);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number | null>(null);
  const [selectedSourceRect, setSelectedSourceRect] = useState<DOMRect | null>(null);
  const [hiddenCardId, setHiddenCardId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);

  const measureStage = useCallback(() => {
    if (stageRef.current) {
      setStageRect(stageRef.current.getBoundingClientRect());
    }
  }, []);

  useEffect(() => {
    measureStage();
    const timer = window.setTimeout(measureStage, 420);
    window.addEventListener('resize', measureStage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', measureStage);
    };
  }, [measureStage, isOpen, isMaximized, isMinimized]);

  useEffect(() => {
    setIsDirMinimized(isCardOpen);
    measureStage();
  }, [isCardOpen, measureStage]);

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [mobileProjectTab, setMobileProjectTab] = useState<'overview' | 'features' | 'tech'>('overview');
  const [copiedMobileGithub, setCopiedMobileGithub] = useState<boolean>(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsMaximized(false);
      setIsMinimized(false);
      setIsCardOpen(false);
      setIsDirMinimized(false);
      setSelectedProjectIndex(null);
      setSelectedSourceRect(null);
      setHiddenCardId(null);
      setCurrentFolderIndex(0);
      setMobileProjectTab('overview');
    }
  }, [isOpen]);

  const handleSelectProject = (project: Project, index: number, rect: DOMRect | null) => {
    measureStage();
    setSelectedSourceRect(rect);
    setSelectedProjectIndex(index);
    setHiddenCardId(project.id || project.name);
    setIsCardOpen(true);
  };

  const handleCloseLightbox = () => {
    setSelectedProjectIndex(null);
    setSelectedSourceRect(null);
    setIsCardOpen(false);
  };

  const handleCloseComplete = () => {
    setHiddenCardId(null);
  };

  const portfolioFolders = [
    {
      title: 'Generative AI & LLMs',
      projects: PROJECTS.filter(
        (p) => p.category?.includes('AI') || p.category?.includes('Generative') || p.category?.includes('Full Stack')
      ),
    },
    {
      title: 'Computer Vision & ML',
      projects: PROJECTS.filter((p) => p.category?.includes('Vision') || p.category?.includes('Computer')),
    },
    {
      title: 'FinTech & E-Commerce',
      projects: PROJECTS.filter((p) => p.category?.includes('Commerce') || p.category?.includes('E-Commerce')),
    },
    {
      title: 'MLOps & Systems',
      projects: PROJECTS.filter((p) => p.category?.includes('MLOps') || p.category?.includes('Infrastructure')),
    },
  ].filter((folder) => folder.projects.length > 0);

  const totalFolders = portfolioFolders.length;
  const activeFolder = portfolioFolders[currentFolderIndex] || portfolioFolders[0];

  const handleNavigate = (newIndex: number) => {
    setSelectedProjectIndex(newIndex);
    const proj = activeFolder?.projects[newIndex];
    setHiddenCardId(proj ? proj.id || proj.name : null);
  };

  const handlePrevFolder = useCallback(() => {
    setSelectedProjectIndex(null);
    setSelectedSourceRect(null);
    setHiddenCardId(null);
    setIsCardOpen(false);
    setSlideDirection('right');
    setAnimationKey((prev) => prev + 1);
    setCurrentFolderIndex((prev) => (prev > 0 ? prev - 1 : totalFolders - 1));
  }, [totalFolders]);

  const handleNextFolder = useCallback(() => {
    setSelectedProjectIndex(null);
    setSelectedSourceRect(null);
    setHiddenCardId(null);
    setIsCardOpen(false);
    setSlideDirection('left');
    setAnimationKey((prev) => prev + 1);
    setCurrentFolderIndex((prev) => (prev < totalFolders - 1 ? prev + 1 : 0));
  }, [totalFolders]);

  const handleSelectFolder = (idx: number) => {
    if (idx === currentFolderIndex) return;
    setSelectedProjectIndex(null);
    setSelectedSourceRect(null);
    setHiddenCardId(null);
    setIsCardOpen(false);
    setSlideDirection(idx > currentFolderIndex ? 'left' : 'right');
    setAnimationKey((prev) => prev + 1);
    setCurrentFolderIndex(idx);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNextFolder();
      else handlePrevFolder();
    }
    touchStartX.current = null;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen || isCardOpen) return;
      if (e.key === 'ArrowLeft') handlePrevFolder();
      else if (e.key === 'ArrowRight') handleNextFolder();
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCardOpen, handlePrevFolder, handleNextFolder, onClose]);

  if (!isOpen) return null;

  if (isMobile) {
    const mobileProject =
      selectedProjectIndex !== null ? activeFolder.projects[selectedProjectIndex] || null : null;

    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm animate-fadeIn"
        style={{
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
        }}
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full h-[92dvh] rounded-t-[28px] bg-[#1c1c1e]/[0.96] backdrop-blur-3xl border-t border-white/[0.14] shadow-[0_-16px_48px_rgba(0,0,0,0.65)] text-white flex flex-col overflow-hidden select-none"
        >
          {/* iOS Sheet Grabber */}
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-9 h-1 rounded-full bg-white/30" />
          </div>

          {mobileProject ? (
            <>
              {/* iOS Project Detail Header */}
              <div className="h-11 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0 relative">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectIndex(null);
                    setMobileProjectTab('overview');
                  }}
                  className="flex items-center gap-0.5 text-[15px] font-medium text-[#0A84FF] active:opacity-55 cursor-pointer z-10"
                >
                  <ChevronLeft className="w-4 h-4 -ml-1 stroke-[2.2]" />
                  <span>Projects</span>
                </button>

                <span className="absolute left-1/2 -translate-x-1/2 text-[15px] font-semibold text-white truncate max-w-[46%] pointer-events-none">
                  {mobileProject.name}
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  className="text-[15px] font-semibold text-[#0A84FF] active:opacity-55 cursor-pointer z-10"
                >
                  Done
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pb-6 select-text">
                {/* Banner */}
                <div className="relative h-44 bg-[#141416] overflow-hidden">
                  <ProjectArtwork
                    image={mobileProject.image}
                    title={mobileProject.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1c1c1e] via-black/20 to-transparent" />
                </div>

                <div className="px-4 -mt-3 relative z-10 space-y-4">
                  <div>
                    <div className="text-[12px] font-medium text-[#0A84FF]">
                      {mobileProject.category || 'AI & Machine Learning'}
                    </div>
                    <h3 className="text-[20px] font-semibold tracking-tight text-white mt-0.5">
                      {mobileProject.name}
                    </h3>
                    <p className="text-[13px] text-[#EBEBF5]/65 mt-0.5">
                      {mobileProject.tagline || mobileProject.description}
                    </p>
                  </div>

                  {/* Stats Row */}
                  {(mobileProject.stars !== undefined || mobileProject.forks !== undefined) && (
                    <div className="flex items-center gap-4 text-[12.5px] text-[#EBEBF5]/75 tabular-nums">
                      {mobileProject.stars !== undefined && (
                        <span className="flex items-center gap-1 font-medium">
                          <Star className="w-3.5 h-3.5 fill-[#FF9F0A] text-[#FF9F0A]" />
                          {mobileProject.stars}
                        </span>
                      )}
                      {mobileProject.forks !== undefined && (
                        <span className="flex items-center gap-1">
                          <GitFork className="w-3.5 h-3.5" />
                          {mobileProject.forks}
                        </span>
                      )}
                    </div>
                  )}

                  {/* iOS Segmented Control */}
                  <div className="grid grid-cols-3 bg-[#767680]/[0.24] rounded-[9px] p-[2px]">
                    {(['overview', 'features', 'tech'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setMobileProjectTab(tab)}
                        className={`h-7 rounded-[7px] text-[12.5px] font-semibold capitalize transition-colors cursor-pointer ${
                          mobileProjectTab === tab
                            ? 'bg-[#636366]/[0.65] text-white shadow-sm'
                            : 'text-[#EBEBF5]/65'
                        }`}
                      >
                        {tab === 'tech' ? 'Tech Stack' : tab}
                      </button>
                    ))}
                  </div>

                  {mobileProjectTab === 'overview' && (
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-[14px] bg-[#2c2c2e]/[0.88] text-[13.5px] leading-relaxed text-white/85">
                        {mobileProject.longDescription || mobileProject.description}
                      </div>

                      {mobileProject.highlights && mobileProject.highlights.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {mobileProject.highlights.map((h, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-[12px] bg-[#2c2c2e]/[0.88] text-center"
                            >
                              <div className="text-[11px] text-[#EBEBF5]/55 truncate">{h.label}</div>
                              <div className="text-[14px] font-semibold tabular-nums text-white mt-0.5">
                                {h.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {mobileProjectTab === 'features' && (
                    <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                      {mobileProject.features?.map((feat, i) => (
                        <div key={i} className="p-3 flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-[#0A84FF]/20 text-[#0A84FF] flex items-center justify-center text-[11px] font-semibold tabular-nums shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span className="text-[13px] leading-relaxed text-white/85">{feat}</span>
                        </div>
                      )) || (
                        <div className="p-3.5 text-[13px] text-[#EBEBF5]/55">
                          Architecture details are documented in the repository.
                        </div>
                      )}
                    </div>
                  )}

                  {mobileProjectTab === 'tech' && (
                    <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                      {mobileProject.tech.map((t) => (
                        <div key={t} className="px-3.5 py-2.5 text-[13.5px] font-medium text-white">
                          {t}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* iOS Bottom Actions */}
              <div className="px-4 py-3 border-t border-white/[0.08] bg-[#1c1c1e] flex items-center gap-2 shrink-0">
                {mobileProject.github && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(mobileProject.github!);
                      setCopiedMobileGithub(true);
                      setTimeout(() => setCopiedMobileGithub(false), 2000);
                    }}
                    className="h-10 px-3.5 rounded-[11px] bg-[#2c2c2e] text-[13px] font-medium text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedMobileGithub ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedMobileGithub ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
                {mobileProject.github && (
                  <a
                    href={mobileProject.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-10 rounded-[11px] bg-[#2c2c2e] text-[13.5px] font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <GithubIcon className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
                {mobileProject.link && mobileProject.link !== '#' && (
                  <a
                    href={mobileProject.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-10 rounded-[11px] bg-[#0A84FF] text-[13.5px] font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <span>Open Live</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </>
          ) : (
            <>
              {/* iOS Projects Navigation Header */}
              <div className="h-11 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0 relative">
                <span className="text-[12px] text-[#EBEBF5]/55 tabular-nums z-10">
                  {activeFolder.projects.length} apps
                </span>

                <h2 className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold tracking-tight text-white pointer-events-none">
                  Projects
                </h2>

                <button
                  type="button"
                  onClick={onClose}
                  className="text-[15px] font-semibold text-[#0A84FF] active:opacity-55 cursor-pointer z-10"
                >
                  Done
                </button>
              </div>

              {/* Horizontal iOS Category Pills */}
              <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center gap-1.5 overflow-x-auto scrollbar-hide shrink-0">
                {portfolioFolders.map((folder, idx) => {
                  const isActive = idx === currentFolderIndex;
                  return (
                    <button
                      key={folder.title}
                      type="button"
                      onClick={() => handleSelectFolder(idx)}
                      className={`h-7 px-3 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                        isActive ? 'bg-[#0A84FF] text-white' : 'bg-[#2c2c2e] text-[#EBEBF5]/70'
                      }`}
                    >
                      {folder.title}
                    </button>
                  );
                })}
              </div>

              {/* iOS Project Cards List */}
              <div className="flex-1 overflow-y-auto p-4 pb-8 space-y-3">
                {activeFolder.projects.map((proj, idx) => (
                  <button
                    key={proj.id || proj.name}
                    type="button"
                    onClick={() => {
                      setSelectedProjectIndex(idx);
                      setMobileProjectTab('overview');
                    }}
                    className="w-full rounded-[16px] bg-[#2c2c2e]/[0.88] overflow-hidden border border-white/[0.07] text-left active:opacity-85 transition-opacity cursor-pointer"
                  >
                    <div className="w-full aspect-[16/9] bg-[#141416] overflow-hidden relative">
                      <ProjectArtwork
                        image={proj.image}
                        title={proj.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-[#5ac8fa] truncate">
                            {proj.category || activeFolder.title}
                          </div>
                          <div className="text-[15px] font-semibold text-white truncate">
                            {proj.name}
                          </div>
                        </div>
                        {proj.stars !== undefined && (
                          <span className="flex items-center gap-1 text-[11.5px] font-medium text-white/90 shrink-0 tabular-nums">
                            <Star className="w-3 h-3 fill-[#FF9F0A] text-[#FF9F0A]" />
                            {proj.stars}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[12.5px] text-[#EBEBF5]/70 line-clamp-2 leading-snug">
                          {proj.tagline || proj.description}
                        </p>
                        <div className="text-[11px] text-[#EBEBF5]/45 truncate">
                          {proj.tech.slice(0, 4).join(' · ')}
                        </div>
                      </div>
                      <span className="h-7 px-3 rounded-full bg-[#0A84FF]/20 text-[#0A84FF] text-[12px] font-semibold flex items-center shrink-0">
                        Open
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const isLight = currentTheme.isDark === false;

  if (!genie.shouldRenderWindow) {
    return (
      <div
        onClick={() => genie.triggerRestore()}
        className={`fixed bottom-4 right-4 z-50 rounded-[10px] px-3.5 py-2 shadow-[0_14px_36px_rgba(0,0,0,0.45)] border backdrop-blur-2xl flex items-center gap-2 text-[12px] font-medium cursor-default transition-colors animate-fadeIn ${
          isLight
            ? 'bg-[#f5f5f7]/[0.92] border-black/[0.12] text-[#1d1d1f] hover:bg-white'
            : 'bg-[#242427]/[0.92] border-white/[0.16] text-white/90 hover:bg-[#2c2c30]'
        }`}
        title="Restore Projects Window"
      >
        <Folder className="w-4 h-4 text-[#0a84ff] fill-[#0a84ff]/80" />
        <span>Projects</span>
      </div>
    );
  }

  const windowSurface = isLight
    ? 'bg-[#f5f5f7]/[0.92] border-black/[0.12] text-[#1d1d1f]'
    : 'bg-[#1c1c1e]/[0.92] border-white/[0.16] text-white';
  const titlebarSurface = isLight
    ? 'bg-[#ebebee]/[0.92] border-black/[0.08]'
    : 'bg-[#2a2a2d]/[0.92] border-white/[0.08]';
  const sidebarSurface = isLight
    ? 'bg-[#e8e8ed]/[0.92] border-black/[0.08]'
    : 'bg-[#242427]/[0.92] border-white/[0.08]';
  const mutedText = isLight ? 'text-[#6e6e73]' : 'text-white/50';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-[background-color,backdrop-filter] duration-300 select-none ${
        genie.phase === 'minimizing' ? 'bg-transparent backdrop-blur-none pointer-events-none' : 'bg-black/25 backdrop-blur-[2px]'
      }`}
      onClick={onClose}
    >
      <style>{`
        @keyframes swipeSlideLeft {
          0% { transform: translateX(90px) scale(0.92); opacity: 0; }
          100% { transform: translateX(0) scale(1); opacity: 1; }
        }
        @keyframes swipeSlideRight {
          0% { transform: translateX(-90px) scale(0.92); opacity: 0; }
          100% { transform: translateX(0) scale(1); opacity: 1; }
        }
        .animate-swipe-left {
          animation: swipeSlideLeft 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-swipe-right {
          animation: swipeSlideRight 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <div
        ref={genie.windowRef}
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={genie.handleAnimationEnd}
        style={genie.phase !== 'idle' ? { willChange: 'transform, clip-path, opacity', transition: 'none' } : undefined}
        className={`${genie.phase === 'idle' ? 'backdrop-blur-3xl transition-[width,height,box-shadow] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]' : ''} border shadow-[0_28px_80px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col overflow-hidden rounded-[12px] font-sans ${windowSurface} ${genie.genieClassName} ${
          isMaximized
            ? 'w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2.5rem)] h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2.5rem)]'
            : 'w-[min(1152px,calc(100vw-1rem))] sm:w-[min(1152px,calc(100vw-2rem))] h-[min(840px,90vh)]'
        }`}
      >
        {/* macOS Titlebar */}
        <div
          onDoubleClick={() => setIsMaximized((prev) => !prev)}
          className={`h-10 px-3.5 border-b flex items-center justify-between flex-shrink-0 relative ${titlebarSurface}`}
        >
          {/* Left Traffic Lights */}
          <div className="flex items-center gap-2 group/traffic z-10">
            <button
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
              title="Close"
            >
              <span className="opacity-0 group-hover/traffic:opacity-100">×</span>
            </button>
            <button
              onClick={() => genie.triggerMinimize()}
              className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
              title="Minimize"
            >
              <span className="opacity-0 group-hover/traffic:opacity-100">–</span>
            </button>
            <button
              onClick={() => setIsMaximized((prev) => !prev)}
              className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
              title={isMaximized ? 'Restore' : 'Zoom'}
            >
              <span className="opacity-0 group-hover/traffic:opacity-100">+</span>
            </button>
          </div>

          {/* Centered Title */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[12.5px] font-medium pointer-events-none truncate max-w-[60%]">
            <Folder className="w-3.5 h-3.5 text-[#0a84ff] fill-[#0a84ff]/80 shrink-0" />
            <span className="truncate">Projects — {activeFolder.title}</span>
          </div>

          <div className={`text-[11.5px] tabular-nums z-10 ${mutedText}`}>
            {currentFolderIndex + 1} / {totalFolders}
          </div>
        </div>

        {/* Main Stage */}
        <div
          ref={stageRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 relative custom-scrollbar flex flex-col md:flex-row items-center justify-center gap-6"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Left Finder Collections Sidebar */}
          <div
            className={cn(
              'flex flex-col border overflow-hidden transition-all duration-300 ease-in-out',
              sidebarSurface,
              isDirMinimized
                ? 'absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-[60] w-11 rounded-[10px] py-2 px-1 gap-1.5 items-center justify-center shadow-xl'
                : 'w-full md:w-60 flex-shrink-0 z-20 rounded-[10px] relative shadow-sm'
            )}
          >
            {isDirMinimized ? (
              <div className="flex flex-col items-center justify-center gap-1.5 w-full">
                {portfolioFolders.map((folder, idx) => {
                  const isActive = idx === currentFolderIndex;
                  return (
                    <button
                      key={folder.title}
                      onClick={() => {
                        handleSelectFolder(idx);
                        setIsCardOpen(false);
                      }}
                      className={cn(
                        'w-8 h-8 rounded-[7px] flex items-center justify-center transition-colors cursor-default relative group',
                        isActive
                          ? 'bg-[#0a84ff] text-white'
                          : isLight
                          ? 'text-[#6e6e73] hover:bg-black/[0.06]'
                          : 'text-white/65 hover:bg-white/[0.08]'
                      )}
                      title={`${folder.title} (${folder.projects.length})`}
                    >
                      {isActive ? <FolderOpen className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
                    </button>
                  );
                })}
                <button
                  onClick={() => setIsDirMinimized(false)}
                  className={cn(
                    'w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-default mt-1',
                    isLight ? 'hover:bg-black/[0.06] text-[#6e6e73]' : 'hover:bg-white/[0.08] text-white/60'
                  )}
                  title="Expand sidebar"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <div className={`px-3.5 py-2.5 border-b flex items-center justify-between ${isLight ? 'border-black/[0.07]' : 'border-white/[0.08]'}`}>
                  <span className={`text-[11px] font-semibold ${mutedText}`}>Collections</span>
                  <div className="flex items-center gap-1">
                    <span className={`text-[11px] tabular-nums ${mutedText}`}>{portfolioFolders.length}</span>
                    {isCardOpen && (
                      <button
                        onClick={() => setIsDirMinimized(true)}
                        className={`p-1 rounded-[5px] transition-colors cursor-default ${
                          isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
                        }`}
                        title="Collapse sidebar"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-2 flex flex-col gap-0.5">
                  {portfolioFolders.map((folder, idx) => {
                    const isActive = idx === currentFolderIndex;
                    return (
                      <button
                        key={folder.title}
                        onClick={() => handleSelectFolder(idx)}
                        className={cn(
                          'w-full text-left px-2.5 py-2 rounded-[7px] text-[12.5px] flex items-center justify-between gap-2 transition-colors cursor-default',
                          isActive
                            ? 'bg-[#0a84ff] text-white font-medium'
                            : isLight
                            ? 'text-[#1d1d1f]/85 hover:bg-black/[0.05]'
                            : 'text-white/85 hover:bg-white/[0.06]'
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isActive ? (
                            <FolderOpen className="w-4 h-4 shrink-0" />
                          ) : (
                            <Folder className="w-4 h-4 shrink-0 text-[#0a84ff]" />
                          )}
                          <span className="truncate">{folder.title}</span>
                        </div>
                        <span
                          className={cn(
                            'text-[11px] tabular-nums shrink-0',
                            isActive ? 'text-white/80' : mutedText
                          )}
                        >
                          {folder.projects.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Center 3D Folder Stage */}
          <div className="flex-1 w-full max-w-xl flex flex-col items-center justify-center py-4 my-auto relative">
            <div
              key={`${activeFolder.title}-${animationKey}`}
              className={cn(
                'w-full flex items-center justify-center min-h-[320px] sm:min-h-[360px]',
                slideDirection === 'left' ? 'animate-swipe-left' : 'animate-swipe-right'
              )}
            >
              <AnimatedFolder
                title={activeFolder.title}
                projects={activeFolder.projects}
                onSelectProject={handleSelectProject}
                hiddenCardId={hiddenCardId}
                isLight={isLight}
              />
            </div>

            {/* Pagination Dots */}
            <div className="flex items-center gap-2 mt-3">
              {portfolioFolders.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectFolder(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all duration-200 cursor-default',
                    idx === currentFolderIndex
                      ? 'w-7 bg-[#0a84ff]'
                      : isLight
                      ? 'w-2 bg-black/20 hover:bg-black/40'
                      : 'w-2 bg-white/25 hover:bg-white/50'
                  )}
                  title={`Open ${portfolioFolders[idx].title}`}
                />
              ))}
            </div>
          </div>

          {/* Expanded Quick Look Card */}
          {selectedProjectIndex !== null && (
            <ImageLightbox
              projects={activeFolder.projects}
              currentIndex={selectedProjectIndex}
              isOpen={selectedProjectIndex !== null}
              onClose={handleCloseLightbox}
              sourceRect={selectedSourceRect}
              stageRect={stageRect}
              onCloseComplete={handleCloseComplete}
              onNavigate={handleNavigate}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectsModal;
