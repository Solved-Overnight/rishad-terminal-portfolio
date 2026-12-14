import React, { useState, useEffect, useRef } from 'react';
import {
  CreditCard,
  Terminal as TerminalIcon,
  LayoutGrid,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Folder,
  Layers,
  Globe,
  Clock,
  FileDown,
  Settings,
  RefreshCw,
  Volume2,
  VolumeX,
  Wifi,
  Mail,
  X,
  RotateCcw,
  Lock,
  Power,
  Share2,
} from 'lucide-react';
import IdCard from './IdCard';
import Terminal from './Terminal';
import { MobileSlideToTerminal } from './MobileSlideToTerminal';
import { HistoryItem } from '../types';
import { getSoundSettings, saveSoundSettings, playUIClickSound } from '../utils/soundEffects';

export interface MobileSocialLink {
  name: string;
  url: string;
  path: string;
}

interface MobileIOSExperienceProps {
  activeMobileTab: 'terminal' | 'profile';
  setActiveMobileTab: React.Dispatch<React.SetStateAction<'terminal' | 'profile'>>;
  socialLinks: MobileSocialLink[];
  commandHistory: HistoryItem[];
  setCommandHistory: React.Dispatch<React.SetStateAction<HistoryItem[]>>;
  externalCommand: string | null;
  onCommandComplete: () => void;
  onOpenBlogs: (blogId?: string) => void;
  onOpenProjects: () => void;
  onOpenUrlPreview: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onOpenMobileMenu: () => void;
  onDownloadResume: () => void;
  onRestart: () => void;
  onPowerOff: () => void;
  onLogOut: () => void;
  onTriggerSwarm: () => void;
  onContact: () => void;
}

const IOS_WALLPAPERS = [
  {
    id: 'macos-big-sur',
    name: 'Big Sur',
    url: '/img/MacOS%20Big%20Sur.jpg',
  },
  {
    id: 'macos-big-sur-night',
    name: 'Big Sur Night',
    url: '/img/MacOS%20Big%20Sur%20Night.jpg',
  },
  {
    id: 'macos-golden-gate',
    name: 'Golden Gate',
    url: '/img/MacOS%20Golden%20Gate%20Bridge.jpg',
  },
  {
    id: 'macos-monterey-dark',
    name: 'Monterey',
    url: '/img/MacOS%20Monterey%20Dark.jpg',
  },
  {
    id: 'macos-ventura-light',
    name: 'Ventura',
    url: '/img/MacOS%20Ventura%20Light.jpg',
  },
];

