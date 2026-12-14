import React, { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { THEMES, ThemeId } from '../utils/themes';
import {
  getSoundSettings,
  saveSoundSettings,
  SoundProfile,
  playMechanicalKeySound,
  playEnterSound,
  playUIClickSound,
} from '../utils/soundEffects';
import { useMacOSGenie } from '../utils/macosGenie';
import {
  Volume2,
  Palette,
  Zap,
  AppWindow,
  Search,
  Share2,
  Info,
  Cpu,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  Globe,
  Terminal,
  Smartphone,
  Mail,
  Send,
  Lock,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SettingsSection =
  | 'appearance'
  | 'sound'
  | 'power'
  | 'apps'
  | 'sharing'
  | 'about';

const SOUND_PROFILES: { id: SoundProfile; name: string; desc: string }[] = [
  { id: 'thocky', name: 'Thocky (Cream)', desc: 'Deep bassy mechanical switch thock' },
  { id: 'clicky', name: 'Clicky (Cherry Blue)', desc: 'Crisp dual-stage tactile click' },
  { id: 'linear', name: 'Linear (Red)', desc: 'Smooth muffled bottom-out impact' },
  { id: 'buckling', name: 'Buckling Spring', desc: 'Vintage IBM metallic ping' },
  { id: 'cyber', name: 'Cyberpunk Synth', desc: 'Retro 8-bit digital terminal blips' },
];

const TwitterIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className = 'w-3.5 h-3.5',
  style,
}) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const LinkedinIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className = 'w-3.5 h-3.5',
  style,
}) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.63a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z" />
  </svg>
);

