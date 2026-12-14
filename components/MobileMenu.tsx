import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  History,
  Layers,
  Download,
  Settings,
  RotateCcw,
  ChevronRight,
  Share2,
  Folder,
} from 'lucide-react';
import { playUIClickSound } from '../utils/soundEffects';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenHistory: () => void;
  onOpenProjects: () => void;
  onOpenBlogs?: () => void;
  onDownloadResume: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onOpenUrlPreview: () => void;
  isUndercover?: boolean;
  onToggleUndercover?: () => void;
}

export const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  onOpenHistory,
  onOpenProjects,
  onOpenBlogs,
  onDownloadResume,
  onOpenSettings,
  onRestart,
  onOpenUrlPreview,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      document.body.style.overflow = 'hidden';
      const frame = requestAnimationFrame(() => {
        setAnimateIn(true);
      });
      return () => cancelAnimationFrame(frame);
    } else {
      setAnimateIn(false);
      document.body.style.overflow = '';
      const timer = setTimeout(() => {
        setMounted(false);
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted) return null;

  const menuItems = [
    ...(onOpenBlogs
      ? [
          {
            id: 'blogs',
            label: 'Articles & Blogs',
            sub: 'Read technical notes',
            badgeBg: 'bg-[#32ADE6]',
            icon: <Folder className="w-3 h-3 text-white" />,
            onClick: () => {
              playUIClickSound();
              onClose();
              onOpenBlogs();
            },
          },
        ]
      : []),
    {
      id: 'projects',
      label: 'Projects',
      sub: 'Interactive showcase',
      badgeBg: 'bg-[#0A84FF]',
      icon: <Layers className="w-3 h-3 text-white" />,
      onClick: () => {
        playUIClickSound();
        onClose();
        onOpenProjects();
      },
    },
    {
      id: 'history',
      label: 'Command History',
      sub: 'Session command log',
      badgeBg: 'bg-[#5E5CE6]',
      icon: <History className="w-3 h-3 text-white" />,
      onClick: () => {
        playUIClickSound();
        onClose();
        onOpenHistory();
      },
    },
    {
      id: 'preview',
      label: 'Share & Link Preview',
      sub: 'Portfolio card & QR',
      badgeBg: 'bg-[#30D158]',
      icon: <Share2 className="w-3 h-3 text-white" />,
      onClick: () => {
        playUIClickSound();
        onClose();
        onOpenUrlPreview();
      },
    },
    {
      id: 'resume',
      label: 'Download Resume',
      sub: 'PDF Curriculum Vitae',
      badgeBg: 'bg-[#FF9F0A]',
      icon: <Download className="w-3 h-3 text-white" />,
      onClick: () => {
        playUIClickSound();
        onClose();
        onDownloadResume();
      },
    },
    {
      id: 'settings',
      label: 'Settings',
      sub: 'Themes & sound effects',
      badgeBg: 'bg-[#8E8E93]',
      icon: <Settings className="w-3 h-3 text-white" />,
      onClick: () => {
        playUIClickSound();
        onClose();
        onOpenSettings();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex items-end justify-center overflow-hidden"
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
      }}
    >
      {/* iOS Sheet Scrim */}
      <div
        className={`fixed inset-0 bg-black/55 backdrop-blur-sm transition-opacity duration-300 ease-out ${
          animateIn ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* iOS Bottom Sheet */}
      <div
        ref={sheetRef}
        className={`
          relative z-10 w-full max-w-lg max-h-[85dvh]
          rounded-t-[28px] bg-[#1c1c1e]/[0.94] backdrop-blur-3xl
          border-t border-white/[0.14] shadow-[0_-16px_48px_rgba(0,0,0,0.65)]
          flex flex-col overflow-hidden
          transform transition-all duration-300 ease-out
          ${animateIn ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-80'}
        `}
      >
        {/* iOS Drag Grab Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-9 h-1 rounded-full bg-white/30" />
        </div>

        {/* Navigation Header */}
        <div className="flex items-center justify-between px-5 pt-1 pb-2.5 shrink-0">
          <h2 className="text-[18px] font-semibold tracking-tight text-white">Menu</h2>
          <button
            type="button"
            onClick={() => {
              playUIClickSound();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-full text-white/70 active:opacity-60 transition-opacity cursor-pointer"
            aria-label="Close Menu"
          >
            <span className="w-6 h-6 rounded-full bg-[#2c2c2e] flex items-center justify-center">
              <X className="w-3 h-3 stroke-[2.2]" />
            </span>
          </button>
        </div>

        {/* Scrollable iOS Grouped Inset Content */}
        <div className="px-4 pb-6 overflow-y-auto space-y-3.5">
          {/* Apple ID / Profile Row */}
          <div className="flex items-center gap-3 p-3 rounded-[14px] bg-[#2c2c2e]/[0.85]">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0A84FF] to-[#5E5CE6] flex items-center justify-center text-[13px] font-semibold text-white shrink-0">
              MR
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-white tracking-tight truncate">
                Moniruzzaman Rishad
              </div>
              <div className="text-[12px] text-[#EBEBF5]/60 truncate">
                AI &amp; ML Engineer
              </div>
            </div>
          </div>

          {/* Grouped Inset Settings Rows with Compact iOS Squircle Badges */}
          <div className="rounded-[14px] bg-[#2c2c2e]/[0.85] overflow-hidden divide-y divide-white/[0.08]">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="w-full min-h-[46px] px-3.5 py-2 flex items-center gap-3 text-left active:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <div
                  className={`w-[22px] h-[22px] rounded-[6px] ${item.badgeBg} flex items-center justify-center shrink-0 shadow-sm`}
                >
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-medium text-white truncate">
                    {item.label}
                  </div>
                  <div className="text-[11.5px] text-[#EBEBF5]/55 truncate">
                    {item.sub}
                  </div>
                </div>
                <ChevronRight className="w-3 h-3 text-[#EBEBF5]/35 shrink-0" />
              </button>
            ))}
          </div>

          {/* Separate iOS Inset Action Row */}
          <button
            type="button"
            onClick={() => {
              playUIClickSound();
              onClose();
              onRestart();
            }}
            className="w-full min-h-[46px] px-4 rounded-[14px] bg-[#2c2c2e]/[0.85] active:bg-white/[0.08] flex items-center justify-center gap-2 text-[#FF453A] text-[14px] font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Restart Session</span>
          </button>
        </div>
      </div>
    </div>
  );
};
