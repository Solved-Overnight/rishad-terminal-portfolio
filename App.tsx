import React, { useState, useEffect, useCallback, useRef } from 'react';
import IdCard from './components/IdCard';
import Terminal from './components/Terminal';
import { SOCIALS } from './constants';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import SettingsModal from './components/SettingsModal';
import HistoryModal from './components/HistoryModal';
import { BlogModal } from './components/BlogModal';
import { ProjectsModal } from './components/ProjectsModal';
import { MobileSlideToTerminal } from './components/MobileSlideToTerminal';
import { MobileMenu } from './components/MobileMenu';
import { UrlPreviewModal } from './components/UrlPreviewModal';
import KaliTopPanel from './components/KaliTopPanel';
import Windows11Desktop from './components/Windows11Desktop';
import LinuxGnomeDesktop from './components/LinuxGnomeDesktop';
import { Folder, MoreHorizontal, Mail, RotateCw, FolderGit2, ArrowDownToLine, Share2, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import Toast from './components/Toast';
import BootScreen from './components/BootScreen';
import SwarmRebuild from './components/SwarmRebuild';
import WhoAmIModal from './components/WhoAmIModal';
import LockScreen from './components/LockScreen';
import PowerOffScreen from './components/PowerOffScreen';
import { HistoryItem } from './types';
import { pushLinuxNotification } from './utils/linuxNotifications';

type SystemStatus = 'active' | 'booting' | 'locked' | 'off';

const TRANSIENT_WINDOW_KEYS = [
  'linux_terminal_minimized',
  'linux_idcard_minimized',
  'linux_terminal_maximized',
  'linux_idcard_maximized',
  'linux_terminal_rect',
  'linux_idcard_rect',
  'linux_active_pane',
  'win11_terminal_geometry',
  'win11_badge_geometry',
  'win11_thispc_geometry',
  'win11_window_states',
  'win11_active_window',
  'win11_active_tab',
  'terminal_sidebar_width',
];

const clearTransientWindowState = () => {
  if (typeof window === 'undefined') return;
  try {
    TRANSIENT_WINDOW_KEYS.forEach((key) => {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    });
  } catch {}
};

// Clear persisted window rects/states synchronously once per page reload
// so both Linux and Windows always start in a 20%-80% split on reload,
// while remembering tab placements during the active session.
if (typeof window !== 'undefined') {
  clearTransientWindowState();
}

interface PowerMenuProps {
    onRestart: () => void;
    onPowerOff: () => void;
    onLogOut: () => void;
}

const PowerMenu: React.FC<PowerMenuProps> = ({ onRestart, onPowerOff, onLogOut }) => (
    <div className="absolute top-full right-0 mt-2 bg-terminal-dim/90 backdrop-blur-md border border-terminal-dim/40 rounded-lg shadow-2xl p-2 z-50 flex flex-col gap-1 w-40 animate-slideInDown origin-top-right">
        <button onClick={onRestart} className="flex items-center gap-2 text-terminal-text hover:bg-terminal-primary hover:text-terminal-black px-3 py-2 rounded transition-colors text-sm text-left whitespace-nowrap">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Restart
        </button>
        <button onClick={onPowerOff} className="flex items-center gap-2 text-terminal-text hover:bg-red-500 hover:text-white px-3 py-2 rounded transition-colors text-sm text-left whitespace-nowrap">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Power Off
        </button>
        <div className="h-px bg-terminal-text-dim/20 my-0.5"></div>
        <button onClick={onLogOut} className="flex items-center gap-2 text-terminal-text hover:bg-terminal-text-dim hover:text-white px-3 py-2 rounded transition-colors text-sm text-left whitespace-nowrap">
             <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Log Out
        </button>
    </div>
);

const PortfolioOS: React.FC = () => {
  const { currentTheme, setTheme } = useTheme();
  // System State - Start with 'booting' to display the OS boot splash screen on app start
  const [systemStatus, setSystemStatus] = useState<SystemStatus>('booting');
  
  // App Logic State
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isBlogOpen, setIsBlogOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isUrlPreviewOpen, setIsUrlPreviewOpen] = useState(false);
  const [selectedBlogId, setSelectedBlogId] = useState<string | null>(null);
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  // On mobile screen version, default to 'profile' (ID card tab) as requested
  const [activeMobileTab, setActiveMobileTab] = useState<'terminal' | 'profile'>('profile');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSwarmRebuildOpen, setIsSwarmRebuildOpen] = useState(false);
  const [rebuildKey, setRebuildKey] = useState(0);
  const [isWhoAmIOpen, setIsWhoAmIOpen] = useState(false);
  const [whoAmIPlayId, setWhoAmIPlayId] = useState(0);

  const handleOpenWhoAmI = useCallback(() => {
    setWhoAmIPlayId(Date.now());
    setIsWhoAmIOpen(true);
  }, []);

  const handleCloseWhoAmI = useCallback(() => {
    setIsWhoAmIOpen(false);
  }, []);

  const handleTriggerRebuild = useCallback(() => {
    setExternalCommand(null);
    if (typeof window !== 'undefined' && window.__swarmRebuild?.app) {
      window.__swarmRebuild.stop(false);
      setIsSwarmRebuildOpen(false);
      return;
    }
    setIsSwarmRebuildOpen(true);
  }, []);

  const handleRebuildComplete = useCallback(() => {
    setIsSwarmRebuildOpen(false);
    setRebuildKey(prev => prev + 1);
    setCommandHistory([]);
    try {
      localStorage.removeItem('terminal_command_history');
    } catch {}
    pushLinuxNotification({
      source: 'Swarm Engine',
      title: 'Workspace Rebuilt',
      message: 'Workspace UI and active windows were reconstructed with swarm cursors.',
      category: 'system',
    });
    setToastMessage("⚡ Workspace UI Recreated Successfully");
  }, []);
  
  const [externalCommand, setExternalCommand] = useState<string | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState(1);

  const [isResizing, setIsResizing] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);

  const [isUndercover, setIsUndercover] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('linux_undercover_active') === 'true' || localStorage.getItem('kali_undercover_active') === 'true';
    }
    return false;
  });

  const [undercoverTransition, setUndercoverTransition] = useState<'to-windows' | 'to-linux' | null>(null);
  const [shouldPlayLinuxStartup, setShouldPlayLinuxStartup] = useState(true);
  const [shouldPlayWindowsStartup, setShouldPlayWindowsStartup] = useState(true);

  const handleToggleUndercover = useCallback(() => {
    if (isMobile) return;
    setUndercoverTransition(prev => {
      if (prev) return prev;
      if (isUndercover) {
        setShouldPlayWindowsStartup(false);
        return 'to-linux';
      } else {
        setShouldPlayLinuxStartup(false);
        return 'to-windows';
      }
    });
  }, [isUndercover, isMobile]);

  const handleUndercoverPreSwitch = useCallback(() => {
    if (undercoverTransition === 'to-windows') {
      setShouldPlayLinuxStartup(false);
      setIsUndercover(true);
      localStorage.setItem('linux_undercover_active', 'true');
    } else if (undercoverTransition === 'to-linux') {
      setShouldPlayWindowsStartup(false);
      setIsUndercover(false);
      localStorage.setItem('linux_undercover_active', 'false');
    }
  }, [undercoverTransition]);

  const handleUndercoverTransitionComplete = useCallback(() => {
    if (undercoverTransition === 'to-windows') {
      setIsUndercover(true);
      localStorage.setItem('linux_undercover_active', 'true');
      pushLinuxNotification({
        source: 'GNOME Shell',
        title: 'Undercover Mode Activated',
        message: 'Linux workspace disguised as Windows 11 desktop.',
        category: 'disguise',
      });
      setToastMessage("🎭 Linux Undercover Activated: Disguised as Windows 11");
    } else if (undercoverTransition === 'to-linux') {
      setIsUndercover(false);
      localStorage.setItem('linux_undercover_active', 'false');
      pushLinuxNotification({
        source: 'GNOME Shell',
        title: 'Undercover Mode Disabled',
        message: 'Restored native Linux GNOME workspace from Windows 11.',
        category: 'disguise',
      });
      setToastMessage("🐧 Linux Undercover Deactivated: Restored Linux OS");
    }
    setUndercoverTransition(null);
  }, [undercoverTransition]);

  const [sidebarWidth, setSidebarWidth] = useState(() => {
      if (typeof window !== 'undefined') {
          const saved = sessionStorage.getItem('terminal_sidebar_width');
          if (saved) {
              const parsed = parseFloat(saved);
              if (!isNaN(parsed) && parsed >= 20 && parsed <= 70) {
                  return parsed;
              }
          }
      }
      return 20;
  });
  
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Refs for Power Button Containers to handle click outside logic
  const desktopPowerRef = useRef<HTMLDivElement>(null);
  const mobilePowerRef = useRef<HTMLDivElement>(null);

  // Mobile 3D ID Card interaction state (flip side, first-interaction cue, & shortcut panel visibility)
  const [isMobileCardFlipped, setIsMobileCardFlipped] = useState(false);
  const [hasInteractedWithCard, setHasInteractedWithCard] = useState(false);
  const [isMobileShortcutPanelHidden, setIsMobileShortcutPanelHidden] = useState(false);

  useEffect(() => {
    const handleCardInteracted = (e: Event) => {
      const detail = (e as CustomEvent<{ flipped?: boolean }>).detail;
      setHasInteractedWithCard(true);
      if (typeof detail?.flipped === 'boolean') {
        setIsMobileCardFlipped(detail.flipped);
      }
    };
    window.addEventListener('mobile-idcard-interacted', handleCardInteracted);
    return () => window.removeEventListener('mobile-idcard-interacted', handleCardInteracted);
  }, []);

  const RESUME_URL = "https://drive.google.com/uc?export=download&id=1m6sMM1gxcfJ8RfRH5Y-OilnpSw1sItu_";

  useEffect(() => {
      try {
        sessionStorage.setItem('terminal_sidebar_width', sidebarWidth.toString());
      } catch {}
  }, [sidebarWidth]);

  const [commandHistory, setCommandHistory] = useState<HistoryItem[]>(() => {
    if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('terminal_command_history');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
                    return parsed.map((cmd: string) => ({
                        command: cmd,
                        output: 'Command executed',
                        timestamp: Date.now()
                    }));
                }
                return parsed;
            } catch (e) {
                console.error("Failed to parse history", e);
                return [];
            }
        }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('terminal_command_history', JSON.stringify(commandHistory));
  }, [commandHistory]);

  // Handle Click Outside for Power Menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Node;
        if (
            (desktopPowerRef.current && desktopPowerRef.current.contains(target)) ||
            (mobilePowerRef.current && mobilePowerRef.current.contains(target))
        ) {
            return;
        }
        setIsPowerMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleClearHistory = () => {
      setCommandHistory([]);
      pushLinuxNotification({
        source: 'Kali Terminal',
        title: 'History Cleared',
        message: 'Terminal session command history was cleared.',
        category: 'terminal',
      });
      setToastMessage("History Cleared Successfully");
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleResize = () => {
        setWindowWidth(window.innerWidth);
        setIsMobile(window.innerWidth < 768);
    };
    handleResize(); 
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // When on mobile, revert kali or undercover theme to matrix default
  useEffect(() => {
    if (isMobile && (currentTheme.id === 'kali' || currentTheme.id === 'undercover')) {
      setTheme('default');
    }
  }, [isMobile, currentTheme.id, setTheme]);

  const startResizing = useCallback(() => {
    setIsResizing(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const resize = useCallback((mouseMoveEvent: MouseEvent) => {
    if (isResizing && containerRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        const newWidth = ((mouseMoveEvent.clientX - containerRect.left) / containerRect.width) * 100;
        if (newWidth >= 20 && newWidth <= 70) {
            setSidebarWidth(newWidth);
        }
    }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
        window.removeEventListener('mousemove', resize);
        window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  // Reset tab states upon website reload / page refresh
  useEffect(() => {
    const handleBeforeUnload = () => {
      clearTransientWindowState();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Power System Actions
  const handleRestart = () => {
      setIsPowerMenuOpen(false);
      clearTransientWindowState();
      setShouldPlayLinuxStartup(true);
      setShouldPlayWindowsStartup(true);
      setSystemStatus('off');
      setTimeout(() => {
          setSystemStatus('booting');
      }, 1000);
  };

  const handlePowerOff = () => {
      setIsPowerMenuOpen(false);
      setSystemStatus('off');
  };

  const handleLogOut = () => {
      setIsPowerMenuOpen(false);
      setSystemStatus('locked');
  };

  const handleBootComplete = useCallback(() => {
      setSystemStatus('active');
  }, []);

  const handleUnlock = () => {
      setSystemStatus('active');
  };

  const handlePowerOn = () => {
      setSystemStatus('booting');
  };

  // Render System States
  if (systemStatus === 'booting') {
      return <BootScreen targetOS={isUndercover && !isMobile ? 'windows' : 'linux'} onComplete={handleBootComplete} />;
  }

  if (systemStatus === 'locked') {
      return <LockScreen onUnlock={handleUnlock} />;
  }

  if (systemStatus === 'off') {
      return <PowerOffScreen onPowerOn={handlePowerOn} />;
  }

  const formattedTime = currentTime.toLocaleString('en-US', { 
    month: '2-digit', 
    day: '2-digit', 
    year: 'numeric', 
    hour: 'numeric', 
    minute: '2-digit', 
    second: '2-digit', 
    hour12: true 
  });

  const sidebarPx = isMobile ? windowWidth : windowWidth * (sidebarWidth / 100);
  const isSidebarCompact = !isMobile && sidebarPx < 400;
  const cardScale = isMobile ? 0.8 : Math.min(1.1, Math.max(0.4, (sidebarPx - 40) / 320));

  const socialLinks = [
    { 
        name: 'GitHub', 
        url: SOCIALS.github, 
        path: "M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" 
    },
    { 
        name: 'LinkedIn', 
        url: SOCIALS.linkedin, 
        path: "M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" 
    },
    { 
        name: 'Facebook', 
        url: "#", 
        path: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385h-3.047v-3.47h3.047v-2.641c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953h-1.513c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385c5.737-.9 10.125-5.864 10.125-11.854z" 
    },
    { 
        name: 'Instagram', 
        url: SOCIALS.instagram, 
        path: "M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6"
    }
  ];

  const handleDownloadResume = () => {
    pushLinuxNotification({
      source: 'Files',
      title: 'Resume Download Started',
      message: 'Cloning Rishad_Habib_Resume.pdf via terminal.',
      category: 'system',
    });
    setExternalCommand(`git clone ${RESUME_URL}`);
    if (isMobile) setActiveMobileTab('terminal');
  };

  return (
    <div 
        ref={containerRef}
        className="h-[100dvh] w-screen bg-terminal-black text-terminal-text font-mono flex flex-col overflow-hidden relative selection:bg-terminal-primary selection:text-terminal-black"
    >
      {/* Undercover Splash Screen Transition between Windows & Linux */}
      {undercoverTransition && (
        <BootScreen 
          targetOS={undercoverTransition === 'to-windows' ? 'windows' : 'linux'}
          onSwitchOS={handleUndercoverPreSwitch}
          onComplete={handleUndercoverTransitionComplete}
        />
      )}

      {isUndercover && !isMobile ? (
        <Windows11Desktop 
          key={`win-desktop-${rebuildKey}`}
          onToggleUndercover={handleToggleUndercover}
          onRunCommand={(cmd) => {
            setExternalCommand(cmd);
          }}
          onOpenProjects={() => setIsProjectsOpen(true)}
          onOpenBlogs={(blogId) => {
            setSelectedBlogId(blogId || null);
            setIsBlogOpen(true);
          }}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenUrlPreview={() => setIsUrlPreviewOpen(true)}
          onRestart={handleRestart}
          onPowerOff={handlePowerOff}
          onLogOut={handleLogOut}
          onDownloadResume={handleDownloadResume}
          onTriggerSwarm={handleTriggerRebuild}
          onOpenWhoAmI={handleOpenWhoAmI}
          commandHistory={commandHistory}
          setCommandHistory={setCommandHistory}
          externalCommand={externalCommand}
          onCommandComplete={() => setExternalCommand(null)}
          playStartupLaunch={shouldPlayWindowsStartup}
          startupPaused={Boolean(undercoverTransition)}
          onStartupLaunchComplete={() => setShouldPlayWindowsStartup(false)}
        />
      ) : !isMobile ? (
        <LinuxGnomeDesktop 
          key={`linux-desktop-${rebuildKey}`}
          onToggleUndercover={handleToggleUndercover}
          onRunCommand={(cmd) => {
            setExternalCommand(cmd);
          }}
          onOpenProjects={() => setIsProjectsOpen(true)}
          onOpenBlogs={(blogId) => {
            setSelectedBlogId(blogId || null);
            setIsBlogOpen(true);
          }}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenUrlPreview={() => setIsUrlPreviewOpen(true)}
          onRestart={handleRestart}
          onPowerOff={handlePowerOff}
          onLogOut={handleLogOut}
          onDownloadResume={handleDownloadResume}
          onTriggerSwarm={handleTriggerRebuild}
          onOpenWhoAmI={handleOpenWhoAmI}
          commandHistory={commandHistory}
          setCommandHistory={setCommandHistory}
          externalCommand={externalCommand}
          onCommandComplete={() => setExternalCommand(null)}
          isSwarmRebuilding={isSwarmRebuildOpen}
          playStartupLaunch={shouldPlayLinuxStartup}
          onStartupLaunchComplete={() => setShouldPlayLinuxStartup(false)}
        />
      ) : (
        <div
          key={`ios-mobile-workspace-${rebuildKey}`}
          className="flex-1 flex flex-col overflow-hidden relative w-full min-h-0 bg-[#000000] text-white"
          style={{
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
          }}
        >
          {/* iOS Navigation Bar */}
          <header className="flex-none h-[50px] bg-[#1c1c1e]/[0.88] backdrop-blur-2xl border-b border-white/[0.08] flex items-center justify-between px-2 z-40 sticky top-0 relative">
            {/* Left: Blogs iOS Toolbar Action */}
            <button
              type="button"
              onClick={() => {
                setSelectedBlogId(null);
                setIsBlogOpen(true);
              }}
              className="min-h-[40px] px-2 flex items-center gap-1.5 text-[#0A84FF] active:opacity-55 transition-opacity cursor-pointer z-10 shrink-0"
              title="Articles & Blogs"
            >
              <Folder className="w-3.5 h-3.5 stroke-[2]" />
              <span className="text-[14px] font-medium tracking-tight">Blogs</span>
            </button>

            {/* Center: Authentic iOS Segmented Control */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
              <div
                className="w-[184px] h-[32px] bg-[#767680]/[0.24] rounded-[9px] p-[2px] flex items-center select-none relative"
                role="tablist"
                aria-label="Mobile View Switcher"
              >
                <div
                  className="absolute top-[2px] bottom-[2px] rounded-[7px] bg-[#636366]/[0.60] shadow-[0_1px_4px_rgba(0,0,0,0.35)] transition-all duration-200 ease-out pointer-events-none"
                  style={{
                    width: 'calc(50% - 2px)',
                    left: activeMobileTab === 'profile' ? '2px' : 'calc(50%)',
                  }}
                />

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeMobileTab === 'profile'}
                  onClick={() => setActiveMobileTab('profile')}
                  className={`relative z-10 w-1/2 h-full flex items-center justify-center rounded-[7px] text-[12.5px] font-semibold tracking-[-0.01em] transition-colors duration-150 cursor-pointer whitespace-nowrap px-2 ${
                    activeMobileTab === 'profile'
                      ? 'text-white'
                      : 'text-[#EBEBF5]/65 active:text-white'
                  }`}
                >
                  ID Card
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeMobileTab === 'terminal'}
                  onClick={() => setActiveMobileTab('terminal')}
                  className={`relative z-10 w-1/2 h-full flex items-center justify-center rounded-[7px] text-[12.5px] font-semibold tracking-[-0.01em] transition-colors duration-150 cursor-pointer whitespace-nowrap px-2 ${
                    activeMobileTab === 'terminal'
                      ? 'text-white'
                      : 'text-[#EBEBF5]/65 active:text-white'
                  }`}
                >
                  Terminal
                </button>
              </div>
            </div>

            {/* Right: iOS Ellipsis Menu Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#0A84FF] active:opacity-55 transition-opacity cursor-pointer z-10 shrink-0"
              title="Menu"
              aria-label="Open Menu"
            >
              <span className="w-[18px] h-[18px] rounded-full border-[1.5px] border-[#0A84FF] flex items-center justify-center">
                <MoreHorizontal className="w-2.5 h-2.5 stroke-[2.2]" />
              </span>
            </button>
          </header>

          {/* Screen 1: ID Card */}
          <div
            data-rebuild="id-card"
            className={`relative flex-1 min-h-0 flex-col items-center justify-between overflow-hidden ${
              activeMobileTab === 'profile' ? 'flex' : 'hidden'
            }`}
            style={{
              background: `radial-gradient(85% 60% at 50% 38%, ${currentTheme.colors.primary}24 0%, rgba(22, 24, 30, 0.94) 50%, #000000 100%)`,
            }}
          >
            {/* Subtle Ambient Studio Horizon Glow behind 3D Pass */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[62%] opacity-65"
              style={{
                background: `radial-gradient(circle at 46% 45%, ${currentTheme.colors.primary}28 0%, transparent 66%)`,
              }}
            />

            {/* Energetic Bungee Identity Header */}
            <div className="relative z-20 text-center pt-2.5 pb-0 px-4 pointer-events-none select-none shrink-0">
              <h1
                className="text-[24px] leading-tight tracking-[0.02em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                style={{ fontFamily: '"Bungee", sans-serif' }}
              >
                Rishad Habib
              </h1>
              <p className="text-[11.5px] font-medium tracking-wide text-[#EBEBF5]/65 mt-0.5">
                AI &amp; ML Engineer
              </p>
            </div>

            {/* Interactive 3D ID Card */}
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center z-10">
              <IdCard isMobile={true} />

              {/* Subtle Gesture Prompt (fades once user flips or drags the card) */}
              <div
                className={`pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[11px] font-medium tracking-[-0.01em] text-[#EBEBF5]/45 whitespace-nowrap transition-opacity duration-500 select-none ${
                  hasInteractedWithCard ? 'opacity-0' : 'opacity-100'
                }`}
              >
                Tap card to flip · Drag to swing
              </div>
            </div>

            {/* Right-Side Edge-Attached Floating Action Panel */}
            <aside
              aria-label="ID Card Quick Actions"
              aria-hidden={isMobileShortcutPanelHidden}
              className={`absolute right-0 top-1/2 -translate-y-1/2 z-30 bg-[#1c1c1e]/[0.72] backdrop-blur-xl border-y border-l border-r-0 border-white/[0.14] rounded-l-[12px] rounded-r-none p-1.5 flex flex-col items-center gap-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isMobileShortcutPanelHidden
                  ? 'translate-x-full opacity-0 pointer-events-none'
                  : 'translate-x-0 opacity-100'
              }`}
            >
              <button
                type="button"
                tabIndex={isMobileShortcutPanelHidden ? -1 : 0}
                onClick={() => setIsMobileShortcutPanelHidden(true)}
                className="min-w-[44px] py-1.5 px-1 rounded-[8px] flex flex-col items-center justify-center gap-0.5 text-white/65 active:text-white active:bg-white/[0.12] active:scale-90 transition-all cursor-pointer"
                title="Hide Shortcuts"
                aria-label="Hide Shortcuts"
              >
                <ChevronRight className="w-3.5 h-3.5 stroke-[2.2]" />
                <span className="text-[9.5px] font-medium tracking-tight leading-none">
                  Hide
                </span>
              </button>

              <div className="w-6 h-px bg-white/[0.1] my-0.5" aria-hidden="true" />

              <button
                type="button"
                tabIndex={isMobileShortcutPanelHidden ? -1 : 0}
                onClick={handleOpenWhoAmI}
                className="min-w-[44px] py-1.5 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1 text-white active:bg-white/[0.12] active:scale-90 transition-all cursor-pointer"
                title="Play Intro Video"
                aria-label="Play Intro Video"
              >
                <span className="w-5 h-5 rounded-[5px] bg-[#FF6B00] flex items-center justify-center shadow-[0_1px_4px_rgba(0,0,0,0.4)]">
                  <Play className="w-2.5 h-2.5 fill-[#111] text-[#111] ml-[1px]" />
                </span>
                <span className="text-[9.5px] font-semibold tracking-tight leading-none text-white">
                  Intro
                </span>
              </button>

              <button
                type="button"
                tabIndex={isMobileShortcutPanelHidden ? -1 : 0}
                onClick={() => window.dispatchEvent(new CustomEvent('mobile-idcard-flip'))}
                className={`min-w-[44px] py-1.5 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1 transition-all active:scale-90 cursor-pointer ${
                  isMobileCardFlipped
                    ? 'bg-[#0A84FF]/25 text-[#0A84FF]'
                    : 'text-white/85 active:bg-white/[0.12]'
                }`}
                title="Flip ID Card"
              >
                <RotateCw
                  className={`w-3.5 h-3.5 stroke-[2] transition-transform duration-300 ${
                    isMobileCardFlipped ? 'rotate-180' : ''
                  }`}
                />
                <span className="text-[9.5px] font-medium tracking-tight leading-none">
                  {isMobileCardFlipped ? 'Front' : 'Flip'}
                </span>
              </button>

              <button
                type="button"
                tabIndex={isMobileShortcutPanelHidden ? -1 : 0}
                onClick={() => setIsProjectsOpen(true)}
                className="min-w-[44px] py-1.5 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1 text-white/85 active:bg-white/[0.12] active:scale-90 transition-all cursor-pointer"
                title="View Projects"
              >
                <FolderGit2 className="w-3.5 h-3.5 stroke-[2]" />
                <span className="text-[9.5px] font-medium tracking-tight leading-none">
                  Projects
                </span>
              </button>

              <button
                type="button"
                tabIndex={isMobileShortcutPanelHidden ? -1 : 0}
                onClick={handleDownloadResume}
                className="min-w-[44px] py-1.5 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1 text-white/85 active:bg-white/[0.12] active:scale-90 transition-all cursor-pointer"
                title="Download Resume"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 stroke-[2]" />
                <span className="text-[9.5px] font-medium tracking-tight leading-none">
                  Resume
                </span>
              </button>

              <button
                type="button"
                tabIndex={isMobileShortcutPanelHidden ? -1 : 0}
                onClick={() => setIsUrlPreviewOpen(true)}
                className="min-w-[44px] py-1.5 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1 text-white/85 active:bg-white/[0.12] active:scale-90 transition-all cursor-pointer"
                title="Share & Preview"
              >
                <Share2 className="w-3.5 h-3.5 stroke-[2]" />
                <span className="text-[9.5px] font-medium tracking-tight leading-none">
                  Share
                </span>
              </button>
            </aside>

            {/* Slim Edge Restore Button (visible only when panel is hidden) */}
            <button
              type="button"
              onClick={() => setIsMobileShortcutPanelHidden(false)}
              aria-hidden={!isMobileShortcutPanelHidden}
              tabIndex={isMobileShortcutPanelHidden ? 0 : -1}
              className={`absolute right-0 top-1/2 -translate-y-1/2 z-30 w-[22px] h-11 bg-[#1c1c1e]/[0.72] backdrop-blur-xl border-y border-l border-r-0 border-white/[0.14] rounded-l-[8px] flex items-center justify-center text-white/75 active:text-white active:bg-white/[0.12] shadow-[-4px_0_16px_rgba(0,0,0,0.3)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                isMobileShortcutPanelHidden
                  ? 'translate-x-0 opacity-100'
                  : 'translate-x-full opacity-0 pointer-events-none'
              }`}
              title="Show Shortcuts"
              aria-label="Show Shortcuts"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>

            {/* Bottom Thumb Zone: Compact Transparent Slider + Transparent Social Dock */}
            <div className="relative z-30 shrink-0 w-full flex flex-col items-center gap-2 pb-2.5 pt-0.5 px-3">
              <MobileSlideToTerminal
                onSlideComplete={() => setActiveMobileTab('terminal')}
              />

              <div className="bg-transparent border border-white/[0.14] rounded-full p-1 flex items-center justify-center gap-1 max-w-[94vw]">
                {socialLinks.map((social) => {
                  const isExternal = social.url && social.url !== '#';
                  return (
                    <a
                      key={social.name}
                      href={isExternal ? social.url : undefined}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        if (!isExternal) {
                          e.preventDefault();
                          setExternalCommand('contact');
                          setActiveMobileTab('terminal');
                        }
                      }}
                      className="w-7 h-7 rounded-full bg-transparent active:bg-white/[0.15] flex items-center justify-center text-white/85 transition-colors shrink-0"
                      title={social.name}
                      aria-label={social.name}
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path fillRule="evenodd" d={social.path} clipRule="evenodd" />
                      </svg>
                    </a>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setExternalCommand('contact');
                    setActiveMobileTab('terminal');
                  }}
                  className="h-7 px-3 rounded-full bg-[#0A84FF] active:bg-[#0070E0] text-white text-[12px] font-semibold tracking-[-0.01em] flex items-center gap-1 transition-colors shrink-0 cursor-pointer shadow-sm"
                  title="Contact Me"
                >
                  <Mail className="w-3 h-3 stroke-[2.2] shrink-0" />
                  <span className="whitespace-nowrap">Contact</span>
                </button>
              </div>
            </div>
          </div>

          {/* Screen 2: Terminal */}
          <div
            data-rebuild="terminal"
            className={`relative flex-1 min-h-0 flex-col bg-[#000000] ${
              activeMobileTab === 'terminal' ? 'flex' : 'hidden'
            }`}
          >
            <div className="flex-1 min-h-0 relative">
              <Terminal
                commandHistory={commandHistory}
                setCommandHistory={setCommandHistory}
                externalCommand={externalCommand}
                onCommandComplete={() => setExternalCommand(null)}
                onRestart={handleRestart}
                onPowerOff={handlePowerOff}
                onLogOut={handleLogOut}
                onOpenBlogsModal={(blogId) => {
                  setSelectedBlogId(blogId || null);
                  setIsBlogOpen(true);
                }}
                onOpenProjectsModal={() => setIsProjectsOpen(true)}
                onOpenUrlPreview={() => setIsUrlPreviewOpen(true)}
                onTriggerSwarm={handleTriggerRebuild}
                isUndercover={false}
                onToggleUndercover={handleToggleUndercover}
                isMobile={true}
              />
            </div>

            {/* Compact iOS Bottom Toolbar */}
            <div
              data-rebuild="bottom-bar"
              className="flex-none h-9 bg-[#1c1c1e]/[0.90] backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-between px-3 z-30 select-none"
            >
              <button
                type="button"
                onClick={() => setIsProjectsOpen(true)}
                className="min-h-[44px] px-1.5 text-[13px] font-medium text-[#0A84FF] active:opacity-55 transition-opacity cursor-pointer"
              >
                Projects
              </button>
              <span className="text-[11px] font-medium tabular-nums text-[#EBEBF5]/55">
                {formattedTime}
              </span>
              <button
                type="button"
                onClick={() => setIsUrlPreviewOpen(true)}
                className="min-h-[44px] px-1.5 text-[13px] font-medium text-[#0A84FF] active:opacity-55 transition-opacity cursor-pointer"
              >
                Share
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} isUndercover={isUndercover && !isMobile} />
      )}

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <HistoryModal 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        history={commandHistory}
        onClear={handleClearHistory}
      />
      <BlogModal 
        isOpen={isBlogOpen} 
        onClose={() => { setIsBlogOpen(false); setSelectedBlogId(null); }} 
        selectedBlogId={selectedBlogId}
        onOpenInTerminal={(cmd) => {
          setExternalCommand(cmd);
          if (isMobile) setActiveMobileTab('terminal');
        }}
      />
      <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
      />
      <UrlPreviewModal
        isOpen={isUrlPreviewOpen}
        onClose={() => setIsUrlPreviewOpen(false)}
      />
      <MobileMenu 
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenBlogs={() => { setSelectedBlogId(null); setIsBlogOpen(true); }}
        onDownloadResume={handleDownloadResume}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onRestart={handleRestart}
        onOpenUrlPreview={() => setIsUrlPreviewOpen(true)}
      />

      {/* Swarm Rebuild Modal Overlay */}
      {isSwarmRebuildOpen && (
        <SwarmRebuild 
          onComplete={handleRebuildComplete} 
          isUndercover={isUndercover && !isMobile} 
        />
      )}

      {/* Who Am I Intro GIF Tab */}
      <WhoAmIModal
        isOpen={isWhoAmIOpen}
        playId={whoAmIPlayId}
        onClose={handleCloseWhoAmI}
        isUndercover={isUndercover && !isMobile}
      />

    </div>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <PortfolioOS />
    </ThemeProvider>
  );
};

export default App;