const QRCodeSVG: React.FC<{ value: string; size?: number; dotColor?: string; bgColor?: string }> = ({
  value,
  size = 152,
  dotColor = '#1d1d1f',
  bgColor = '#ffffff',
}) => {
  const N = 21;
  const matrix: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  const drawFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const mr = row + r;
        const mc = col + c;
        if (mr >= 0 && mr < N && mc >= 0 && mc < N) {
          if (r === -1 || r === 7 || c === -1 || c === 7) {
            matrix[mr][mc] = false;
          } else if (r === 0 || r === 6 || c === 0 || c === 6) {
            matrix[mr][mc] = true;
          } else if (r === 1 || r === 5 || c === 1 || c === 5) {
            matrix[mr][mc] = false;
          } else {
            matrix[mr][mc] = true;
          }
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  for (let i = 8; i < N - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= N - 8;
      const inBottomLeft = r >= N - 8 && c < 8;
      const isTiming = r === 6 || c === 6;

      if (!inTopLeft && !inTopRight && !inBottomLeft && !isTiming) {
        const val = Math.sin(r * 12.9898 + c * 78.233 + hash) * 43758.5453;
        matrix[r][c] = val - Math.floor(val) > 0.46;
      }
    }
  }

  const padding = 10;
  const usableSize = size - padding * 2;
  const cellSize = usableSize / N;

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="rounded-[10px] shadow-md"
        style={{ backgroundColor: bgColor }}
      >
        <rect width={size} height={size} fill={bgColor} rx={10} />
        {matrix.map((row, r) =>
          row.map((cell, c) =>
            cell ? (
              <rect
                key={`${r}-${c}`}
                x={padding + c * cellSize}
                y={padding + r * cellSize}
                width={cellSize - 0.35}
                height={cellSize - 0.35}
                fill={dotColor}
                rx={0.6}
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
};

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { currentTheme, setTheme, updateCustomTheme } = useTheme();
  const [activeSection, setActiveSection] = useState<SettingsSection>('appearance');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);

  const genie = useMacOSGenie({
    isOpen,
    isMinimized,
    setIsMinimized,
    dockSelector: '[data-dock-app="settings"]',
    fallbackCorner: 'bottom-right',
  });

  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);

  const [soundSettings, setSoundSettingsState] = useState(getSoundSettings());
  const [powerMode, setPowerMode] = useState<'performance' | 'balanced' | 'saver'>('performance');
  const [terminalShell, setTerminalShell] = useState<string>('/bin/zsh');

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [mobileSection, setMobileSection] = useState<SettingsSection | null>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSoundSettingsState(getSoundSettings());
    } else {
      setIsMaximized(false);
      setIsMinimized(false);
      setSearchQuery('');
      setMobileSection(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isLight = currentTheme.isDark === false;

  const websiteUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://mzrishad.is-a.dev/';
  const curlCommand = `curl -s "${websiteUrl.replace(/\/$/, '')}/api/profile" | jq .`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(websiteUrl);
    setCopiedLink(true);
    playUIClickSound();
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCurl = () => {
    navigator.clipboard.writeText(curlCommand);
    setCopiedCurl(true);
    playUIClickSound();
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const handleColorChange = (key: string, value: string) => {
    updateCustomTheme({ [key]: value });
  };

  const updateSound = (updates: Parameters<typeof saveSoundSettings>[0]) => {
    const updated = saveSoundSettings(updates);
    setSoundSettingsState(updated);
    playUIClickSound();
  };

  const handleSectionSelect = (section: SettingsSection) => {
    setActiveSection(section);
    playUIClickSound();
  };

  const sectionItems: {
    id: SettingsSection;
    label: string;
    group: 'top' | 'bottom';
    icon: React.ReactNode;
    badgeBg: string;
  }[] = [
    {
      id: 'appearance',
      label: 'Appearance',
      group: 'top',
      icon: <Palette className="w-3.5 h-3.5 text-white" />,
      badgeBg: 'linear-gradient(135deg, #0a84ff, #5e5ce6)',
    },
    {
      id: 'sound',
      label: 'Sound',
      group: 'top',
      icon: <Volume2 className="w-3.5 h-3.5 text-white" />,
      badgeBg: 'linear-gradient(135deg, #ff375f, #ff2d55)',
    },
    {
      id: 'power',
      label: 'Battery & Power',
      group: 'top',
      icon: <Zap className="w-3.5 h-3.5 text-white" />,
      badgeBg: 'linear-gradient(135deg, #30d158, #28cd41)',
    },
    {
      id: 'apps',
      label: 'Shell & Apps',
      group: 'bottom',
      icon: <AppWindow className="w-3.5 h-3.5 text-white" />,
      badgeBg: 'linear-gradient(135deg, #5e5ce6, #7d7aff)',
    },
    {
      id: 'sharing',
      label: 'Sharing',
      group: 'bottom',
      icon: <Share2 className="w-3.5 h-3.5 text-white" />,
      badgeBg: 'linear-gradient(135deg, #32ade6, #0a84ff)',
    },
    {
      id: 'about',
      label: 'About',
      group: 'bottom',
      icon: <Info className="w-3.5 h-3.5 text-white" />,
      badgeBg: 'linear-gradient(135deg, #8e8e93, #636366)',
    },
  ];

  const topSections = sectionItems.filter((s) => s.group === 'top');
  const bottomSections = sectionItems.filter((s) => s.group === 'bottom');
  const filteredSections = searchQuery.trim()
    ? sectionItems.filter((s) => s.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : null;

  const activeMeta = sectionItems.find((s) => s.id === activeSection) || sectionItems[0];
  const currentMobileMeta = mobileSection
    ? sectionItems.find((s) => s.id === mobileSection) || sectionItems[0]
    : null;

  if (isMobile) {
    const mobileSummaryMap: Record<SettingsSection, string> = {
      appearance: currentTheme.name,
      sound: soundSettings.enabled ? 'On' : 'Off',
      power: powerMode === 'performance' ? 'High' : powerMode === 'balanced' ? 'Auto' : 'Low',
      apps: terminalShell.replace('/bin/', ''),
      sharing: 'Public',
      about: 'v2.34',
    };

    const renderMobileRow = (sec: (typeof sectionItems)[number]) => (
      <button
        key={sec.id}
        type="button"
        onClick={() => {
          playUIClickSound();
          setMobileSection(sec.id);
        }}
        className="w-full min-h-[48px] px-3.5 py-2 flex items-center gap-3 text-left active:bg-white/[0.08] transition-colors cursor-pointer"
      >
        <span
          className="w-[22px] h-[22px] rounded-[6px] flex items-center justify-center shrink-0 shadow-sm [&_svg]:w-3 [&_svg]:h-3"
          style={{ background: sec.badgeBg }}
        >
          {sec.icon}
        </span>
        <span className="flex-1 text-[14px] font-medium text-white truncate">{sec.label}</span>
        <span className="text-[13px] text-[#EBEBF5]/55 truncate max-w-[110px]">
          {mobileSummaryMap[sec.id]}
        </span>
        <ChevronRight className="w-3 h-3 text-[#EBEBF5]/35 shrink-0" />
      </button>
    );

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

          {/* iOS Navigation Bar */}
          <div className="h-11 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0 relative">
            <div className="min-w-[72px] flex items-center justify-start z-10">
              {mobileSection && (
                <button
                  type="button"
                  onClick={() => {
                    playUIClickSound();
                    setMobileSection(null);
                  }}
                  className="flex items-center gap-0.5 text-[15px] font-medium text-[#0A84FF] active:opacity-55 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 -ml-1 stroke-[2.2]" />
                  <span>Settings</span>
                </button>
              )}
            </div>

            <h2 className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold tracking-tight text-white truncate max-w-[52%] pointer-events-none">
              {currentMobileMeta ? currentMobileMeta.label : 'Settings'}
            </h2>

            <div className="min-w-[72px] flex items-center justify-end z-10">
              <button
                type="button"
                onClick={() => {
                  playUIClickSound();
                  onClose();
                }}
                className="text-[15px] font-semibold text-[#0A84FF] active:opacity-55 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>

          {/* iOS Body */}
          <div className="flex-1 overflow-y-auto p-4 pb-8 space-y-5">
            {!mobileSection ? (
              <>
                {/* iOS Search Field */}
                <div className="relative">
                  <Search className="w-4 h-4 text-[#EBEBF5]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search"
                    className="w-full h-9 pl-9 pr-8 rounded-[10px] bg-[#2c2c2e] text-[14px] text-white placeholder-[#EBEBF5]/45 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/60"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#EBEBF5]/50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {filteredSections ? (
                  filteredSections.length > 0 ? (
                    <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                      {filteredSections.map(renderMobileRow)}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-[14px] text-[#EBEBF5]/50">
                      No matching settings
                    </div>
                  )
                ) : (
                  <>
                    <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                      {topSections.map(renderMobileRow)}
                    </div>

                    <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                      {bottomSections.map(renderMobileRow)}
                    </div>
                  </>
                )}
              </>
            ) : mobileSection === 'appearance' ? (
              <div className="space-y-5">
                <div>
                  <div className="px-3 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-[#EBEBF5]/50">
                    Theme Presets
                  </div>
                  <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                    {Object.values(THEMES)
                      .filter((t) => t.id !== 'custom')
                      .filter((t) => t.id !== 'kali' && t.id !== 'undercover')
                      .map((theme) => {
                        const isActive = currentTheme.id === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              setTheme(theme.id as ThemeId);
                              playUIClickSound();
                            }}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 active:bg-white/[0.08] cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex w-10 h-5 rounded-[5px] overflow-hidden border border-white/[0.12] shrink-0">
                                <div className="flex-1" style={{ backgroundColor: theme.colors.bg }} />
                                <div className="flex-1" style={{ backgroundColor: theme.colors.primary }} />
                                <div className="flex-1" style={{ backgroundColor: theme.colors.accent }} />
                              </div>
                              <span className="text-[14px] font-medium text-white truncate">
                                {theme.name}
                              </span>
                            </div>
                            {isActive && <Check className="w-4 h-4 text-[#0A84FF] shrink-0" />}
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div>
                  <div className="px-3 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-[#EBEBF5]/50">
                    Custom Terminal Palette
                  </div>
                  <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                    {[
                      { label: 'Background', key: 'bg', value: currentTheme.colors.bg },
                      { label: 'Primary Accent', key: 'primary', value: currentTheme.colors.primary },
                      { label: 'Secondary Color', key: 'secondary', value: currentTheme.colors.secondary },
                      { label: 'Text Color', key: 'text', value: currentTheme.colors.text },
                    ].map((row) => (
                      <div key={row.key} className="px-3.5 py-2.5 flex items-center justify-between">
                        <span className="text-[14px] text-white">{row.label}</span>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[12px] font-mono tabular-nums text-[#EBEBF5]/55">
                            {row.value}
                          </span>
                          <input
                            type="color"
                            value={row.value}
                            onChange={(e) => handleColorChange(row.key, e.target.value)}
                            className="w-6 h-6 rounded-[6px] border-0 bg-transparent cursor-pointer"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : mobileSection === 'sound' ? (
              <div className="space-y-5">
                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] px-3.5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-medium text-white">Keyboard Sound Effects</div>
                    <div className="text-[12px] text-[#EBEBF5]/55">
                      Mechanical key switch acoustics
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundSettings.enabled}
                    onClick={() => updateSound({ enabled: !soundSettings.enabled })}
                    className={`w-[50px] h-[30px] rounded-full p-[2px] transition-colors flex items-center shrink-0 cursor-pointer ${
                      soundSettings.enabled ? 'bg-[#30D158]' : 'bg-white/20'
                    }`}
                  >
                    <span
                      className={`w-[26px] h-[26px] rounded-full bg-white shadow transition-transform duration-150 ${
                        soundSettings.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <div className="px-3 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-[#EBEBF5]/50">
                    Switch Profile
                  </div>
                  <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                    {SOUND_PROFILES.map((prof) => {
                      const isSelected = soundSettings.profile === prof.id && soundSettings.enabled;
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          disabled={!soundSettings.enabled}
                          onClick={() => {
                            updateSound({ profile: prof.id });
                            setTimeout(() => playMechanicalKeySound('a'), 20);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer ${
                            !soundSettings.enabled ? 'opacity-40' : 'active:bg-white/[0.08]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[14px] font-medium text-white truncate">{prof.name}</div>
                            <div className="text-[12px] text-[#EBEBF5]/55 truncate">{prof.desc}</div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-[#0A84FF] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] p-3.5 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[14px] font-medium text-white">Output Volume</span>
                    <span className="text-[13px] tabular-nums text-[#EBEBF5]/60">
                      {Math.round(soundSettings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={soundSettings.volume}
                    disabled={!soundSettings.enabled}
                    onChange={(e) => updateSound({ volume: parseFloat(e.target.value) })}
                    className="w-full accent-[#0A84FF] disabled:opacity-40"
                  />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!soundSettings.enabled}
                      onClick={() => playMechanicalKeySound('a')}
                      className="h-9 rounded-[10px] bg-white/[0.08] active:bg-white/[0.15] text-[13px] font-medium text-white disabled:opacity-40 cursor-pointer"
                    >
                      Test Keypress
                    </button>
                    <button
                      type="button"
                      disabled={!soundSettings.enabled}
                      onClick={() => playEnterSound()}
                      className="h-9 rounded-[10px] bg-white/[0.08] active:bg-white/[0.15] text-[13px] font-medium text-white disabled:opacity-40 cursor-pointer"
                    >
                      Test Return
                    </button>
                  </div>
                </div>
              </div>
            ) : mobileSection === 'power' ? (
              <div>
                <div className="px-3 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-[#EBEBF5]/50">
                  Energy Mode
                </div>
                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                  {[
                    { id: 'performance' as const, label: 'High Power', desc: 'Maximum responsiveness' },
                    { id: 'balanced' as const, label: 'Automatic', desc: 'Balanced performance' },
                    { id: 'saver' as const, label: 'Low Power', desc: 'Reduced energy usage' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        playUIClickSound();
                        setPowerMode(mode.id);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.08] cursor-pointer"
                    >
                      <div>
                        <div className="text-[14px] font-medium text-white">{mode.label}</div>
                        <div className="text-[12px] text-[#EBEBF5]/55">{mode.desc}</div>
                      </div>
                      {powerMode === mode.id && <Check className="w-4 h-4 text-[#0A84FF] shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            ) : mobileSection === 'apps' ? (
              <div>
                <div className="px-3 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-[#EBEBF5]/50">
                  Default Terminal Shell
                </div>
                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                  {[
                    { id: '/bin/zsh', label: '/bin/zsh', desc: 'Default interactive shell' },
                    { id: '/bin/bash', label: '/bin/bash', desc: 'Bourne-Again shell' },
                    { id: '/bin/fish', label: '/bin/fish', desc: 'Friendly interactive shell' },
                  ].map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => {
                        playUIClickSound();
                        setTerminalShell(sh.id);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.08] cursor-pointer"
                    >
                      <div>
                        <div className="text-[14px] font-medium text-white font-mono">{sh.label}</div>
                        <div className="text-[12px] text-[#EBEBF5]/55">{sh.desc}</div>
                      </div>
                      {terminalShell === sh.id && <Check className="w-4 h-4 text-[#0A84FF] shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            ) : mobileSection === 'sharing' ? (
              <div className="space-y-4">
                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-white">Public Link</span>
                    <span className="text-[11px] text-[#30D158] font-medium">HTTPS</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={websiteUrl}
                      className="flex-1 min-w-0 h-9 px-3 rounded-[9px] bg-[#1c1c1e] text-[12px] font-mono text-white/85 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className={`h-9 px-3.5 rounded-[9px] text-[13px] font-semibold text-white shrink-0 cursor-pointer ${
                        copiedLink ? 'bg-[#30D158]' : 'bg-[#0A84FF]'
                      }`}
                    >
                      {copiedLink ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] p-4 flex flex-col items-center gap-2.5">
                  <span className="text-[13px] font-semibold text-white">Mobile Handoff QR</span>
                  <div className="p-2 rounded-[12px] bg-white">
                    <QRCodeSVG value={websiteUrl} size={132} dotColor="#1d1d1f" bgColor="#ffffff" />
                  </div>
                  <span className="text-[12px] text-[#EBEBF5]/55">Scan with camera</span>
                </div>

                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-white">Terminal Curl</span>
                    <button
                      type="button"
                      onClick={handleCopyCurl}
                      className="text-[13px] font-medium text-[#0A84FF] cursor-pointer"
                    >
                      {copiedCurl ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="p-2.5 rounded-[9px] bg-[#1c1c1e] text-[11.5px] font-mono text-white/80 overflow-x-auto">
                    {curlCommand}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] p-5 flex flex-col items-center text-center gap-2">
                  <div className="w-12 h-12 rounded-[12px] bg-gradient-to-br from-[#3a3a40] to-[#1f1f24] border border-white/[0.14] flex items-center justify-center">
                    <Cpu className="w-6 h-6 text-white/90" />
                  </div>
                  <div className="text-[16px] font-semibold text-white">Portfolio OS</div>
                  <div className="text-[12.5px] text-[#EBEBF5]/55">Version 2.34</div>
                </div>

                <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                  {[
                    { label: 'Architecture', value: 'Portfolio Virtual Machine' },
                    { label: 'Memory', value: '16.0 GB Unified' },
                    { label: 'AI Engine', value: 'Gemini 2.5 Flash' },
                    { label: 'Interface', value: 'React 19.2.3 · Vite' },
                    { label: 'Audio', value: 'Web Audio API' },
                  ].map((row) => (
                    <div key={row.label} className="px-3.5 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[14px] text-[#EBEBF5]/60">{row.label}</span>
                      <span className="text-[14px] font-medium text-white tabular-nums">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Authentic macOS Dark & Light Vibrancy Tokens (92% opacity)
  const windowSurface = isLight
    ? 'bg-[#f5f5f7]/[0.92] border-black/[0.12] text-[#1d1d1f]'
    : 'bg-[#1c1c1e]/[0.92] border-white/[0.16] text-white';
  const sidebarSurface = isLight
    ? 'bg-[#e8e8ed]/[0.92] border-black/[0.08]'
    : 'bg-[#242427]/[0.92] border-white/[0.08]';
  const toolbarSurface = isLight
    ? 'bg-[#f5f5f7]/[0.92] border-black/[0.08]'
    : 'bg-[#2a2a2d]/[0.92] border-white/[0.08]';
  const cardSurface = isLight
    ? 'bg-white border-black/[0.08]'
    : 'bg-white/[0.045] border-white/[0.08]';
  const dividerClass = isLight ? 'border-black/[0.07]' : 'border-white/[0.07]';
  const mutedText = isLight ? 'text-[#6e6e73]' : 'text-white/50';
  const secondaryText = isLight ? 'text-[#3a3a3c]' : 'text-white/75';
  const inputSurface = isLight
    ? 'bg-black/[0.05] border-black/[0.08] text-[#1d1d1f] placeholder-[#8e8e93]'
    : 'bg-white/[0.07] border-white/[0.1] text-white placeholder-white/40';

  if (!genie.shouldRenderWindow) {
    return (
      <div className="fixed bottom-4 right-4 z-50 animate-fadeIn">
        <button
          onClick={() => {
            playUIClickSound();
            genie.triggerRestore();
          }}
          className={`rounded-[10px] px-3.5 py-2 text-[12px] font-medium flex items-center gap-2 shadow-[0_14px_36px_rgba(0,0,0,0.45)] border backdrop-blur-2xl cursor-default transition-colors ${
            isLight
              ? 'bg-[#f5f5f7]/[0.92] border-black/[0.12] text-[#1d1d1f] hover:bg-white'
              : 'bg-[#242427]/[0.92] border-white/[0.16] text-white/90 hover:bg-[#2c2c30]'
          }`}
        >
          <span
            className="w-4 h-4 rounded-[4px] flex items-center justify-center shrink-0"
            style={{ background: activeMeta.badgeBg }}
          >
            <Palette className="w-2.5 h-2.5 text-white" />
          </span>
          <span>System Settings</span>
        </button>
      </div>
    );
  }

  const renderTrafficLights = () => (
    <div className="flex items-center gap-2 group/traffic z-10">
      <button
        onClick={() => {
          playUIClickSound();
          onClose();
        }}
        className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
        title="Close"
      >
        <span className="opacity-0 group-hover/traffic:opacity-100">×</span>
      </button>
      <button
        onClick={() => {
          playUIClickSound();
          genie.triggerMinimize();
        }}
        className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
        title="Minimize"
      >
        <span className="opacity-0 group-hover/traffic:opacity-100">–</span>
      </button>
      <button
        onClick={() => {
          playUIClickSound();
          setIsMaximized((prev) => !prev);
        }}
        className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
        title={isMaximized ? 'Restore' : 'Zoom'}
      >
        <span className="opacity-0 group-hover/traffic:opacity-100">+</span>
      </button>
    </div>
  );

  const renderSidebarRow = (sec: (typeof sectionItems)[number]) => {
    const isActive = activeSection === sec.id;
    return (
      <button
        key={sec.id}
        onClick={() => handleSectionSelect(sec.id)}
        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] transition-colors text-[12.5px] font-medium cursor-default ${
          isActive
            ? 'bg-[#0a84ff] text-white'
            : isLight
            ? 'text-[#1d1d1f]/85 hover:bg-black/[0.05]'
            : 'text-white/85 hover:bg-white/[0.06]'
        }`}
      >
        <span
          className="w-[22px] h-[22px] rounded-[6px] flex items-center justify-center shrink-0 shadow-sm"
          style={{ background: sec.badgeBg }}
        >
          {sec.icon}
        </span>
        <span className="truncate">{sec.label}</span>
      </button>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-[background-color,backdrop-filter] duration-300 ${
        genie.phase === 'minimizing' ? 'bg-transparent backdrop-blur-none pointer-events-none' : 'bg-black/25 backdrop-blur-[2px]'
      }`}
      onClick={onClose}
    >
      <div
        ref={genie.windowRef}
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={genie.handleAnimationEnd}
        style={genie.phase !== 'idle' ? { willChange: 'transform, clip-path, opacity', transition: 'none' } : undefined}
        className={`${genie.phase === 'idle' ? 'backdrop-blur-3xl transition-[width,height,box-shadow] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]' : ''} border shadow-[0_28px_80px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col md:flex-row overflow-hidden select-none font-sans rounded-[12px] ${windowSurface} ${genie.genieClassName} ${
          isMaximized
            ? 'w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2.5rem)] h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2.5rem)]'
            : 'w-[min(920px,calc(100vw-1rem))] sm:w-[min(920px,calc(100vw-2rem))] h-[min(760px,84vh)]'
        }`}
      >
        {/* LEFT SIDEBAR (macOS System Settings) */}
        <aside className={`hidden md:flex w-60 border-r flex-col flex-shrink-0 ${sidebarSurface}`}>
          {/* Traffic lights at top left of sidebar */}
          <div className="h-11 px-3.5 flex items-center justify-between flex-shrink-0">
            {renderTrafficLights()}
            <span className={`text-[11px] font-medium ${mutedText}`}>Settings</span>
          </div>

          {/* Search input */}
          <div className="px-3 pb-2.5">
            <div className="relative">
              <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className={`w-full h-7 pl-8 pr-6 rounded-[7px] border text-[12px] focus:outline-none focus:ring-2 focus:ring-[#0a84ff]/60 ${inputSurface}`}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 ${mutedText} hover:opacity-80 cursor-default`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Navigation Items */}
          <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-0.5 custom-scrollbar">
            {filteredSections ? (
              filteredSections.length > 0 ? (
                filteredSections.map(renderSidebarRow)
              ) : (
                <div className={`px-3 py-6 text-center text-[12px] ${mutedText}`}>
                  No matching settings
                </div>
              )
            ) : (
              <>
                {topSections.map(renderSidebarRow)}
                <div className={`my-2 border-t mx-1.5 ${dividerClass}`} />
                {bottomSections.map(renderSidebarRow)}
              </>
            )}
          </div>

          {/* Quiet Sidebar Footer */}
          <div
            className={`h-9 px-3.5 border-t text-[11px] flex items-center justify-between flex-shrink-0 ${dividerClass} ${mutedText}`}
          >
            <span className="truncate">Portfolio OS 2.34</span>
            <span className="truncate opacity-80">{currentTheme.name}</span>
          </div>
        </aside>

        {/* RIGHT CONTENT PANE */}
        <div className="flex-1 flex flex-col overflow-hidden relative min-w-0">
          {/* Unified Toolbar */}
          <div className={`h-11 px-4 sm:px-6 border-b flex items-center justify-between flex-shrink-0 ${toolbarSurface}`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="md:hidden shrink-0">{renderTrafficLights()}</div>
              <h2 className="text-[14px] font-semibold tracking-[-0.01em] truncate">
                {activeMeta.label}
              </h2>
            </div>

            <span className={`hidden sm:inline text-[11.5px] ${mutedText}`}>
              {currentTheme.name}
            </span>
          </div>

          {/* Mobile Horizontal Section Bar */}
          <div
            className={`md:hidden flex items-center gap-1.5 px-3 py-2 border-b overflow-x-auto scrollbar-hide flex-shrink-0 ${sidebarSurface}`}
          >
            {sectionItems.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => handleSectionSelect(sec.id)}
                  className={`px-2.5 py-1 rounded-[7px] text-[12px] font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-default ${
                    isActive
                      ? 'bg-[#0a84ff] text-white'
                      : isLight
                      ? 'text-[#3a3a3c] bg-black/[0.04]'
                      : 'text-white/75 bg-white/[0.06]'
                  }`}
                >
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-[13px] custom-scrollbar select-text">
            {/* 1. APPEARANCE */}
            {activeSection === 'appearance' && (
              <div className="space-y-5 max-w-2xl animate-fadeIn">
                <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>
                  Choose a theme preset or customize terminal accent colors across your workspace.
                </p>

                {/* Theme Presets Card */}
                <div className={`rounded-[10px] border overflow-hidden ${cardSurface}`}>
                  <div className={`px-4 py-2.5 border-b flex items-center justify-between ${dividerClass}`}>
                    <span className="text-[12.5px] font-semibold">Theme Presets</span>
                    <span className={`text-[11.5px] ${mutedText}`}>{currentTheme.name}</span>
                  </div>

                  <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.values(THEMES)
                      .filter((t) => t.id !== 'custom')
                      .filter((t) => !isMobile || (t.id !== 'kali' && t.id !== 'undercover'))
                      .map((theme) => {
                        const isActive = currentTheme.id === theme.id;
                        return (
                          <button
                            key={theme.id}
                            onClick={() => {
                              setTheme(theme.id as ThemeId);
                              playUIClickSound();
                            }}
                            className={`p-3 rounded-[9px] border text-left transition-all cursor-default ${
                              isActive
                                ? 'border-[#0a84ff] ring-2 ring-[#0a84ff]/30 bg-[#0a84ff]/10'
                                : isLight
                                ? 'border-black/[0.08] hover:border-black/20 bg-black/[0.02]'
                                : 'border-white/[0.08] hover:border-white/20 bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-[12.5px]">{theme.name}</span>
                              {isActive && <Check className="w-3.5 h-3.5 text-[#0a84ff]" />}
                            </div>

                            <div className="flex gap-1 h-3 rounded-[4px] overflow-hidden">
                              <div className="flex-1" style={{ backgroundColor: theme.colors.bg }} title="Background" />
                              <div className="flex-1" style={{ backgroundColor: theme.colors.primary }} title="Primary" />
                              <div className="flex-1" style={{ backgroundColor: theme.colors.secondary }} title="Secondary" />
                              <div className="flex-1" style={{ backgroundColor: theme.colors.accent }} title="Accent" />
                              <div className="flex-1" style={{ backgroundColor: theme.colors.text }} title="Text" />
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Custom Color Rows */}
                <div className={`rounded-[10px] border overflow-hidden ${cardSurface}`}>
                  <div className={`px-4 py-2.5 border-b flex items-center justify-between ${dividerClass}`}>
                    <span className="text-[12.5px] font-semibold">Custom Terminal Palette</span>
                    {currentTheme.id === 'custom' && (
                      <span className="text-[11.5px] text-[#0a84ff] font-medium">Custom</span>
                    )}
                  </div>

                  <div className={`divide-y ${dividerClass}`}>
                    {[
                      { label: 'Background', key: 'bg', value: currentTheme.colors.bg },
                      { label: 'Primary Accent', key: 'primary', value: currentTheme.colors.primary },
                      { label: 'Secondary Color', key: 'secondary', value: currentTheme.colors.secondary },
                      { label: 'Text Color', key: 'text', value: currentTheme.colors.text },
                    ].map((row) => (
                      <div key={row.key} className="px-4 py-2.5 flex items-center justify-between">
                        <span className="text-[12.5px]">{row.label}</span>
                        <div className="flex items-center gap-2.5">
                          <span className={`text-[11.5px] font-mono tabular-nums ${mutedText}`}>
                            {row.value}
                          </span>
                          <input
                            type="color"
                            value={row.value}
                            onChange={(e) => handleColorChange(row.key, e.target.value)}
                            className="w-6 h-6 rounded-[5px] border-0 bg-transparent cursor-pointer"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 2. SOUND */}
            {activeSection === 'sound' && (
              <div className="space-y-5 max-w-2xl animate-fadeIn">
                <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>
                  Configure master sound output and mechanical keyboard synthesizer acoustics.
                </p>

                {/* Master Toggle Card with Authentic macOS Switch */}
                <div className={`rounded-[10px] border px-4 py-3 flex items-center justify-between gap-4 ${cardSurface}`}>
                  <div>
                    <div className="font-medium text-[13px]">Sound Effects & Typing Audio</div>
                    <div className={`text-[11.5px] ${mutedText}`}>
                      Synthesize mechanical key switches while typing in terminal
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundSettings.enabled}
                    onClick={() => updateSound({ enabled: !soundSettings.enabled })}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-default flex items-center shrink-0 ${
                      soundSettings.enabled ? 'bg-[#30d158]' : isLight ? 'bg-black/20' : 'bg-white/20'
                    }`}
                    title={soundSettings.enabled ? 'Mute Sound Effects' : 'Enable Sound Effects'}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform duration-150 ${
                        soundSettings.enabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Switch Sound Profile Grouped List */}
                <div className={`rounded-[10px] border overflow-hidden ${cardSurface}`}>
                  <div className={`px-4 py-2.5 border-b ${dividerClass}`}>
                    <span className="text-[12.5px] font-semibold">Switch Sound Profile</span>
                  </div>

                  <div className={`divide-y ${dividerClass}`}>
                    {SOUND_PROFILES.map((prof) => {
                      const isSelected = soundSettings.profile === prof.id && soundSettings.enabled;
                      return (
                        <button
                          key={prof.id}
                          disabled={!soundSettings.enabled}
                          onClick={() => {
                            updateSound({ profile: prof.id });
                            setTimeout(() => playMechanicalKeySound('a'), 20);
                          }}
                          className={`w-full px-4 py-2.5 text-left transition-colors flex items-center justify-between cursor-default ${
                            !soundSettings.enabled
                              ? 'opacity-40'
                              : isLight
                              ? 'hover:bg-black/[0.03]'
                              : 'hover:bg-white/[0.04]'
                          }`}
                        >
                          <div>
                            <div className="font-medium text-[12.5px]">{prof.name}</div>
                            <div className={`text-[11.5px] ${mutedText}`}>{prof.desc}</div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-[#0a84ff] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Volume & Sound Test Card */}
                <div className={`rounded-[10px] border p-4 space-y-3.5 ${cardSurface}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-[12.5px]">Output Volume</span>
                    <span className={`text-[12px] tabular-nums font-medium ${mutedText}`}>
                      {Math.round(soundSettings.volume * 100)}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={soundSettings.volume}
                    disabled={!soundSettings.enabled}
                    onChange={(e) => updateSound({ volume: parseFloat(e.target.value) })}
                    className="w-full cursor-pointer disabled:opacity-40 accent-[#0a84ff]"
                  />

                  <div className="flex gap-2.5 pt-1">
                    <button
                      disabled={!soundSettings.enabled}
                      onClick={() => playMechanicalKeySound('a')}
                      className={`flex-1 py-1.5 px-3 rounded-[7px] border text-[12px] font-medium transition-colors disabled:opacity-40 cursor-default ${
                        isLight
                          ? 'bg-black/[0.04] hover:bg-black/[0.08] border-black/[0.1] text-[#1d1d1f]'
                          : 'bg-white/[0.07] hover:bg-white/[0.12] border-white/[0.1] text-white/90'
                      }`}
                    >
                      Test Keypress
                    </button>
                    <button
                      disabled={!soundSettings.enabled}
                      onClick={() => playEnterSound()}
                      className={`flex-1 py-1.5 px-3 rounded-[7px] border text-[12px] font-medium transition-colors disabled:opacity-40 cursor-default ${
                        isLight
                          ? 'bg-black/[0.04] hover:bg-black/[0.08] border-black/[0.1] text-[#1d1d1f]'
                          : 'bg-white/[0.07] hover:bg-white/[0.12] border-white/[0.1] text-white/90'
                      }`}
                    >
                      Test Return Key
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 3. POWER */}
            {activeSection === 'power' && (
              <div className="space-y-5 max-w-2xl animate-fadeIn">
                <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>
                  Choose how your system balances responsiveness and energy usage.
                </p>

                <div className={`rounded-[10px] border overflow-hidden ${cardSurface}`}>
                  <div className={`px-4 py-2.5 border-b ${dividerClass}`}>
                    <span className="text-[12.5px] font-semibold">Energy Mode</span>
                  </div>

                  <div className="p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'performance' as const, label: 'High Power', desc: 'Maximum responsiveness' },
                      { id: 'balanced' as const, label: 'Automatic', desc: 'Balanced performance' },
                      { id: 'saver' as const, label: 'Low Power', desc: 'Reduced energy usage' },
                    ].map((mode) => {
                      const isActive = powerMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          onClick={() => {
                            playUIClickSound();
                            setPowerMode(mode.id);
                          }}
                          className={`p-3 rounded-[9px] border text-left transition-all cursor-default ${
                            isActive
                              ? 'border-[#0a84ff] ring-2 ring-[#0a84ff]/30 bg-[#0a84ff]/10'
                              : isLight
                              ? 'border-black/[0.08] hover:border-black/20'
                              : 'border-white/[0.08] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[12.5px] font-medium">{mode.label}</span>
                            {isActive && <Check className="w-3.5 h-3.5 text-[#0a84ff]" />}
                          </div>
                          <span className={`text-[11px] block ${mutedText}`}>{mode.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 4. APPS & SHELL */}
            {activeSection === 'apps' && (
              <div className="space-y-5 max-w-2xl animate-fadeIn">
                <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>
                  Configure default login shell and terminal session behavior.
                </p>

                <div className={`rounded-[10px] border overflow-hidden ${cardSurface}`}>
                  <div className={`px-4 py-2.5 border-b ${dividerClass}`}>
                    <span className="text-[12.5px] font-semibold">Default Terminal Shell</span>
                  </div>

                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-[12.5px] font-medium">Shell opens with</div>
                      <div className={`text-[11.5px] ${mutedText}`}>Executable invoked on new sessions</div>
                    </div>
                    <select
                      value={terminalShell}
                      onChange={(e) => setTerminalShell(e.target.value)}
                      className={`rounded-[7px] px-3 py-1.5 text-[12px] font-medium focus:outline-none cursor-default border ${inputSurface}`}
                    >
                      <option value="/bin/zsh" className="bg-[#1c1c1e] text-white">/bin/zsh (Default)</option>
                      <option value="/bin/bash" className="bg-[#1c1c1e] text-white">/bin/bash (Bourne-Again)</option>
                      <option value="/bin/fish" className="bg-[#1c1c1e] text-white">/bin/fish (Interactive)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 5. SHARING */}
            {activeSection === 'sharing' && (
              <div className="space-y-5 max-w-2xl animate-fadeIn">
                <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>
                  Share this interactive workspace via public URL, mobile QR code, or terminal CLI.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Link Sharing Column */}
                  <div className={`md:col-span-7 rounded-[10px] border p-4 space-y-4 flex flex-col justify-between ${cardSurface}`}>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-[#0a84ff]" />
                          <h3 className="font-semibold text-[13px]">Public Link</h3>
                        </div>
                        <span className={`text-[11px] flex items-center gap-1 ${mutedText}`}>
                          <Lock className="w-3 h-3 text-[#30d158]" />
                          HTTPS
                        </span>
                      </div>

                      <div className="relative flex items-center">
                        <input
                          type="text"
                          readOnly
                          value={websiteUrl}
                          className={`w-full rounded-[8px] pl-3 pr-24 py-2 text-[11.5px] font-mono select-all focus:outline-none border ${inputSurface}`}
                        />
                        <button
                          onClick={handleCopyLink}
                          className={`absolute right-1 px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium transition-colors flex items-center gap-1 cursor-default ${
                            copiedLink
                              ? 'bg-[#30d158] text-white'
                              : 'bg-[#0a84ff] hover:bg-[#0071e3] text-white'
                          }`}
                        >
                          {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    <div className={`pt-3 border-t space-y-2 ${dividerClass}`}>
                      <span className={`text-[11.5px] block ${mutedText}`}>Quick Share</span>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent('Check out this interactive Portfolio OS!')}&url=${encodeURIComponent(websiteUrl)}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] border text-[12px] transition-colors ${
                            isLight
                              ? 'bg-black/[0.03] hover:bg-black/[0.06] border-black/[0.08]'
                              : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08]'
                          }`}
                        >
                          <TwitterIcon className="w-3.5 h-3.5 opacity-80" />
                          <span>X</span>
                          <ExternalLink className="w-3 h-3 ml-auto opacity-45" />
                        </a>

                        <a
                          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(websiteUrl)}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] border text-[12px] transition-colors ${
                            isLight
                              ? 'bg-black/[0.03] hover:bg-black/[0.06] border-black/[0.08]'
                              : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08]'
                          }`}
                        >
                          <LinkedinIcon className="w-3.5 h-3.5 text-[#0a84ff]" />
                          <span>LinkedIn</span>
                          <ExternalLink className="w-3 h-3 ml-auto opacity-45" />
                        </a>

                        <a
                          href={`mailto:?subject=${encodeURIComponent('Check out this Portfolio OS')}&body=${encodeURIComponent(`Hey, check out this interactive Portfolio OS website: ${websiteUrl}`)}`}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] border text-[12px] transition-colors ${
                            isLight
                              ? 'bg-black/[0.03] hover:bg-black/[0.06] border-black/[0.08]'
                              : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08]'
                          }`}
                        >
                          <Mail className="w-3.5 h-3.5 text-[#5ac8fa]" />
                          <span>Mail</span>
                          <Send className="w-3 h-3 ml-auto opacity-45" />
                        </a>

                        <a
                          href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Check out this interactive Portfolio OS: ${websiteUrl}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] border text-[12px] transition-colors ${
                            isLight
                              ? 'bg-black/[0.03] hover:bg-black/[0.06] border-black/[0.08]'
                              : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08]'
                          }`}
                        >
                          <Send className="w-3.5 h-3.5 text-[#30d158]" />
                          <span>WhatsApp</span>
                          <ExternalLink className="w-3 h-3 ml-auto opacity-45" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* QR Code Column */}
                  <div className={`md:col-span-5 rounded-[10px] border p-4 flex flex-col items-center justify-between text-center space-y-2.5 ${cardSurface}`}>
                    <div className="flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-[#0a84ff]" />
                      <h3 className="font-semibold text-[12.5px]">Mobile Handoff</h3>
                    </div>

                    <div className="p-1.5 rounded-[10px] bg-white shadow-sm">
                      <QRCodeSVG value={websiteUrl} size={136} dotColor="#1d1d1f" bgColor="#ffffff" />
                    </div>

                    <span className={`text-[11px] flex items-center gap-1 ${mutedText}`}>
                      <Smartphone className="w-3 h-3" />
                      Scan with mobile camera
                    </span>
                  </div>
                </div>

                {/* CLI Curl Row */}
                <div className={`rounded-[10px] border p-4 space-y-2.5 ${cardSurface}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-[#0a84ff]" />
                      <h3 className="font-semibold text-[12.5px]">Terminal Curl Command</h3>
                    </div>
                    <span className={`text-[11px] ${mutedText}`}>macOS · Linux · WSL</span>
                  </div>

                  <div className="relative flex items-center">
                    <input
                      type="text"
                      readOnly
                      value={curlCommand}
                      className={`w-full rounded-[8px] pl-3 pr-20 py-2 text-[11.5px] font-mono select-all focus:outline-none border ${inputSurface}`}
                    />
                    <button
                      onClick={handleCopyCurl}
                      className={`absolute right-1 px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium transition-colors flex items-center gap-1 cursor-default ${
                        copiedCurl
                          ? 'bg-[#30d158] text-white'
                          : isLight
                          ? 'bg-black/10 hover:bg-black/15 text-[#1d1d1f]'
                          : 'bg-white/[0.12] hover:bg-white/[0.2] text-white'
                      }`}
                    >
                      {copiedCurl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCurl ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 6. ABOUT (About This Mac Style) */}
            {activeSection === 'about' && (
              <div className="space-y-5 max-w-2xl animate-fadeIn">
                <div className={`rounded-[10px] border p-5 flex flex-col items-center text-center gap-2 ${cardSurface}`}>
                  <div className="w-14 h-14 rounded-[14px] bg-gradient-to-br from-[#3a3a40] to-[#1f1f24] border border-white/[0.14] shadow-lg flex items-center justify-center">
                    <Cpu className="w-7 h-7 text-white/90" />
                  </div>
                  <div className="mt-1">
                    <h3 className="font-semibold text-[16px] tracking-[-0.015em]">Portfolio OS</h3>
                    <p className={`text-[12px] ${mutedText}`}>Version 2.34 · Kernel 6.8.0-portfolio</p>
                  </div>
                </div>

                <div className={`rounded-[10px] border overflow-hidden ${cardSurface}`}>
                  <div className={`divide-y text-[12.5px] ${dividerClass}`}>
                    {[
                      { label: 'Architecture', value: 'Portfolio Virtual Machine' },
                      { label: 'Memory', value: '16.0 GB Unified' },
                      { label: 'AI Engine', value: 'Gemini 2.5 Flash' },
                      { label: 'Interface', value: 'React 19.2.3 · Vite' },
                      { label: 'Audio', value: 'Web Audio API Synthesizer' },
                    ].map((row) => (
                      <div key={row.label} className="px-4 py-2.5 flex items-center justify-between gap-4">
                        <span className={mutedText}>{row.label}</span>
                        <span className={`font-medium tabular-nums ${secondaryText}`}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Bar */}
          <div className={`h-11 px-4 sm:px-6 border-t flex items-center justify-between text-[12px] flex-shrink-0 ${toolbarSurface}`}>
            <span className={`text-[11.5px] ${mutedText}`}>Press Esc to close</span>
            <button
              onClick={() => {
                playUIClickSound();
                onClose();
              }}
              className="px-4 py-1 rounded-[7px] bg-[#0a84ff] hover:bg-[#0071e3] text-white font-medium text-[12px] transition-colors cursor-default"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