export const MobileIOSExperience: React.FC<MobileIOSExperienceProps> = ({
  activeMobileTab,
  setActiveMobileTab,
  socialLinks,
  commandHistory,
  setCommandHistory,
  externalCommand,
  onCommandComplete,
  onOpenBlogs,
  onOpenProjects,
  onOpenUrlPreview,
  onOpenSettings,
  onOpenHistory,
  onOpenMobileMenu,
  onDownloadResume,
  onRestart,
  onPowerOff,
  onLogOut,
  onTriggerSwarm,
  onContact,
}) => {
  const [showAppsHome, setShowAppsHome] = useState(false);
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [soundEnabled, setSoundEnabled] = useState(() => getSoundSettings().enabled);
  const [wallpaperUrl, setWallpaperUrl] = useState(() => {
    try {
      return (
        localStorage.getItem('mobile_ios_wallpaper') ||
        localStorage.getItem('linux_desktop_wallpaper') ||
        IOS_WALLPAPERS[0].url
      );
    } catch {
      return IOS_WALLPAPERS[0].url;
    }
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeMobileTab === 'terminal') {
      setShowAppsHome(false);
    }
  }, [activeMobileTab]);

  useEffect(() => {
    const handleSoundSync = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && typeof detail.enabled === 'boolean') {
        setSoundEnabled(detail.enabled);
      } else {
        setSoundEnabled(getSoundSettings().enabled);
      }
    };
    window.addEventListener('sound-settings-changed', handleSoundSync);
    return () => window.removeEventListener('sound-settings-changed', handleSoundSync);
  }, []);

  const selectWallpaper = (url: string) => {
    playUIClickSound();
    setWallpaperUrl(url);
    try {
      localStorage.setItem('mobile_ios_wallpaper', url);
    } catch {}
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    saveSoundSettings({ enabled: next });
    setSoundEnabled(next);
    if (next) playUIClickSound();
  };

  const goToProfile = () => {
    playUIClickSound();
    setShowAppsHome(false);
    setActiveMobileTab('profile');
    setIsControlCenterOpen(false);
  };

  const goToTerminal = () => {
    playUIClickSound();
    setShowAppsHome(false);
    setActiveMobileTab('terminal');
    setIsControlCenterOpen(false);
  };

  const goToApps = () => {
    playUIClickSound();
    setShowAppsHome(true);
    setIsControlCenterOpen(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < -55 && !showAppsHome && activeMobileTab === 'profile') {
        goToTerminal();
      } else if (dx > 55 && !showAppsHome && activeMobileTab === 'profile') {
        goToApps();
      } else if (dx < -55 && showAppsHome) {
        setShowAppsHome(false);
        setActiveMobileTab('profile');
      }
    }
    touchStartRef.current = null;
  };

  const timeString = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  });

  const weekdayShort = now.toLocaleDateString('en-US', { weekday: 'long' });
  const dayNumber = now.getDate();
  const monthShort = now.toLocaleDateString('en-US', { month: 'short' });

  const currentMode: 'profile' | 'terminal' | 'apps' = showAppsHome
    ? 'apps'
    : activeMobileTab === 'terminal'
      ? 'terminal'
      : 'profile';

  const appIcons = [
    {
      id: 'projects',
      label: 'Projects',
      bg: 'bg-gradient-to-br from-[#0A84FF] to-[#5E5CE6]',
      icon: Layers,
      action: () => {
        playUIClickSound();
        onOpenProjects();
      },
    },
    {
      id: 'files',
      label: 'Files',
      bg: 'bg-gradient-to-br from-[#32ADE6] to-[#007AFF]',
      icon: Folder,
      action: () => {
        playUIClickSound();
        onOpenBlogs();
      },
    },
    {
      id: 'terminal',
      label: 'Terminal',
      bg: 'bg-gradient-to-br from-[#2c2c2e] to-[#111113] border border-white/[0.16]',
      icon: TerminalIcon,
      action: goToTerminal,
    },
    {
      id: 'preview',
      label: 'Safari',
      bg: 'bg-gradient-to-br from-[#5AC8FA] to-[#0A84FF]',
      icon: Globe,
      action: () => {
        playUIClickSound();
        onOpenUrlPreview();
      },
    },
    {
      id: 'history',
      label: 'History',
      bg: 'bg-gradient-to-br from-[#3A3A3C] to-[#1C1C1E] border border-white/[0.14]',
      icon: Clock,
      action: () => {
        playUIClickSound();
        onOpenHistory();
      },
    },
    {
      id: 'resume',
      label: 'Resume',
      bg: 'bg-gradient-to-br from-[#FF9F0A] to-[#FF6B00]',
      icon: FileDown,
      action: () => {
        playUIClickSound();
        onDownloadResume();
      },
    },
    {
      id: 'settings',
      label: 'Settings',
      bg: 'bg-gradient-to-br from-[#8E8E93] to-[#48484A]',
      icon: Settings,
      action: () => {
        playUIClickSound();
        onOpenSettings();
      },
    },
    {
      id: 'rebuild',
      label: 'Shortcuts',
      bg: 'bg-gradient-to-br from-[#FF375F] to-[#5E5CE6]',
      icon: RefreshCw,
      action: () => {
        playUIClickSound();
        onTriggerSwarm();
      },
    },
  ];

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden flex flex-col font-sans text-white select-none bg-[#0a0a0c]">
      {/* iOS Wallpaper Layer */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-500 scale-[1.02]"
        style={{ backgroundImage: `url("${wallpaperUrl}")` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-black/70 pointer-events-none"
        aria-hidden="true"
      />

      {/* iOS Status Bar + Dynamic Island */}
      <header className="relative z-40 h-10 px-5 flex items-center justify-between shrink-0">
        <span className="text-[15px] font-semibold tracking-tight tabular-nums text-white drop-shadow-sm min-w-[54px]">
          {timeString}
        </span>

        {/* Interactive Dynamic Island */}
        <button
          type="button"
          onClick={() => {
            playUIClickSound();
            setIsControlCenterOpen((prev) => !prev);
          }}
          className="min-w-[116px] h-[30px] px-3 rounded-full bg-black border border-white/[0.12] shadow-lg flex items-center justify-between gap-2 active:scale-95 transition-transform cursor-pointer"
          aria-label="Open Control Center"
        >
          <span className="w-2 h-2 rounded-full bg-[#1c1c1e] ring-1 ring-white/[0.14]" />
          <span className="text-[11px] font-medium text-white/90 tracking-tight truncate">
            {currentMode === 'terminal' ? 'Terminal' : currentMode === 'apps' ? 'Home' : 'Rishad'}
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#0A84FF]/80" />
        </button>

        {/* Status Indicators (tap also opens Control Center) */}
        <button
          type="button"
          onClick={() => {
            playUIClickSound();
            setIsControlCenterOpen((prev) => !prev);
          }}
          className="min-w-[54px] min-h-[44px] flex items-center justify-end gap-1.5 text-white cursor-pointer"
          aria-label="Control Center"
        >
          {/* Signal Bars */}
          <svg className="w-4 h-3" viewBox="0 0 18 12" fill="currentColor" aria-hidden="true">
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="4.5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="9" y="3" width="3" height="9" rx="1" />
            <rect x="13.5" y="0" width="3" height="12" rx="1" opacity="0.4" />
          </svg>
          <Wifi className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
          {/* Battery */}
          <div className="flex items-center gap-[1.5px]" aria-hidden="true">
            <div className="w-[21px] h-[11px] rounded-[3.5px] border border-white/60 p-[1.5px] flex items-center">
              <div className="w-full h-full rounded-[1.5px] bg-white" />
            </div>
            <div className="w-[1.5px] h-[4px] rounded-r-full bg-white/60" />
          </div>
        </button>
      </header>

      {/* Main Content Stage */}
      <main
        className="relative z-10 flex-1 min-h-0 flex flex-col"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* VIEW 1: iOS Lock / Identity Card Stage */}
        {currentMode === 'profile' && (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-between pt-2 pb-[76px] px-4">
            <div className="text-center shrink-0 pt-1">
              <p className="text-[12px] font-medium text-white/75 tracking-tight">
                {weekdayShort}, {monthShort} {dayNumber}
              </p>
              <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-white mt-0.5 drop-shadow-sm">
                Moniruzzaman Rishad
              </h1>
              <p className="text-[13px] font-medium text-white/75 mt-0.5">
                AI &amp; ML Engineer
              </p>
            </div>

            <div className="flex-1 min-h-0 w-full flex items-center justify-center">
              <IdCard isMobile={true} />
            </div>

            <div className="shrink-0 flex flex-col items-center pt-1">
              <MobileSlideToTerminal onSlideComplete={goToTerminal} />
            </div>
          </div>
        )}

        {/* VIEW 2: iOS Frosted Terminal Sheet */}
        {currentMode === 'terminal' && (
          <div className="flex-1 min-h-0 flex flex-col mx-2.5 mt-1 mb-[74px] rounded-[24px] overflow-hidden border border-white/[0.16] bg-[#121214]/[0.92] backdrop-blur-3xl shadow-2xl">
            {/* Compact iOS Sheet Header */}
            <div className="h-11 px-1.5 bg-[#1c1c1e]/[0.94] border-b border-white/[0.08] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={goToProfile}
                className="min-h-[44px] px-2 flex items-center gap-0.5 text-[#0A84FF] active:opacity-60 transition-opacity cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                <span className="text-[15px] font-medium tracking-tight">ID Card</span>
              </button>

              <span className="text-[15px] font-semibold tracking-tight text-white">
                Terminal
              </span>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    playUIClickSound();
                    onOpenHistory();
                  }}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#0A84FF] active:opacity-60 transition-opacity cursor-pointer"
                  aria-label="Command History"
                >
                  <Clock className="w-[18px] h-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUIClickSound();
                    onOpenSettings();
                  }}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#0A84FF] active:opacity-60 transition-opacity cursor-pointer"
                  aria-label="Settings"
                >
                  <Settings className="w-[18px] h-[18px]" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 relative">
              <Terminal
                commandHistory={commandHistory}
                setCommandHistory={setCommandHistory}
                externalCommand={externalCommand}
                onCommandComplete={onCommandComplete}
                onRestart={onRestart}
                onPowerOff={onPowerOff}
                onLogOut={onLogOut}
                onOpenBlogsModal={(blogId) => onOpenBlogs(blogId)}
                onOpenProjectsModal={onOpenProjects}
                onOpenUrlPreview={onOpenUrlPreview}
                onTriggerSwarm={onTriggerSwarm}
                isUndercover={false}
                isMobile={true}
              />
            </div>
          </div>
        )}

        {/* VIEW 3: iPhone Home Screen (Widgets + Squircle Apps + Contacts + Wallpapers) */}
        {currentMode === 'apps' && (
          <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-2 pb-24 space-y-5">
            {/* 2-Column iOS Home Screen Widgets */}
            <div className="grid grid-cols-2 gap-3.5">
              {/* Apple Calendar Widget */}
              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  onOpenHistory();
                }}
                className="aspect-square rounded-[22px] bg-[#1c1c1e]/[0.86] backdrop-blur-2xl border border-white/[0.14] p-4 flex flex-col justify-between text-left active:scale-[0.98] transition-transform cursor-pointer shadow-lg"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF453A]">
                    {weekdayShort}
                  </p>
                  <p className="text-[42px] leading-none font-light tracking-tight tabular-nums text-white mt-1">
                    {dayNumber}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 w-8 rounded-full bg-[#0A84FF]" />
                  <p className="text-[12px] font-medium text-white/80 leading-snug">
                    {commandHistory.length} session cmd{commandHistory.length === 1 ? '' : 's'}
                  </p>
                </div>
              </button>

              {/* Profile & Quick Contact Widget */}
              <div className="aspect-square rounded-[22px] bg-[#1c1c1e]/[0.86] backdrop-blur-2xl border border-white/[0.14] p-3.5 flex flex-col justify-between shadow-lg">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0A84FF] to-[#5E5CE6] flex items-center justify-center text-[13px] font-semibold text-white shrink-0">
                    MR
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-white truncate">Rishad</p>
                    <p className="text-[11px] text-white/60 truncate">AI &amp; ML</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playUIClickSound();
                    onContact();
                  }}
                  className="w-full min-h-[44px] rounded-[14px] bg-[#0A84FF] hover:bg-[#0A84FF]/90 active:scale-[0.98] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                >
                  <Mail className="w-4 h-4" />
                  <span>Contact Me</span>
                </button>
              </div>
            </div>

            {/* 4-Column iPhone Squircle App Grid */}
            <div className="grid grid-cols-4 gap-x-3 gap-y-4 pt-1">
              {appIcons.map((app) => {
                const IconComponent = app.icon;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={app.action}
                    className="flex flex-col items-center gap-1.5 min-h-[44px] active:scale-95 transition-transform cursor-pointer"
                  >
                    <div
                      className={`w-[58px] h-[58px] rounded-[15px] ${app.bg} flex items-center justify-center shadow-lg`}
                    >
                      <IconComponent className="w-[26px] h-[26px] text-white stroke-[1.9]" />
                    </div>
                    <span className="text-[11px] font-medium text-white/90 tracking-tight leading-tight text-center">
                      {app.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Contacts & Socials Grouped Inset Card */}
            <section className="space-y-1.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-white/55 px-1.5">
                Connect
              </h2>
              <div className="rounded-[20px] bg-[#1c1c1e]/[0.86] backdrop-blur-2xl border border-white/[0.14] overflow-hidden divide-y divide-white/[0.08]">
                {socialLinks.map((social) => {
                  const isExternal = social.url && social.url !== '#';
                  return (
                    <a
                      key={social.name}
                      href={isExternal ? social.url : undefined}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        playUIClickSound();
                        if (!isExternal) {
                          e.preventDefault();
                          onContact();
                        }
                      }}
                      className="min-h-[48px] px-3.5 flex items-center justify-between active:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[9px] bg-white/[0.10] flex items-center justify-center text-white">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path fillRule="evenodd" d={social.path} clipRule="evenodd" />
                          </svg>
                        </div>
                        <span className="text-[15px] font-medium text-white">{social.name}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/35" />
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Wallpapers Strip */}
            <section className="space-y-1.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-white/55 px-1.5">
                Wallpaper
              </h2>
              <div className="rounded-[20px] bg-[#1c1c1e]/[0.86] backdrop-blur-2xl border border-white/[0.14] p-3 flex items-center gap-2.5 overflow-x-auto">
                {IOS_WALLPAPERS.map((wp) => {
                  const isSelected = wallpaperUrl === wp.url;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => selectWallpaper(wp.url)}
                      className={`shrink-0 flex flex-col items-center gap-1.5 min-w-[60px] min-h-[44px] cursor-pointer transition-transform active:scale-95`}
                    >
                      <div
                        className={`w-[54px] h-[74px] rounded-[12px] bg-cover bg-center border ${
                          isSelected
                            ? 'ring-2 ring-[#0A84FF] border-white'
                            : 'border-white/[0.18] opacity-80'
                        }`}
                        style={{ backgroundImage: `url("${wp.url}")` }}
                      />
                      <span className="text-[10px] font-medium text-white/80 truncate max-w-[60px]">
                        {wp.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Floating iOS 26 Liquid Glass Bottom Tab Bar */}
      <nav
        aria-label="iPhone Navigation Bar"
        className="fixed bottom-2.5 left-4 right-4 h-[56px] z-40 rounded-[28px] bg-[#1c1c1e]/[0.82] backdrop-blur-3xl border border-white/[0.18] shadow-[0_12px_36px_rgba(0,0,0,0.5)] flex items-center justify-around px-1.5"
      >
        <button
          type="button"
          onClick={goToProfile}
          className={`flex-1 min-h-[44px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
            currentMode === 'profile'
              ? 'bg-white/[0.16] text-white'
              : 'text-white/60 active:text-white'
          }`}
        >
          <CreditCard className="w-[18px] h-[18px] stroke-[2]" />
          <span className="text-[10px] font-medium tracking-tight leading-none">ID Card</span>
        </button>

        <button
          type="button"
          onClick={goToTerminal}
          className={`flex-1 min-h-[44px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
            currentMode === 'terminal'
              ? 'bg-white/[0.16] text-white'
              : 'text-white/60 active:text-white'
          }`}
        >
          <TerminalIcon className="w-[18px] h-[18px] stroke-[2]" />
          <span className="text-[10px] font-medium tracking-tight leading-none">Terminal</span>
        </button>

        <button
          type="button"
          onClick={goToApps}
          className={`flex-1 min-h-[44px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
            currentMode === 'apps'
              ? 'bg-white/[0.16] text-white'
              : 'text-white/60 active:text-white'
          }`}
        >
          <LayoutGrid className="w-[18px] h-[18px] stroke-[2]" />
          <span className="text-[10px] font-medium tracking-tight leading-none">Apps</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playUIClickSound();
            onOpenMobileMenu();
          }}
          className="flex-1 min-h-[44px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 text-white/60 active:text-white transition-all cursor-pointer"
        >
          <MoreHorizontal className="w-[18px] h-[18px] stroke-[2]" />
          <span className="text-[10px] font-medium tracking-tight leading-none">More</span>
        </button>
      </nav>

      {/* iOS Control Center Glass Overlay */}
      {isControlCenterOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-2xl flex flex-col justify-start px-4 pt-12 pb-8 overflow-y-auto"
          onClick={() => setIsControlCenterOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-1">
              <span className="text-[17px] font-semibold tracking-tight text-white">
                Control Center
              </span>
              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  setIsControlCenterOpen(false);
                }}
                className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.12] flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer"
                aria-label="Close Control Center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2x2 Bento Quick Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={toggleSound}
                className={`min-h-[72px] rounded-[22px] p-3.5 flex items-center gap-3 border transition-all cursor-pointer ${
                  soundEnabled
                    ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                    : 'bg-[#1c1c1e]/[0.88] border-white/[0.14] text-white/80'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-white/[0.18] flex items-center justify-center shrink-0">
                  {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-semibold leading-tight">Sound</p>
                  <p className="text-[12px] opacity-80">{soundEnabled ? 'On' : 'Muted'}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={goToTerminal}
                className="min-h-[72px] rounded-[22px] p-3.5 flex items-center gap-3 bg-[#1c1c1e]/[0.88] border border-white/[0.14] text-white active:scale-[0.98] transition-transform cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#30D158]/20 text-[#30D158] flex items-center justify-center shrink-0">
                  <TerminalIcon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-semibold leading-tight">Terminal</p>
                  <p className="text-[12px] text-white/60">Open zsh</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  setIsControlCenterOpen(false);
                  onOpenProjects();
                }}
                className="min-h-[72px] rounded-[22px] p-3.5 flex items-center gap-3 bg-[#1c1c1e]/[0.88] border border-white/[0.14] text-white active:scale-[0.98] transition-transform cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#0A84FF]/20 text-[#0A84FF] flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-semibold leading-tight">Projects</p>
                  <p className="text-[12px] text-white/60">Showcase</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  setIsControlCenterOpen(false);
                  onOpenUrlPreview();
                }}
                className="min-h-[72px] rounded-[22px] p-3.5 flex items-center gap-3 bg-[#1c1c1e]/[0.88] border border-white/[0.14] text-white active:scale-[0.98] transition-transform cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#BF5AF2]/20 text-[#BF5AF2] flex items-center justify-center shrink-0">
                  <Share2 className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-semibold leading-tight">Share</p>
                  <p className="text-[12px] text-white/60">Link card</p>
                </div>
              </button>
            </div>

            {/* Quick Wallpaper Picker */}
            <div className="rounded-[22px] bg-[#1c1c1e]/[0.88] border border-white/[0.14] p-3.5 space-y-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-white/55">
                Wallpaper
              </p>
              <div className="grid grid-cols-5 gap-2">
                {IOS_WALLPAPERS.map((wp) => {
                  const isSelected = wallpaperUrl === wp.url;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => selectWallpaper(wp.url)}
                      className={`h-14 rounded-[12px] bg-cover bg-center border cursor-pointer transition-transform active:scale-95 ${
                        isSelected ? 'ring-2 ring-[#0A84FF] border-white' : 'border-white/[0.16] opacity-80'
                      }`}
                      style={{ backgroundImage: `url("${wp.url}")` }}
                      aria-label={wp.name}
                    />
                  );
                })}
              </div>
            </div>

            {/* Power Actions Row */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  setIsControlCenterOpen(false);
                  onRestart();
                }}
                className="min-h-[52px] rounded-[18px] bg-[#1c1c1e]/[0.88] border border-white/[0.14] flex flex-col items-center justify-center gap-1 text-white active:bg-white/[0.12] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#0A84FF]" />
                <span className="text-[11px] font-medium">Restart</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  setIsControlCenterOpen(false);
                  onLogOut();
                }}
                className="min-h-[52px] rounded-[18px] bg-[#1c1c1e]/[0.88] border border-white/[0.14] flex flex-col items-center justify-center gap-1 text-white active:bg-white/[0.12] cursor-pointer"
              >
                <Lock className="w-4 h-4 text-[#FF9F0A]" />
                <span className="text-[11px] font-medium">Lock</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  setIsControlCenterOpen(false);
                  onPowerOff();
                }}
                className="min-h-[52px] rounded-[18px] bg-[#1c1c1e]/[0.88] border border-white/[0.14] flex flex-col items-center justify-center gap-1 text-white active:bg-white/[0.12] cursor-pointer"
              >
                <Power className="w-4 h-4 text-[#FF453A]" />
                <span className="text-[11px] font-medium">Shut Down</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileIOSExperience;
