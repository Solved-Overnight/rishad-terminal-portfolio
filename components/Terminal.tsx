
import React, { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { Sparkles, ChevronLeft, ChevronRight, ArrowDown } from 'lucide-react';
import { TerminalLine, FileSystemNode, HistoryItem } from '../types';
import { PROJECTS, EXPERIENCE, SKILLS, SOCIALS, ABOUT_TEXT, FILE_SYSTEM, KALI_ASCII_ART, CERTIFICATIONS, LEADERSHIP } from '../constants';
import { generateAIResponse } from '../services/geminiService';
import { Typewriter } from './Typewriter';
import { useTheme } from '../contexts/ThemeContext';
import { THEMES, ThemeId } from '../utils/themes';
import { 
  playMechanicalKeySound, 
  playEnterSound, 
  playErrorSound, 
  getSoundSettings, 
  saveSoundSettings 
} from '../utils/soundEffects';
import { colorizeTerminalText, ColorizedOutput } from '../utils/formatTerminalOutput';
import Markdown from 'react-markdown';
import { fetchAllBlogs, findBlog, getLocalBlogs } from '../utils/blogUtils';
import { AptUpdateAnimation, AptUpgradeAnimation } from './AptUpdateView';
import { CMatrixView } from './CMatrixView';
import { NvidiaSmiView } from './NvidiaSmiView';
import { HtopView } from './HtopView';
import { NmapView } from './NmapView';

const COMMANDS = [
  'help', 'about', 'blogs', 'projects', 'skills', 'experience', 'contact', 
  'education', 'certifications', 'leadership', 'sudo', 'apt', 'apt-get', 
  'update', 'upgrade', 'ls', 'cd', 'cat', 'pwd', 'clear', 'theme', 'sound', 
  'neofetch', 'whoami', 'reboot', 'poweroff', 'logout', 'git', 'preview', 
  'urlpreview', 'share', 'cmatrix', 'nvidia-smi', 'smi', 'htop', 'top', 
  'nmap', 'linux-undercover', 'kali-undercover', 'undercover', 'rebuild', 'swarm'
];

export const DESKTOP_ONLY_COMMANDS = [
  'cmatrix', 'nvidia-smi', 'smi', 'htop', 'top', 'nmap', 'linux-undercover', 'kali-undercover', 'undercover'
];

const SHORTCUT_COMMANDS = [
  'help', 'cmatrix', 'nvidia-smi', 'htop', 'nmap', 'linux-undercover',
  'sudo apt update', 'sudo apt upgrade', 'projects', 'blogs', 
  'skills', 'experience', 'contact', 'about', 'preview', 'theme', 
  'sound', 'neofetch', 'whoami', 'clear', 'reboot'
];

const HINT_COMMANDS = [
  'rebuild',
  'cmatrix',
  'nvidia-smi',
  'htop',
  'nmap',
  'linux-undercover',
  'cd blogs',
  'sudo apt update',
  'sudo apt upgrade',
  'projects',
  'skills',
  'preview',
  'cat about.txt',
  'about',
  'help',
  'certifications',
  'neofetch'
];

interface TerminalProps {
  commandHistory: HistoryItem[];
  setCommandHistory: React.Dispatch<React.SetStateAction<HistoryItem[]>>;
  externalCommand?: string | null;
  onCommandComplete?: () => void;
  onRestart: () => void;
  onPowerOff: () => void;
  onLogOut: () => void;
  onOpenBlogsModal?: (blogId?: string) => void;
  onOpenProjectsModal?: () => void;
  onOpenUrlPreview?: () => void;
  onTriggerSwarm?: () => void;
  isUndercover?: boolean;
  isMinimized?: boolean;
  onToggleUndercover?: () => void;
  isMobile?: boolean;
}

// Simulated Progress Bar Component for Git Clone
// Note: Google Drive links block CORS, so we cannot track actual download progress bytes in JS.
// We simulate the visual progress to 100% before triggering the actual browser download.
const GitProgressBar: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
    const [percent, setPercent] = useState(0);
    const totalSize = 4.2; // Mock size in MiB

    useEffect(() => {
        let current = 0;
        // Simulation speed: finishes in approx 1.5 - 2 seconds
        const interval = setInterval(() => {
            // Random increment between 1% and 5%
            const increment = Math.random() * 4 + 1;
            current += increment;
            
            if (current >= 100) {
                current = 100;
                clearInterval(interval);
                setPercent(100);
                // Wait a moment at 100% before triggering completion
                setTimeout(onComplete, 400); 
            } else {
                setPercent(current);
            }
        }, 80);

        return () => clearInterval(interval);
    }, [onComplete]);

    const width = 25;
    const filled = Math.floor((percent / 100) * width);
    const empty = Math.max(0, width - filled);
    
    // Desktop: [████░░░]
    const filledStr = '█'.repeat(filled);
    const emptyStr = '░'.repeat(empty);
    
    // Mobile Bar (Smaller)
    const filledMobile = '█'.repeat(Math.floor(filled/2));
    const emptyMobile = '░'.repeat(Math.floor(empty/2));

    const loadedSize = (percent / 100) * totalSize;

    return (
        <div className="font-mono mt-1 w-full max-w-2xl">
            <div className="flex items-center gap-2 text-sm md:text-base flex-wrap">
                 <span className="text-terminal-text-dim whitespace-nowrap">Receiving objects:</span>
                 <span className="text-terminal-text-dim min-w-[3ch] text-right">{Math.floor(percent)}%</span>
                 
                 {/* Desktop Bar */}
                 <span className="text-terminal-primary hidden sm:inline font-bold">
                    [{filledStr}{emptyStr}]
                 </span>
                 
                 {/* Mobile Bar */}
                 <span className="text-terminal-primary sm:hidden font-bold">
                    [{filledMobile}{emptyMobile}]
                 </span>

                 <span className="text-terminal-text-dim whitespace-nowrap ml-2 text-xs">
                    {loadedSize.toFixed(2)} MiB / {totalSize} MiB
                 </span>
            </div>
        </div>
    );
};

const Terminal: React.FC<TerminalProps> = ({ 
    commandHistory, 
    setCommandHistory, 
    externalCommand, 
    onCommandComplete,
    onRestart,
    onPowerOff,
    onLogOut,
    onOpenBlogsModal,
    onOpenProjectsModal,
    onOpenUrlPreview,
    onTriggerSwarm,
    isUndercover = false,
    isMinimized = false,
    onToggleUndercover,
    isMobile = false
}) => {
  const isMobileEffective = isMobile || (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const availableCommands = isMobileEffective 
    ? COMMANDS.filter(cmd => !DESKTOP_ONLY_COMMANDS.includes(cmd))
    : COMMANDS;
  const availableShortcuts = isMobileEffective 
    ? SHORTCUT_COMMANDS.filter(cmd => !DESKTOP_ONLY_COMMANDS.includes(cmd))
    : SHORTCUT_COMMANDS;
  const availableHints = isMobileEffective 
    ? HINT_COMMANDS.filter(cmd => !DESKTOP_ONLY_COMMANDS.includes(cmd))
    : HINT_COMMANDS;

  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [currentPath, setCurrentPath] = useState<string[]>([]); // Empty array = root (~)
  const [cursorPos, setCursorPos] = useState(0);

  // Scroll Button State
  const [showScrollButton, setShowScrollButton] = useState(false);
  
  // Typing hint placeholder animation state
  const [hintIndex, setHintIndex] = useState(0);
  const [hintText, setHintText] = useState('');
  const [isErasingHint, setIsErasingHint] = useState(false);
  const [isHintPaused, setIsHintPaused] = useState(false);
  const [hasTypedCommand, setHasTypedCommand] = useState(false);
  
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shortcutsRef = useRef<HTMLDivElement>(null);
  
  // Ref to track the current command execution to handle cancellations
  const commandIdRef = useRef(0);

  const { currentTheme, setTheme } = useTheme();

  // Helper to render Neofetch Output
  const renderNeofetch = () => (
    <div className="flex flex-row items-start gap-6 sm:gap-8 md:gap-10 mt-3 mb-6 overflow-x-auto scrollbar-hide">
        {/* ASCII Art - Wolf / Kali Dragon Silhouette with Right & Bottom Fading Gradient */}
        <div className={`relative shrink-0 mr-1 sm:mr-3 ${isMobileEffective ? 'bg-transparent' : ''}`}>
          <div 
            data-rebuild="terminal-logo"
            className={`font-mono text-[4.5px] sm:text-[5.5px] md:text-[6px] lg:text-[7px] leading-[1.05] tracking-tighter select-none whitespace-pre font-bold text-terminal-primary ${
              isMobileEffective
                ? 'bg-transparent'
                : 'bg-clip-text bg-gradient-to-br from-terminal-primary via-terminal-accent/90 to-terminal-accent/30'
            }`}
            style={{ 
              fontSize: 'clamp(4.2px, 0.65vw, 6.8px)', 
              lineHeight: 1.05, 
              ...(isMobileEffective
                ? { backgroundColor: 'transparent' }
                : {
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'currentColor',
                  }),
              WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,1) 60%, rgba(0,0,0,0.4) 85%, transparent 100%), linear-gradient(to bottom, rgba(0,0,0,1) 65%, rgba(0,0,0,0.3) 88%, transparent 100%)',
              maskImage: 'linear-gradient(to right, rgba(0,0,0,1) 60%, rgba(0,0,0,0.4) 85%, transparent 100%), linear-gradient(to bottom, rgba(0,0,0,1) 65%, rgba(0,0,0,0.3) 88%, transparent 100%)',
              WebkitMaskComposite: 'destination-in',
              maskComposite: 'intersect',
            }}
          >
             {KALI_ASCII_ART}
          </div>
          {/* Edge gradient fade accents (desktop only; mobile uses pure alpha mask to stay transparent) */}
          {!isMobileEffective && (
            <>
              <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-r from-transparent to-terminal-black pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-b from-transparent to-terminal-black pointer-events-none" />
            </>
          )}
        </div>
        
        {/* Personal Info with extra breathing room */}
        <div className="font-mono text-xs sm:text-sm flex-1 min-w-[220px] space-y-0.5 pt-0.5 pl-1 sm:pl-2">
            <div className="mb-2">
                <span className="text-[#FF8C00] font-bold">rishad@portfolio</span>
                <div className="text-white">----------------</div>
            </div>
            
            <div><span className="text-[#FF8C00] font-bold">Name</span>: <span className="text-white">Rishad Habib</span></div>
            <div><span className="text-[#FF8C00] font-bold">Role</span>: <span className="text-white">AI & ML Engineer</span></div>
            <div><span className="text-[#FF8C00] font-bold">Age</span>: <span className="text-white">26</span></div>
            <div><span className="text-[#FF8C00] font-bold">Experience</span>: <span className="text-white">4+ Years</span></div>
            <div><span className="text-[#FF8C00] font-bold">Skills</span>: <span className="text-white">Python, TensorFlow, LangGraph, FastAPI, RAG, React</span></div>
            <div><span className="text-[#FF8C00] font-bold">Certs</span>: <span className="text-white">ML Specialization (Andrew Ng), Applied ML & Data Science, Google IT Support</span></div>
            <div><span className="text-[#FF8C00] font-bold">Projects</span>: <span className="text-white">{PROJECTS.length} Active Packages</span></div>
            <div><span className="text-[#FF8C00] font-bold">Shell</span>: <span className="text-white">zsh 5.9</span></div>
            <div><span className="text-[#FF8C00] font-bold">Resolution</span>: <span className="text-white">{typeof window !== 'undefined' ? window.innerWidth : 1920}x{typeof window !== 'undefined' ? window.innerHeight : 1080}</span></div>
            <div><span className="text-[#FF8C00] font-bold">Theme</span>: <span className="text-white">{currentTheme.name}</span></div>
            <div><span className="text-[#FF8C00] font-bold">Terminal</span>: <span className="text-white">Web-tty1</span></div>
            <div><span className="text-[#FF8C00] font-bold">CPU</span>: <span className="text-white">Rishad Habib (1) @ 100% Focus</span></div>
            <div><span className="text-[#FF8C00] font-bold">Memory</span>: <span className="text-white">Infinite Learning Cap</span></div>
            
            {/* Color Palette Strip - Matching the reference image style */}
            <div className="flex gap-0 mt-4 h-4 w-52">
                <div className="flex-1 bg-black"></div>
                <div className="flex-1 bg-[#FF0000]"></div>
                <div className="flex-1 bg-[#00FF00]"></div>
                <div className="flex-1 bg-[#FFFF00]"></div>
                <div className="flex-1 bg-[#0000FF]"></div>
                <div className="flex-1 bg-[#FF00FF]"></div>
                <div className="flex-1 bg-[#00FFFF]"></div>
                <div className="flex-1 bg-[#FFFFFF]"></div>
            </div>
        </div>
    </div>
  );

  // Handle External Commands (from ID Card buttons)
  useEffect(() => {
    if (externalCommand) {
        handleCommand(externalCommand);
        if (onCommandComplete) {
            onCommandComplete();
        }
    }
  }, [externalCommand]);

  // Initial Welcome Message
  useEffect(() => {
    // Dynamically sync virtual file system's /blogs directory with all detected markdown files
    const localBlogs = getLocalBlogs();
    if (localBlogs.length > 0 && FILE_SYSTEM['blogs'] && FILE_SYSTEM['blogs'].type === 'directory') {
      const blogsObj: { [key: string]: FileSystemNode } = {};
      localBlogs.forEach(b => {
        blogsObj[b.filename] = {
          type: 'file',
          content: b.content
        };
      });
      FILE_SYSTEM['blogs'].children = blogsObj;
    }

    setIsTyping(true);
    setLines([
      {
        type: 'system',
        content: (
          <div className="mb-8 font-mono text-base">
            <div className="flex flex-col mb-4">
                 <div className="flex items-center gap-0">
                    <span className="text-terminal-cyan">┌──(</span>
                    <span className="text-terminal-blue font-bold">rishad㉿portfolio</span>
                    <span className="text-terminal-cyan">)-[</span>
                    <span className="text-terminal-text font-bold">~</span>
                    <span className="text-terminal-cyan">]</span>
                 </div>
                 <div className="flex items-center">
                    <span className="text-terminal-cyan mr-2">└─$</span>
                    <span className="text-terminal-green">neofetch</span>
                 </div>
            </div>
            
            {renderNeofetch()}

            <div className="text-terminal-text mb-4">
              Hi, I'm Rishad Habib, an AI & ML Engineer.
            </div>
            <div className="text-terminal-text mb-4">
               Welcome to my interactive 'AI powered' portfolio terminal!<br/>
               Type 'help' to see available commands or explore the file system using 'ls' and 'cd'.
            </div>
          </div>
        )
      }
    ]);
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const handleScroll = () => {
    if (scrollRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
        const isNotBottom = scrollHeight - scrollTop - clientHeight > 100;
        setShowScrollButton(isNotBottom);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [lines, isProcessing, isTyping, inputValue]);

  useEffect(() => {
    if (!inputValue.trim()) {
      setSuggestion('');
      return;
    }
    const val = inputValue.toLowerCase();
    const suggestionsList = isMobileEffective
      ? [
          ...availableShortcuts,
          ...availableCommands,
          'sudo apt update && sudo apt upgrade',
          'apt update',
          'apt upgrade',
          'sound on',
          'sound off',
        ]
      : [
          ...SHORTCUT_COMMANDS,
          ...COMMANDS,
          'sudo apt update && sudo apt upgrade',
          'apt update',
          'apt upgrade',
          'theme linux',
          'theme kali',
          'sound on',
          'sound off',
        ];
    const match = suggestionsList.find(c => c.startsWith(val));
    if (match && match !== val) {
      setSuggestion(match);
    } else {
      setSuggestion('');
    }
  }, [inputValue, isMobileEffective, availableShortcuts, availableCommands]);

  // Typing hint placeholder animation (cycles through sample commands like 'cd blogs', 'sudo apt update', etc.)
  useEffect(() => {
    // Stop typing hint animation permanently when user types/runs a command
    if (hasTypedCommand) {
      if (hintText) setHintText('');
      return;
    }

    // Only animate hints when user is not typing real input and terminal is idle
    if (inputValue !== '' || isProcessing || isTyping || availableHints.length === 0) {
      return;
    }

    const targetCmd = availableHints[hintIndex % availableHints.length];
    let timer: NodeJS.Timeout;

    if (isHintPaused) {
      if (!isErasingHint) {
        // Paused after typing out full command: wait 2.2s before erasing
        timer = setTimeout(() => {
          setIsHintPaused(false);
          setIsErasingHint(true);
        }, 2200);
      } else {
        // Paused after erasing down to empty: wait 500ms before typing next command
        timer = setTimeout(() => {
          setIsHintPaused(false);
          setIsErasingHint(false);
          setHintIndex(prev => (prev + 1) % availableHints.length);
        }, 500);
      }
    } else if (!isErasingHint) {
      // Typing forward
      if (hintText.length < targetCmd.length) {
        timer = setTimeout(() => {
          setHintText(targetCmd.slice(0, hintText.length + 1));
        }, 80);
      } else {
        setIsHintPaused(true);
      }
    } else {
      // Erasing backward
      if (hintText.length > 0) {
        timer = setTimeout(() => {
          setHintText(targetCmd.slice(0, hintText.length - 1));
        }, 45);
      } else {
        setIsHintPaused(true);
      }
    }

    return () => clearTimeout(timer);
  }, [inputValue, isProcessing, isTyping, hintText, isErasingHint, isHintPaused, hintIndex, hasTypedCommand]);

  useEffect(() => {
    if (!isProcessing && !isTyping && !isUndercover && !isMinimized) {
        inputRef.current?.focus({ preventScroll: true });
    }
  }, [isProcessing, isTyping, isUndercover, isMinimized]);

  // Global keyboard shortcuts, auto-refocusing, and typing listener
  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      // 1. Global Ctrl+C handler for cancellation during processing/typing
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        if (isProcessing || isTyping) {
          e.preventDefault();
          e.stopPropagation();
          
          commandIdRef.current++; 
          setIsProcessing(false);
          setIsTyping(false);
          
          setLines(prev => {
            const newLines = [...prev];
            if (isTyping && newLines.length > 0) {
              const lastIndex = newLines.length - 1;
              newLines[lastIndex] = { ...newLines[lastIndex], isStopped: true };
            }
            newLines.push({
              type: 'output',
              content: <div className="text-terminal-text-dim mt-1">^C</div>
            });
            return newLines;
          });
          return;
        }
      }

      // 2. Check if activeElement is another input/textarea outside the terminal (e.g., in modals or search flyout)
      const active = document.activeElement as HTMLElement | null;
      const isOtherInput = active && 
        (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable) && 
        active !== inputRef.current;

      if (isOtherInput) return;

      // Ignore standalone modifier keys
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape', 'Unidentified'].includes(e.key)) {
        return;
      }

      // In undercover (Windows) mode or when minimized, NEVER hijack typing globally!
      if (isUndercover || isMinimized) return;

      // Auto-refocus input if user starts typing while focused elsewhere (e.g. after interacting with 3D ID card in Linux mode)
      if (document.activeElement !== inputRef.current && !isProcessing && !isTyping) {
        inputRef.current?.focus({ preventScroll: true });
        playMechanicalKeySound(e.key);
      }
    };

    const handleRefocus = () => {
      if (!isProcessing && !isTyping && !isMinimized && !isUndercover) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };

    const handlePointerUp = () => {
      // In Undercover (Windows desktop) mode or if terminal is minimized, NEVER auto-refocus terminal on global clicks!
      if (isUndercover || isMinimized) return;

      const active = document.activeElement as HTMLElement | null;
      const isOtherInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable) && active !== inputRef.current;
      if (!isOtherInput && !isProcessing && !isTyping) {
        setTimeout(() => {
          inputRef.current?.focus({ preventScroll: true });
        }, 40);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    window.addEventListener('refocus-terminal', handleRefocus);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown, true);
      window.removeEventListener('refocus-terminal', handleRefocus);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isProcessing, isTyping, isUndercover, isMinimized]);

  const getCurrentDirectoryNode = (): { [key: string]: FileSystemNode } => {
    let current = FILE_SYSTEM;
    for (const segment of currentPath) {
      const node = current[segment];
      if (node && node.type === 'directory') {
        current = node.children;
      } else {
        return {};
      }
    }
    return current;
  };

  const getPathString = () => {
    return currentPath.length === 0 ? '~' : `~/${currentPath.join('/')}`;
  };

  const scrollShortcuts = (direction: 'left' | 'right') => {
    if (shortcutsRef.current) {
        const amount = 200;
        shortcutsRef.current.scrollBy({
            left: direction === 'left' ? -amount : amount,
            behavior: 'smooth'
        });
    }
  };

  const handleCommand = async (rawInput: string) => {
    // Increment command ID to associate this execution with a unique ID
    const currentCmdId = ++commandIdRef.current;

    // Standard Command Processing
    const rawTrimmed = rawInput.trim();
    
    // Determine color for the command in the output log (History aesthetic)
    const cmdFirstWord = rawTrimmed.split(' ')[0].toLowerCase();
    const isKnownCmd = availableCommands.includes(cmdFirstWord) || rawTrimmed.toLowerCase().startsWith('sudo apt') || rawTrimmed.toLowerCase().startsWith('apt');

    // Echo the command to the terminal with Kali or Undercover style
    const inputLine: TerminalLine = { 
      type: 'input', 
      content: (
        <div className="mt-2 group">
          {isUndercover ? (
            <div className="flex flex-wrap items-center gap-x-2">
              <span className="text-[#0078d7] font-bold">
                PS C:\Users\rishad{currentPath.length > 0 ? `\\${currentPath.join('\\')}` : ''}&gt;
              </span>
              <span className={`${isKnownCmd ? 'text-[#0078d7] font-bold' : 'text-terminal-text'} break-words whitespace-pre-wrap`}>
                {rawInput}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-0">
                  <span className="text-terminal-cyan">┌──(</span>
                  <span className="text-terminal-blue font-bold">rishad㉿portfolio</span>
                  <span className="text-terminal-cyan">)-[</span>
                  <span className="text-terminal-text font-bold">{getPathString()}</span>
                  <span className="text-terminal-cyan">]</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2">
                  <span className="text-terminal-cyan">└─$</span>
                  <span className={`${isKnownCmd ? 'text-terminal-blue font-bold' : 'text-terminal-text'} break-words whitespace-pre-wrap`}>{rawInput}</span>
              </div>
            </>
          )}
        </div>
      )
    };
    setLines(prev => [...prev, inputLine]);

    setInputValue('');
    setSuggestion('');
    setCursorPos(0);
    setHistoryIndex(-1);

    if (rawTrimmed) {
      setHasTypedCommand(true);
      setHintText('');
    }

    const parts = rawTrimmed.split(/\s+/).filter(p => p);
    const cmd = parts[0]?.toLowerCase();
    const args = parts.slice(1);
    
    if (!cmd && !rawTrimmed) return;

    setIsProcessing(true);

    const lowerRaw = rawTrimmed.toLowerCase();

    // Check for Kali system update & upgrade commands
    const isChainedUpdateUpgrade = 
      (lowerRaw.includes('update') && lowerRaw.includes('upgrade') && (lowerRaw.includes('apt') || lowerRaw.includes('sudo')));

    const isAptUpdate = 
      !isChainedUpdateUpgrade && (
        lowerRaw === 'sudo apt update' ||
        lowerRaw === 'sudo apt-get update' ||
        lowerRaw === 'apt update' ||
        lowerRaw === 'apt-get update' ||
        (cmd === 'sudo' && (args[0] === 'apt' || args[0] === 'apt-get') && args[1] === 'update') ||
        (cmd === 'apt' && args[0] === 'update') ||
        (cmd === 'apt-get' && args[0] === 'update') ||
        (cmd === 'update' && args.length === 0)
      );

    const isAptUpgrade = 
      !isChainedUpdateUpgrade && (
        lowerRaw === 'sudo apt upgrade' ||
        lowerRaw === 'sudo apt-get upgrade' ||
        lowerRaw === 'apt upgrade' ||
        lowerRaw === 'apt-get upgrade' ||
        (cmd === 'sudo' && (args[0] === 'apt' || args[0] === 'apt-get') && args[1] === 'upgrade') ||
        (cmd === 'apt' && args[0] === 'upgrade') ||
        (cmd === 'apt-get' && args[0] === 'upgrade') ||
        (cmd === 'upgrade' && args.length === 0)
      );

    if (isChainedUpdateUpgrade) {
      if (rawTrimmed) {
        setCommandHistory(prev => [...prev, { 
          command: rawTrimmed, 
          output: "System update & upgrade: Synced 6 packages and deployed latest work showcase.", 
          timestamp: Date.now() 
        }]);
      }

      setLines(prev => [...prev, {
        type: 'custom',
        content: (
          <AptUpdateAnimation
            isChained={true}
            onTriggerUpgrade={() => {
              setLines(lPrev => [...lPrev, {
                type: 'custom',
                content: (
                  <AptUpgradeAnimation
                    onOpenProjectsModal={onOpenProjectsModal}
                    onOpenBlogsModal={onOpenBlogsModal}
                    onRunCommand={handleCommand}
                  />
                )
              }]);
            }}
          />
        )
      }]);
      setIsProcessing(false);
      setIsTyping(false);
      return;
    }

    if (isAptUpdate) {
      if (rawTrimmed) {
        setCommandHistory(prev => [...prev, { 
          command: rawTrimmed, 
          output: "Fetched package lists. 6 packages can be upgraded: Run 'sudo apt upgrade'.", 
          timestamp: Date.now() 
        }]);
      }

      setLines(prev => [...prev, {
        type: 'custom',
        content: (
          <AptUpdateAnimation
            isChained={false}
            onTriggerUpgrade={() => handleCommand('sudo apt upgrade')}
          />
        )
      }]);
      setIsProcessing(false);
      setIsTyping(false);
      return;
    }

    if (isAptUpgrade) {
      if (rawTrimmed) {
        setCommandHistory(prev => [...prev, { 
          command: rawTrimmed, 
          output: "Upgraded 6 packages. Rishad Habib's work tree is 100% synchronized.", 
          timestamp: Date.now() 
        }]);
      }

      setLines(prev => [...prev, {
        type: 'custom',
        content: (
          <AptUpgradeAnimation
            onOpenProjectsModal={onOpenProjectsModal}
            onOpenBlogsModal={onOpenBlogsModal}
            onRunCommand={handleCommand}
          />
        )
      }]);
      setIsProcessing(false);
      setIsTyping(false);
      return;
    }

    let output: React.ReactNode = null;
    let textOutput: string = '';

    switch (cmd) {
      case 'help':
        if (isMobileEffective) {
          textOutput = "Available commands: ls, cd, cat, pwd, clear, theme, sound, blogs, neofetch, whoami, reboot, poweroff, logout, about, projects, skills, experience, contact, sudo apt update, sudo apt upgrade";
          output = (
            <div className="mt-2 text-terminal-text space-y-1">
              <div className="mb-2">Available commands:</div>
              <div className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-1">
                  <span>ls</span><span className="text-terminal-text-dim">- List directory contents</span>
                  <span>cd [dir]</span><span className="text-terminal-text-dim">- Change directory</span>
                  <span>cat [file]</span><span className="text-terminal-text-dim">- Print file content</span>
                  <span>blogs [file]</span><span className="text-terminal-text-dim">- List and read tech articles & blogs</span>
                  <span>pwd</span><span className="text-terminal-text-dim">- Print working directory</span>
                  <span>clear</span><span className="text-terminal-text-dim">- Clear the terminal</span>
                  <span>neofetch</span><span className="text-terminal-text-dim">- Display system info</span>
                  <span>whoami</span><span className="text-terminal-text-dim">- Display current user</span>
                  <span>reboot</span><span className="text-terminal-text-dim">- Restart the system</span>
                  <span>poweroff</span><span className="text-terminal-text-dim">- Turn off the system</span>
                  <span>logout</span><span className="text-terminal-text-dim">- End session</span>
                  <span>theme [name]</span><span className="text-terminal-text-dim">- Change theme ('matrix', 'dracula', 'cyberpunk')</span>
                  <span>sound [on|off]</span><span className="text-terminal-text-dim">- Toggle mechanical typing SFX</span>
                  <span className="col-span-2 mt-2 mb-1 text-terminal-green/50">-- System Package Manager --</span>
                  <span>sudo apt update</span><span className="text-terminal-text-dim">- Fetch repository updates & check for new work</span>
                  <span>sudo apt upgrade</span><span className="text-terminal-text-dim">- Pull and deploy latest projects, status, and blogs</span>
                  <span className="col-span-2 mt-2 mb-1 text-terminal-green/50">-- Portfolio Shortcuts --</span>
                  <span>summary</span><span className="text-terminal-text-dim">- Professional summary</span>
                  <span>about</span><span className="text-terminal-text-dim">- Learn about me</span>
                  <span>projects</span><span className="text-terminal-text-dim">- View selected projects</span>
                  <span>skills</span><span className="text-terminal-text-dim">- Technical skills & tools</span>
                  <span>certifications</span><span className="text-terminal-text-dim">- Certifications & credentials</span>
                  <span>experience</span><span className="text-terminal-text-dim">- Work experience & outcomes</span>
                  <span>blogs</span><span className="text-terminal-text-dim">- Read tech articles</span>
                  <span>contact</span><span className="text-terminal-text-dim">- How to reach me</span>
                  <span>preview</span><span className="text-terminal-text-dim">- Display URL preview card & social share card</span>
                  <span>share</span><span className="text-terminal-text-dim">- Share website link & image card</span>
              </div>
            </div>
          );
        } else {
          textOutput = "Available commands: ls, cd, cat, pwd, clear, theme, sound, blogs, neofetch, whoami, cmatrix, nvidia-smi, htop, nmap, linux-undercover, reboot, poweroff, logout, about, projects, skills, experience, contact, sudo apt update, sudo apt upgrade";
          output = (
            <div className="mt-2 text-terminal-text space-y-1">
              <div className="mb-2">Available commands:</div>
              <div className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-1">
                  <span>ls</span><span className="text-terminal-text-dim">- List directory contents</span>
                  <span>cd [dir]</span><span className="text-terminal-text-dim">- Change directory</span>
                  <span>cat [file]</span><span className="text-terminal-text-dim">- Print file content</span>
                  <span>blogs [file]</span><span className="text-terminal-text-dim">- List and read tech articles & blogs</span>
                  <span>pwd</span><span className="text-terminal-text-dim">- Print working directory</span>
                  <span>clear</span><span className="text-terminal-text-dim">- Clear the terminal</span>
                  <span>neofetch</span><span className="text-terminal-text-dim">- Display system info</span>
                  <span>whoami</span><span className="text-terminal-text-dim">- Display current user</span>
                  <span>reboot</span><span className="text-terminal-text-dim">- Restart the system</span>
                  <span>poweroff</span><span className="text-terminal-text-dim">- Turn off the system</span>
                  <span>logout</span><span className="text-terminal-text-dim">- End session</span>
                  <span>theme [name]</span><span className="text-terminal-text-dim">- Change theme ('linux', 'matrix', 'dracula')</span>
                  <span>sound [on|off]</span><span className="text-terminal-text-dim">- Toggle mechanical typing SFX</span>
                  <span className="col-span-2 mt-2 mb-1 text-terminal-cyan font-bold">-- Interactive Linux & AI CLI Tools --</span>
                  <span className="text-emerald-400 font-bold cursor-pointer hover:underline" onClick={() => handleCommand('cmatrix')}>cmatrix</span><span className="text-terminal-text-dim">- Interactive full-terminal digital matrix rain</span>
                  <span className="text-cyan-400 font-bold cursor-pointer hover:underline" onClick={() => handleCommand('nvidia-smi')}>nvidia-smi</span><span className="text-terminal-text-dim">- NVIDIA GPU VRAM allocation & AI telemetry</span>
                  <span className="text-cyan-400 font-bold cursor-pointer hover:underline" onClick={() => handleCommand('htop')}>htop</span><span className="text-terminal-text-dim">- Interactive multi-core CPU & process monitor</span>
                  <span className="text-cyan-400 font-bold cursor-pointer hover:underline" onClick={() => handleCommand('nmap')}>nmap</span><span className="text-terminal-text-dim">- Port scanner on AI microservices & FastAPI</span>
                  <span className="text-purple-400 font-bold cursor-pointer hover:underline" onClick={() => handleCommand('linux-undercover')}>linux-undercover</span><span className="text-terminal-text-dim">- Instant disguise switch to Windows 11</span>
                  <span className="col-span-2 mt-2 mb-1 text-terminal-green/50">-- System Package Manager (Linux) --</span>
                  <span>sudo apt update</span><span className="text-terminal-text-dim">- Fetch repository updates & check for new work</span>
                  <span>sudo apt upgrade</span><span className="text-terminal-text-dim">- Pull and deploy latest projects, status, and blogs</span>
                  <span className="col-span-2 mt-2 mb-1 text-terminal-green/50">-- Portfolio Shortcuts --</span>
                  <span>summary</span><span className="text-terminal-text-dim">- Professional summary</span>
                  <span>about</span><span className="text-terminal-text-dim">- Learn about me</span>
                  <span>projects</span><span className="text-terminal-text-dim">- View selected projects</span>
                  <span>skills</span><span className="text-terminal-text-dim">- Technical skills & tools</span>
                  <span>certifications</span><span className="text-terminal-text-dim">- Certifications & credentials</span>
                  <span>experience</span><span className="text-terminal-text-dim">- Work experience & outcomes</span>
                  <span>blogs</span><span className="text-terminal-text-dim">- Read tech articles</span>
                  <span>contact</span><span className="text-terminal-text-dim">- How to reach me</span>
                  <span>preview</span><span className="text-terminal-text-dim">- Display URL preview card & social share card</span>
                  <span>share</span><span className="text-terminal-text-dim">- Share website link & image card</span>
              </div>
            </div>
          );
        }
        break;

      case 'reboot':
         onRestart();
         return;
      case 'poweroff':
         onPowerOff();
         return;
      case 'logout':
         onLogOut();
         return;

      case 'exit':
         if (isUndercover && onToggleUndercover) {
           onToggleUndercover();
           textOutput = "[linux-undercover] Exiting PowerShell disguise. Restoring Linux OS...";
           output = <div className="mt-2 text-cyan-400 font-mono text-xs">{textOutput}</div>;
           break;
         }
         onLogOut();
         return;

      case 'whoami':
        textOutput = "rishad";
        output = <div className="text-terminal-text mt-2">rishad</div>;
        break;

      case 'ls':
        const currentDir = getCurrentDirectoryNode();
        const items = Object.keys(currentDir).sort();
        textOutput = items.map(item => currentDir[item].type === 'directory' ? item + '/' : item).join('  ');
        // Responsive Grid using auto-fill for fluid columns
        output = (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4 mt-2">
            {items.map(item => {
                const isDir = currentDir[item].type === 'directory';
                return (
                    <span key={item} className={isDir ? 'text-terminal-blue font-bold' : 'text-terminal-text'}>
                        {item}{isDir ? '/' : ''}
                    </span>
                );
            })}
          </div>
        );
        break;

      case 'pwd':
        const path = currentPath.length === 0 ? '/home/rishad' : `/home/rishad/${currentPath.join('/')}`;
        textOutput = path;
        output = <div className="text-terminal-text mt-2">{colorizeTerminalText(path)}</div>;
        break;

      case 'cd':
        if (args.length === 0) {
            setCurrentPath([]); // Go to root (~)
            textOutput = "";
        } else {
            const target = args[0];
            if (target === '/') {
                setCurrentPath([]);
                textOutput = "";
            } else if (target === '..') {
                setCurrentPath(prev => prev.slice(0, -1));
                textOutput = "";
            } else {
                const dirNode = getCurrentDirectoryNode();
                const node = dirNode[target];
                
                if (node && node.type === 'directory') {
                     setCurrentPath(prev => [...prev, target]);
                     textOutput = "";
                } else if (node && node.type === 'file') {
                    textOutput = `[ERROR] cd: not a directory: ${target}`;
                    output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
                } else {
                    textOutput = `[ERROR] cd: no such file or directory: ${target}`;
                    output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
                }
            }
        }
        break;

      case 'cat':
        if (args.length === 0) {
            textOutput = "[ERROR] cat: missing operand";
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
        } else {
            const target = args[0];
            const allBlogs = await fetchAllBlogs();
            const matchedBlog = findBlog(allBlogs, target.replace(/^blogs\//, ''));

            if (matchedBlog) {
                textOutput = matchedBlog.content;
                output = (
                  <div className="mt-3 space-y-3 max-w-3xl">
                    <div className="text-xs font-mono text-terminal-primary font-bold border-b border-terminal-primary/30 pb-2 flex items-center justify-between">
                      <span>📄 Reading {matchedBlog.filename}</span>
                      <span>⏱️ {matchedBlog.readTime}</span>
                    </div>
                    {matchedBlog.image && (
                      <div className="rounded-xl overflow-hidden border border-terminal-primary/30">
                        <img
                          src={matchedBlog.image}
                          alt={matchedBlog.title}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-64 object-cover block"
                        />
                      </div>
                    )}
                    <div className="markdown-body font-sans text-sm sm:text-base leading-relaxed text-terminal-text">
                      <Markdown
                        components={{
                          h1: ({ children }) => <h1 className="text-xl font-bold font-mono text-terminal-primary mt-4 mb-2 border-b border-terminal-primary/30 pb-1">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-lg font-bold font-mono text-terminal-cyan mt-3 mb-2">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-base font-bold font-mono text-amber-300 mt-2 mb-1">{children}</h3>,
                          p: ({ children }) => <div className="mb-3 text-terminal-text/90">{children}</div>,
                          blockquote: ({ children }) => (
                            <blockquote className="border-l-4 border-terminal-primary bg-terminal-primary/10 p-2.5 my-3 rounded-r text-terminal-primary font-mono text-xs italic">
                              {children}
                            </blockquote>
                          ),
                          pre: ({ children }) => (
                            <div className="bg-black/80 border border-terminal-primary/40 rounded-lg p-3 my-3 overflow-x-auto text-xs font-mono text-terminal-primary">
                              <pre><code>{children}</code></pre>
                            </div>
                          ),
                          code: ({ inline, children }: any) => inline ? (
                            <code className="bg-black/60 text-amber-200 border border-amber-500/30 font-mono text-xs px-1.5 py-0.5 rounded">{children}</code>
                          ) : (
                            <code>{children}</code>
                          )
                        }}
                      >
                        {matchedBlog.content || ''}
                      </Markdown>
                    </div>
                  </div>
                );
            } else {
                const dirNode = getCurrentDirectoryNode();
                const node = dirNode[target];
                
                if (node) {
                    if (node.type === 'file') {
                        textOutput = node.content;
                        output = <div className="whitespace-pre-wrap text-terminal-text mt-2">{colorizeTerminalText(node.content)}</div>;
                    } else {
                        textOutput = `[ERROR] cat: ${target}: Is a directory`;
                        output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
                    }
                } else {
                     textOutput = `[ERROR] cat: ${target}: No such file or directory`;
                     output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
                }
            }
        }
        break;

      case 'blogs':
      case 'blog': {
        const allBlogs = await fetchAllBlogs();
        
        if (args.length === 0 || args[0] === 'list') {
          textOutput = allBlogs.map((b, i) => `[${i + 1}] ${b.filename} - ${b.title} (${b.date}, ${b.readTime})`).join('\n');
          output = (
            <div className="mt-2 space-y-3 text-terminal-text max-w-3xl">
              <div className="flex items-center justify-between border-b border-terminal-primary/30 pb-2">
                <span className="font-bold text-terminal-primary flex items-center gap-2">
                  📝 Recent Tech Articles & Blogs ({allBlogs.length})
                </span>
                {onOpenBlogsModal && (
                  <button
                    onClick={() => onOpenBlogsModal()}
                    className="text-xs px-2.5 py-1 rounded bg-terminal-primary/20 text-terminal-primary border border-terminal-primary/40 hover:bg-terminal-primary hover:text-black font-semibold transition-colors"
                  >
                    Open GUI Reader ↗
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {allBlogs.map((b, i) => (
                  <div key={b.id} className="p-3 bg-terminal-dim/15 border border-terminal-primary/20 hover:border-terminal-primary/50 rounded-lg flex flex-col sm:flex-row gap-3 transition-colors">
                    {b.image && (
                      <img
                        src={b.image}
                        alt={b.title}
                        referrerPolicy="no-referrer"
                        className="w-full sm:w-32 h-24 sm:h-20 object-cover rounded-md border border-terminal-primary/30 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between text-xs text-terminal-text-dim">
                        <span className="font-mono text-terminal-primary font-bold">#{i + 1} • {b.filename}</span>
                        <span>📅 {b.date} • ⏱️ {b.readTime}</span>
                      </div>
                      <div className="text-base font-bold text-terminal-green">
                        {b.title}
                      </div>
                      <div className="text-xs text-terminal-text-dim line-clamp-2">
                        {b.summary}
                      </div>
                      <div className="flex flex-wrap items-center justify-between pt-1 text-xs">
                        <div className="flex gap-1">
                          {b.tags?.map(t => (
                            <span key={t} className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 text-[10px]">#{t}</span>
                          ))}
                        </div>
                        <button 
                          onClick={() => handleCommand(`blogs ${b.filename}`)}
                          className="text-terminal-cyan font-mono hover:underline text-xs"
                        >
                          Read: <code className="text-amber-300 font-mono">blogs {i + 1}</code>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-terminal-text-dim pt-2 border-t border-terminal-dim/30">
                {colorizeTerminalText("Usage: `blogs <number|filename>` (e.g. `blogs 1` or `blogs attention-is-all-you-need.md`) or `cat blogs/deepseek-r1-reasoning-llms.md`")}
              </div>
            </div>
          );
        } else if (args[0] === 'gui' || args[0] === '--gui' || args[0] === '-g') {
          if (onOpenBlogsModal) {
            onOpenBlogsModal();
            textOutput = "Opening Blog Reader GUI...";
            output = <div className="mt-2 text-terminal-primary">{textOutput}</div>;
          }
        } else {
          const query = args.join(' ');
          const target = findBlog(allBlogs, query);
          if (target) {
            textOutput = `${target.title}\n${target.date} | ${target.readTime}\n\n${target.content}`;
            output = (
              <div className="mt-3 space-y-4 max-w-3xl">
                <div className="border-b border-terminal-primary/30 pb-3">
                  <div className="text-xs font-mono text-terminal-text-dim flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded bg-terminal-primary/20 text-terminal-primary font-bold">{target.filename}</span>
                    <span>•</span>
                    <span>📅 {target.date}</span>
                    <span>•</span>
                    <span>⏱️ {target.readTime}</span>
                    <span>•</span>
                    <span>✍️ {target.author}</span>
                  </div>
                  <h2 className="text-xl font-bold font-mono text-terminal-primary">{target.title}</h2>
                </div>

                {target.image && (
                  <div className="rounded-xl overflow-hidden border border-terminal-primary/30">
                    <img
                      src={target.image}
                      alt={target.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-64 object-cover block"
                    />
                  </div>
                )}

                <div className="markdown-body font-sans text-sm sm:text-base leading-relaxed text-terminal-text space-y-3">
                  <Markdown
                    components={{
                      h1: ({ children }) => <h1 className="text-xl font-bold font-mono text-terminal-primary mt-4 mb-2 border-b border-terminal-primary/30 pb-1">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-lg font-bold font-mono text-terminal-cyan mt-3 mb-2">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-base font-bold font-mono text-amber-300 mt-2 mb-1">{children}</h3>,
                      p: ({ children }) => <div className="mb-3 text-terminal-text/90">{children}</div>,
                      ul: ({ children }) => <ul className="list-disc list-inside space-y-1 my-2 pl-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 my-2 pl-2">{children}</ol>,
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-4 border-terminal-primary bg-terminal-primary/10 p-2.5 my-3 rounded-r text-terminal-primary font-mono text-xs italic">
                          {children}
                        </blockquote>
                      ),
                      pre: ({ children }) => (
                        <div className="bg-black/80 border border-terminal-primary/40 rounded-lg p-3 my-3 overflow-x-auto text-xs font-mono text-terminal-primary">
                          <pre><code>{children}</code></pre>
                        </div>
                      ),
                      code: ({ inline, children }: any) => inline ? (
                        <code className="bg-black/60 text-amber-200 border border-amber-500/30 font-mono text-xs px-1.5 py-0.5 rounded">{children}</code>
                      ) : (
                        <code>{children}</code>
                      ),
                      hr: () => <hr className="border-terminal-primary/30 my-4" />
                    }}
                  >
                    {target.content || ''}
                  </Markdown>
                </div>

                <div className="pt-3 border-t border-terminal-primary/20 flex justify-between items-center text-xs font-mono text-terminal-text-dim">
                  <span>End of Article</span>
                  {onOpenBlogsModal && (
                    <button
                      onClick={() => onOpenBlogsModal(target.id)}
                      className="text-terminal-primary hover:underline font-bold"
                    >
                      View in Fullscreen GUI Reader ↗
                    </button>
                  )}
                </div>
              </div>
            );
          } else {
            textOutput = `[ERROR] Blog '${query}' not found. Type 'blogs' to view all posts.`;
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
          }
        }
        break;
      }

      case 'clear':
        setLines([]);
        setIsProcessing(false);
        setIsTyping(false);
        if (rawTrimmed) {
             setCommandHistory(prev => [...prev, { command: rawTrimmed, output: '[Terminal Cleared]', timestamp: Date.now() }]);
        }
        return; 
      
      case 'theme': {
        const availableThemeKeys = Object.keys(THEMES)
          .filter(k => k !== 'custom')
          .filter(k => !isMobileEffective || (k !== 'kali' && k !== 'undercover'))
          .map(k => k === 'kali' ? 'linux' : k);

        if (args.length === 0) {
           textOutput = "Usage: theme <name>\nAvailable: " + availableThemeKeys.join(', ');
           output = (
               <div className="mt-2 text-terminal-text space-y-1">
                   <div className="mb-2 font-bold">{colorizeTerminalText("[INFO] Available themes:")}</div>
                   <div className="flex flex-wrap gap-2">
                       {availableThemeKeys.map(t => (
                           <span key={t} className="text-terminal-primary font-mono bg-terminal-dim/20 px-2 py-0.5 rounded border border-terminal-primary/30">[{t}]</span>
                       ))}
                   </div>
                   <div className="mt-2 text-terminal-text-dim text-sm">{colorizeTerminalText("Usage: `theme <name>` (e.g. `theme linux`, `theme matrix`, `theme dracula`)")}</div>
               </div>
           );
        } else {
            let targetTheme = args[0].toLowerCase();
            if (targetTheme === 'linux') targetTheme = 'kali';
            const themeKey = targetTheme as ThemeId;
            if (isMobileEffective && (themeKey === 'kali' || themeKey === 'undercover')) {
                textOutput = `[Notice] Theme '${args[0]}' is exclusive to desktop view.`;
                output = <div className="mt-2 text-terminal-text-dim font-mono text-xs">{textOutput}</div>;
            } else if (THEMES[themeKey] && themeKey !== 'custom') {
                setTheme(themeKey);
                textOutput = `[SUCCESS] Theme switched to ${THEMES[themeKey].name}`;
                output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
            } else {
                textOutput = `[ERROR] Theme '${args[0]}' not found. Type 'theme' to list available themes.`;
                output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
            }
        }
        break;
      }

      case 'sound': {
        const curSettings = getSoundSettings();
        if (!args[0]) {
          const toggled = saveSoundSettings({ enabled: !curSettings.enabled });
          textOutput = `[SUCCESS] Mechanical key sounds ${toggled.enabled ? 'ENABLED 🔊' : 'DISABLED 🔇'} (Profile: ${toggled.profile})`;
          output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
        } else {
          const arg = args[0].toLowerCase();
          if (arg === 'on' || arg === 'enable' || arg === '1') {
            saveSoundSettings({ enabled: true });
            textOutput = `[SUCCESS] Mechanical key sounds ENABLED 🔊 (Profile: ${curSettings.profile})`;
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
          } else if (arg === 'off' || arg === 'disable' || arg === '0') {
            saveSoundSettings({ enabled: false });
            textOutput = "[INFO] Mechanical key sounds DISABLED 🔇";
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
          } else if (['thocky', 'clicky', 'linear', 'buckling', 'cyber'].includes(arg)) {
            saveSoundSettings({ enabled: true, profile: arg as any });
            textOutput = `[SUCCESS] Sound profile changed to '${arg}' 🔊`;
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
          } else {
            textOutput = "[ERROR] Usage: sound [on|off|thocky|clicky|linear|buckling|cyber]";
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
          }
        }
        break;
      }

      case 'neofetch':
          textOutput = "Profile Information";
          output = renderNeofetch();
          break;

      case 'about':
      case 'summary':
      case 'bio':
        textOutput = ABOUT_TEXT;
        output = <span className="whitespace-pre-wrap leading-relaxed max-w-3xl text-terminal-text mt-2 block">{colorizeTerminalText(ABOUT_TEXT)}</span>;
        break;
      case 'projects':
      case 'project':
        textOutput = PROJECTS.map(p => `${p.name}: ${p.description}`).join('\n');
        output = (
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-1 gap-6">
              {PROJECTS.map((p, i) => (
                <div key={i} className="pl-4 border-l border-terminal-dim">
                  <div className="flex items-center gap-2">
                    <span className="text-terminal-green font-bold text-lg">{p.name}</span>
                    {p.category && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-terminal-dim/40 text-terminal-cyan">
                        {p.category}
                      </span>
                    )}
                  </div>
                  <div className="text-terminal-text-dim text-base my-1">{p.description}</div>
                  <div className="flex flex-wrap gap-2 text-sm text-terminal-cyan">
                    {p.tech.map(t => <span key={t}>[{t}]</span>)}
                  </div>
                </div>
              ))}
            </div>

            {/* Launch Showcase Deck Button at the BOTTOM */}
            <div className="pt-3 border-t border-terminal-dim/40 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-terminal-text-dim">
                Want to explore interactive 3D folders & card deck?
              </span>
              <button
                onClick={() => onOpenProjectsModal && onOpenProjectsModal()}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-cyan-500/20 active:scale-95"
              >
                <span>Launch Showcase Deck</span>
                <span>↗</span>
              </button>
            </div>
          </div>
        );
        break;
      case 'experience':
        textOutput = EXPERIENCE.map(e => `${e.role} @ ${e.company}${e.location ? ` | ${e.location}` : ''} (${e.period})\n${e.points ? e.points.map(p => `  - ${p}`).join('\n') : `  ${e.description}`}`).join('\n\n');
        output = (
          <div className="space-y-6 mt-2">
            {EXPERIENCE.map((e, i) => (
              <div key={i} className="pl-3 border-l-2 border-terminal-dim/60 hover:border-terminal-primary/60 transition-colors">
                <div className="flex flex-wrap justify-between items-baseline gap-2 text-terminal-green text-lg">
                  <span className="font-bold">{e.role} @ <span className="text-terminal-primary">{e.company}</span></span>
                  <span className="text-terminal-text-dim text-xs sm:text-sm font-normal font-mono whitespace-nowrap bg-terminal-dim/40 px-2 py-0.5 rounded">{e.period}</span>
                </div>
                {e.location && (
                  <div className="text-terminal-cyan text-xs font-mono mt-0.5 flex items-center gap-1">
                    <span>📍</span>
                    <span>{e.location}</span>
                  </div>
                )}
                {e.points && e.points.length > 0 ? (
                  <ul className="space-y-1.5 text-terminal-text-dim text-sm sm:text-base mt-2.5">
                    {e.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-terminal-primary shrink-0 select-none font-bold">›</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-terminal-text-dim text-base mt-2 leading-relaxed">{e.description}</div>
                )}
              </div>
            ))}
          </div>
        );
        break;
      case 'skills':
      case 'skill':
        textOutput = SKILLS.map(s => `${s.category}:\n  ${s.skills.join(', ')}`).join('\n\n');
        output = (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-3 max-w-5xl">
            {SKILLS.map((cat, i) => (
              <div key={i} className="p-3.5 rounded-xl border border-terminal-dim/60 bg-terminal-dim/10 hover:border-terminal-primary/60 transition-all flex flex-col justify-between">
                <div>
                  <div className="text-terminal-primary font-bold mb-2 border-b border-terminal-dim/40 pb-1.5 uppercase text-xs tracking-wider flex items-center justify-between">
                    <span>{cat.category}</span>
                    <span className="text-[10px] text-terminal-text-dim font-mono">{cat.skills.length} skills</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {cat.skills.map(s => (
                      <span key={s} className="text-xs font-mono px-2 py-0.5 rounded bg-black/50 text-terminal-text border border-terminal-dim/40">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
        break;
      case 'contact':
        textOutput = `Email: ${SOCIALS.email}\nGitHub: ${SOCIALS.github}\nLinkedIn: ${SOCIALS.linkedin}\nTwitter: ${SOCIALS.twitter}\nInstagram: ${SOCIALS.instagram}\nWhatsApp: ${SOCIALS.whatsapp}`;
        output = (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-2">
             {[
               { 
                 name: 'Email', 
                 value: SOCIALS.email, 
                 link: `mailto:${SOCIALS.email}`, 
                 color: 'text-emerald-400', 
                 borderClass: 'border-emerald-500/70 hover:border-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20',
                 icon: <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> 
               },
               { 
                 name: 'GitHub', 
                 value: 'Solved-Overnight', 
                 link: SOCIALS.github, 
                 color: 'text-slate-200', 
                 borderClass: 'border-slate-400/70 hover:border-white bg-slate-500/10 hover:bg-slate-500/20',
                 icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" /></svg> 
               },
               { 
                 name: 'LinkedIn', 
                 value: 'mzrishad', 
                 link: SOCIALS.linkedin, 
                 color: 'text-blue-400', 
                 borderClass: 'border-blue-500/70 hover:border-blue-400 bg-blue-500/10 hover:bg-blue-500/20',
                 icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" clipRule="evenodd" /></svg>
               },
               { 
                 name: 'Twitter', 
                 value: '@mzrishad', 
                 link: SOCIALS.twitter, 
                 color: 'text-sky-400', 
                 borderClass: 'border-sky-500/70 hover:border-sky-400 bg-sky-500/10 hover:bg-sky-500/20',
                 icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" /></svg>
               },
               { 
                 name: 'Instagram', 
                 value: '@mzrishad', 
                 link: SOCIALS.instagram, 
                 color: 'text-pink-400', 
                 borderClass: 'border-pink-500/70 hover:border-pink-400 bg-pink-500/10 hover:bg-pink-500/20',
                 icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6" /></svg>
               },
               {
                 name: 'WhatsApp',
                 value: 'Chat Now',
                 link: `https://wa.me/${SOCIALS.whatsapp}`,
                 color: 'text-green-400',
                 borderClass: 'border-green-500/70 hover:border-green-400 bg-green-500/10 hover:bg-green-500/20',
                 icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
               }
             ].map((contact, i) => (
                <a 
                   key={i} 
                   href={contact.link} 
                   target="_blank" 
                   rel="noreferrer"
                   className={`flex items-center gap-3 p-3 border-2 rounded-xl transition-all duration-200 group shadow-md hover:scale-[1.02] ${contact.borderClass}`}
                >
                    <div className={`${contact.color} p-2.5 bg-black/40 rounded-lg group-hover:scale-110 transition-transform`}>
                        {contact.icon}
                    </div>
                    <div className="flex flex-col overflow-hidden">
                        <span className="text-terminal-text font-bold text-sm tracking-wide">{contact.name}</span>
                        <span className="text-terminal-text-dim text-xs truncate font-mono opacity-90 group-hover:opacity-100 transition-opacity">{contact.value}</span>
                    </div>
                </a>
             ))}
          </div>
        );
        break;
      case 'education':
        textOutput = "B.Sc. in Computer Science\nAhsanullah University of Science and Technology | 2018-2022\n\nHigher School Certificate\nPolice Lines School And College, Rangpur | 2016-2018\n\nSecondary School Certificate\nPolice Lines School And College, Rangpur | 2014-2016";
        output = (
           <div className="mt-2 text-base space-y-4">
             <div>
                <div className="text-terminal-green font-bold">B.Sc. in Computer Science</div>
                <div className="text-terminal-text-dim">Ahsanullah University of Science and Technology | 2018-2022</div>
             </div>
             <div>
                <div className="text-terminal-green font-bold">Higher School Certificate</div>
                <div className="text-terminal-text-dim">Police Lines School And College, Rangpur | 2016-2018</div>
             </div>
             <div>
                <div className="text-terminal-green font-bold">Secondary School Certificate</div>
                <div className="text-terminal-text-dim">Police Lines School And College, Rangpur | 2014-2016</div>
             </div>
           </div>
        );
        break;
      case 'certifications':
      case 'certification':
      case 'certs':
        textOutput = CERTIFICATIONS.map(c => `[${c.year}] ${c.name} - ${c.issuer}${c.status ? ` (${c.status})` : ''}${c.details ? `\n  Focus: ${c.details}` : ''}`).join('\n\n');
        output = (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3 max-w-4xl">
            {CERTIFICATIONS.map((cert, i) => {
              const isInProgress = cert.status?.toLowerCase().includes('progress') || cert.year.toLowerCase().includes('progress');
              return (
                <div key={i} className="flex flex-col justify-between p-4 border border-terminal-dim/60 rounded-xl hover:border-terminal-primary/60 transition-all bg-terminal-dim/10">
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-1.5">
                      <span className="text-terminal-accent text-xs font-bold uppercase tracking-wider">{cert.issuer}</span>
                      <span className="text-terminal-text-dim text-xs font-mono bg-terminal-dim/40 px-2 py-0.5 rounded border border-terminal-dim/30">{cert.year}</span>
                    </div>
                    <div className="text-terminal-text font-bold text-sm sm:text-base">{cert.name}</div>
                    {cert.details && (
                      <div className="mt-2 text-xs text-terminal-text-dim leading-relaxed">
                        {cert.details}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-terminal-dim/30 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isInProgress ? 'bg-amber-400 animate-ping' : 'bg-terminal-green animate-pulse'}`}></span>
                      <span className="text-[10px] font-mono uppercase tracking-wide text-terminal-text-dim">
                        {cert.status || (isInProgress ? 'In Progress' : 'Verified Credential')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
        break;
      case 'leadership':
         textOutput = LEADERSHIP.map(l => `${l.role} - ${l.event} (${l.year})`).join('\n');
         output = (
            <div className="grid grid-cols-1 gap-4 mt-2">
               {LEADERSHIP.map((item, i) => (
                   <div key={i} className="relative pl-6 border-l-2 border-terminal-dim hover:border-terminal-primary transition-colors py-1 group">
                       <div className="absolute -left-[5px] top-2 w-2 h-2 rounded-full bg-terminal-dim group-hover:bg-terminal-primary transition-colors"></div>
                       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-1">
                          <h3 className="text-terminal-primary font-bold text-base">{item.role}</h3>
                          <span className="text-terminal-text-dim text-xs font-mono bg-terminal-dim/20 px-2 py-0.5 rounded w-fit mt-1 sm:mt-0">{item.year}</span>
                       </div>
                       <div className="text-terminal-text font-medium text-sm mb-1">{item.event}</div>
                       <p className="text-terminal-text-dim text-sm leading-snug">{item.description}</p>
                   </div>
               ))}
            </div>
         );
         break;
      case 'apt':
      case 'apt-get':
        output = (
          <div className="text-terminal-text mt-2 space-y-2">
            <div className="font-bold text-terminal-primary">
              apt 2.9.14 (amd64) - Linux Advanced Package Tool (Portfolio Edition)
            </div>
            <div className="text-terminal-text-dim text-xs">
              Usage: <span className="text-terminal-text font-bold">sudo apt [command]</span>
            </div>
            <div className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-1 text-xs pt-1">
              <span className="text-terminal-cyan font-bold">sudo apt update</span>
              <span className="text-terminal-text-dim">Synchronize remote package repositories and check for new work</span>
              <span className="text-terminal-cyan font-bold">sudo apt upgrade</span>
              <span className="text-terminal-text-dim">Pull & unpack latest projects, current status, and blogs</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                onClick={() => handleCommand('sudo apt update')}
                className="px-3 py-1.5 rounded-lg bg-terminal-primary/20 text-terminal-primary border border-terminal-primary/40 hover:bg-terminal-primary hover:text-black font-mono text-xs font-bold transition-all cursor-pointer"
              >
                Run 'sudo apt update' ↗
              </button>
              <button
                onClick={() => handleCommand('sudo apt upgrade')}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 hover:bg-cyan-500 hover:text-black font-mono text-xs font-bold transition-all cursor-pointer"
              >
                Run 'sudo apt upgrade' ↗
              </button>
            </div>
          </div>
        );
        textOutput = "apt: Linux Advanced Package Tool. Commands: sudo apt update, sudo apt upgrade";
        break;

      case 'sudo':
        if (args.length === 0) {
          textOutput = "[ERROR] Permission denied: You are not Rishad Habib. Nice try though!\n(Tip: Try 'sudo apt update' or 'sudo apt upgrade' to pull latest work)";
          output = (
            <div className="mt-2 text-base space-y-1">
              <div>{colorizeTerminalText("[ERROR] Permission denied: You are not Rishad Habib. Nice try though!")}</div>
              <div className="text-xs text-terminal-text-dim">
                Tip: Try <span className="text-terminal-primary cursor-pointer hover:underline font-bold" onClick={() => handleCommand('sudo apt update')}>sudo apt update</span> or <span className="text-terminal-cyan cursor-pointer hover:underline font-bold" onClick={() => handleCommand('sudo apt upgrade')}>sudo apt upgrade</span> to pull all recent work.
              </div>
            </div>
          );
        } else if (args[0] === 'reboot') {
          onRestart();
          return;
        } else if (args[0] === 'poweroff') {
          onPowerOff();
          return;
        } else {
          textOutput = `[ERROR] Permission denied for command 'sudo ${args.join(' ')}': You are not Rishad Habib.`;
          output = (
            <div className="mt-2 text-base space-y-1">
              <div>{colorizeTerminalText(textOutput)}</div>
              <div className="text-xs text-terminal-text-dim">
                Tip: Try <span className="text-terminal-primary cursor-pointer hover:underline font-bold" onClick={() => handleCommand('sudo apt update')}>sudo apt update</span> or <span className="text-terminal-cyan cursor-pointer hover:underline font-bold" onClick={() => handleCommand('sudo apt upgrade')}>sudo apt upgrade</span> to pull all recent work.
              </div>
            </div>
          );
        }
        break;
      case 'git':
        if (args[0] === 'clone' && args[1]) {
           const url = args[1];
           
           if (rawTrimmed) {
                setCommandHistory(prev => [...prev, { 
                   command: rawTrimmed, 
                   output: "Cloning into 'resume'...", 
                   timestamp: Date.now() 
               }]);
           }

           setLines(prev => [...prev, { type: 'output', content: <div className="text-terminal-text mt-2">{colorizeTerminalText("Cloning into 'resume'...")}</div> }]);
           
           await new Promise(r => setTimeout(r, 400));
           setLines(prev => [...prev, { type: 'output', content: <div className="text-terminal-text">{colorizeTerminalText("remote: Enumerating objects: 24, done.")}</div> }]);
           await new Promise(r => setTimeout(r, 300));
           setLines(prev => [...prev, { type: 'output', content: <div className="text-terminal-text">{colorizeTerminalText("remote: Counting objects: 100% (24/24), done.")}</div> }]);
           await new Promise(r => setTimeout(r, 300));
           setLines(prev => [...prev, { type: 'output', content: <div className="text-terminal-text">{colorizeTerminalText("remote: Compressing objects: 100% (18/18), done.")}</div> }]);

           setIsProcessing(true);

           await new Promise<void>(resolve => {
               setLines(prev => [...prev, { 
                   type: 'output', 
                   content: <GitProgressBar onComplete={resolve} /> 
               }]);
           });
           
           const link = document.createElement('a');
           link.href = url;
           link.setAttribute('download', 'resume.pdf');
           link.target = "_blank"; 
           document.body.appendChild(link);
           link.click();
           document.body.removeChild(link);
           
           setLines(prev => [...prev, { type: 'output', content: <div className="text-terminal-text">{colorizeTerminalText("[SUCCESS] Resolving deltas: 100% (5/5), done.")}</div> }]);
           
           setIsProcessing(false);
           setIsTyping(true);
           return;
        } else {
            textOutput = "[ERROR] Usage: git clone <url>";
            output = <div className="mt-2">{colorizeTerminalText(textOutput)}</div>;
        }
        break;

      case 'preview':
      case 'urlpreview':
      case 'share':
        textOutput = "URL Preview:\nTitle: Rishad Habib | AI & ML Engineer\nDescription: Official interactive terminal portfolio of Rishad Habib, an AI & ML Engineer. Explore machine learning systems, computer vision models, LLM agents, and projects.\nImage: https://mzrishad.is-a.dev/img/url-preview-img.png\nURL: https://mzrishad.is-a.dev/";
        output = (
          <div className="mt-3 max-w-xl bg-terminal-dim/40 border border-terminal-primary/40 rounded-xl overflow-hidden shadow-xl">
            <div className="relative aspect-[1.91/1] w-full bg-black/60 overflow-hidden border-b border-terminal-dim/50">
              <img 
                src="/img/url-preview-img.png" 
                alt="URL Preview" 
                className="w-full h-full object-cover" 
              />
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-terminal-primary border border-terminal-primary/30">
                1200 × 630
              </div>
            </div>
            <div className="p-3.5 space-y-2">
              <div className="text-[11px] font-mono text-terminal-primary font-bold">
                mzrishad.is-a.dev
              </div>
              <div className="text-base font-bold text-white leading-tight">
                Rishad Habib | AI & ML Engineer
              </div>
              <div className="text-xs text-terminal-text-dim leading-relaxed">
                Official interactive terminal portfolio of Rishad Habib, an AI & ML Engineer. Explore machine learning systems, computer vision models, LLM agents, and projects.
              </div>
              <div className="pt-2 flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText("https://mzrishad.is-a.dev/");
                  }}
                  className="px-2.5 py-1 text-xs font-mono font-bold bg-terminal-primary text-terminal-black rounded hover:bg-terminal-primary/90 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <span>📋 Copy Primary URL</span>
                </button>
                {onOpenUrlPreview && (
                  <button
                    onClick={onOpenUrlPreview}
                    className="px-2.5 py-1 text-xs font-mono font-bold bg-terminal-dim hover:bg-terminal-primary hover:text-terminal-black text-terminal-text rounded border border-terminal-dim/80 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>🚀 Open Full URL Previewer</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
        break;

      case 'rebuild':
      case 'swarm':
        if (onTriggerSwarm) {
          onTriggerSwarm();
        }
        textOutput = "[Swarm Rebuild] Initiating multiplayer cursor rebuild sequence (Dhvanil Patel & Joel Califa)...";
        output = (
          <div className="mt-2 text-cyan-400 font-mono text-xs flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>⚡ Rebuilding website with Swarm Cursors (12 collaborative agents)...</span>
          </div>
        );
        break;

      case 'cmatrix':
        if (isMobileEffective) {
          textOutput = "[Notice] 'cmatrix' digital rain is an interactive CLI tool designed for desktop terminal workstations.";
          output = <div className="mt-2 text-terminal-text-dim font-mono text-xs">{textOutput}</div>;
          break;
        }
        output = (
          <CMatrixView 
            onClose={() => {
              scrollToBottom();
            }}
          />
        );
        textOutput = "[cmatrix] Linux Matrix Rain running.";
        break;

      case 'nvidia-smi':
      case 'smi':
        if (isMobileEffective) {
          textOutput = "[Notice] 'nvidia-smi' telemetry monitor is designed for desktop terminal workstations.";
          output = <div className="mt-2 text-terminal-text-dim font-mono text-xs">{textOutput}</div>;
          break;
        }
        output = (
          <NvidiaSmiView 
            onRunHtop={() => handleCommand('htop')}
          />
        );
        textOutput = "NVIDIA-SMI 550.54.14 | Driver Version: 550.54.14 | CUDA Version: 12.4 | RTX 4090 24GB VRAM (75% allocated)";
        break;

      case 'htop':
      case 'top':
        if (isMobileEffective) {
          textOutput = "[Notice] 'htop' process monitor is designed for desktop terminal workstations.";
          output = <div className="mt-2 text-terminal-text-dim font-mono text-xs">{textOutput}</div>;
          break;
        }
        output = (
          <HtopView 
            onClose={() => {
              scrollToBottom();
            }}
          />
        );
        textOutput = "htop 3.3.0 - Multi-core CPU & AI process monitor active.";
        break;

      case 'nmap':
        if (isMobileEffective) {
          textOutput = "[Notice] 'nmap' scanner is designed for desktop terminal workstations.";
          output = <div className="mt-2 text-terminal-text-dim font-mono text-xs">{textOutput}</div>;
          break;
        }
        output = (
          <NmapView 
            onRunCommand={(subCmd) => handleCommand(subCmd)}
          />
        );
        textOutput = "Nmap scan report for localhost (127.0.0.1): ports 22, 80, 6379, 8000, 8501, 11434 open.";
        break;

      case 'linux-undercover':
      case 'kali-undercover':
      case 'undercover': {
        if (isMobileEffective) {
          textOutput = "[Notice] 'linux-undercover' mode is exclusive to desktop viewports.";
          output = <div className="mt-2 text-terminal-text-dim font-mono text-xs">{textOutput}</div>;
          break;
        }
        if (onToggleUndercover) {
          onToggleUndercover();
        }
        const nextUndercover = !isUndercover;
        textOutput = nextUndercover 
          ? "[linux-undercover] Disguise mode ENABLED. Desktop transformed to Windows 11 corporate workstation."
          : "[linux-undercover] Disguise mode DISABLED. Reverted to Linux interface.";
        output = (
          <div className="mt-2 space-y-1 font-mono text-sm">
            <div className="font-bold text-terminal-primary flex items-center gap-2">
              <span>{nextUndercover ? '🎭' : '🐧'}</span>
              <span>{nextUndercover ? 'Linux Undercover Mode Activated!' : 'Linux Undercover Mode Deactivated!'}</span>
            </div>
            <div className="text-terminal-text-dim text-xs">
              {nextUndercover 
                ? "Disguised as Windows 11 corporate desktop with PowerShell prompt. Type 'linux-undercover' or use top panel to revert."
                : "Welcome back to Linux OS. All tools and environment aesthetics restored."
              }
            </div>
          </div>
        );
        break;
      }

      default:
        try {
           const aiResponse = await generateAIResponse(rawTrimmed);
           if (currentCmdId !== commandIdRef.current) return;
           
           textOutput = aiResponse;
           output = <span className="text-terminal-cyan whitespace-pre-wrap mt-2 text-base block">{colorizeTerminalText(aiResponse)}</span>;
        } catch (e: any) {
           if (currentCmdId !== commandIdRef.current) return;
           
           const errorMessage = e.message ? `[ERROR] ${e.message}` : "[ERROR] Neural link disconnected.";
           textOutput = errorMessage;
           output = <span className="mt-2 text-base block">{colorizeTerminalText(errorMessage)}</span>;
        }
    }

    if (currentCmdId !== commandIdRef.current) return;

    if (rawTrimmed) {
        setCommandHistory(prev => [...prev, { 
            command: rawTrimmed, 
            output: textOutput, 
            timestamp: Date.now() 
        }]);
    }

    setLines(prev => [...prev, { type: 'output', content: output }]);
    setIsProcessing(false);
    
    if (output) {
      setIsTyping(true);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    setCursorPos(e.target.selectionStart || 0);
  };

  const handleSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    setCursorPos(e.currentTarget.selectionStart || 0);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      playEnterSound();
      e.preventDefault();
      if (inputValue.trim()) {
        setHasTypedCommand(true);
        setHintText('');
      }
      handleCommand(inputValue);
    } else {
      playMechanicalKeySound(e.key);
    }

    if (e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      
      const cancelledLine: TerminalLine = {
        type: 'input',
        content: (
            <div className="mt-2 group">
              {isUndercover ? (
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="text-[#0078d7] font-bold">
                    PS C:\Users\rishad{currentPath.length > 0 ? `\\${currentPath.join('\\')}` : ''}&gt;
                  </span>
                  <span className="text-terminal-text break-words whitespace-pre-wrap">
                    {inputValue}^C
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-0">
                      <span className="text-terminal-cyan">┌──(</span>
                      <span className="text-terminal-blue font-bold">rishad㉿portfolio</span>
                      <span className="text-terminal-cyan">)-[</span>
                      <span className="text-terminal-text font-bold">{getPathString()}</span>
                      <span className="text-terminal-cyan">]</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2">
                      <span className="text-terminal-cyan">└─$</span>
                      <span className="text-terminal-text break-words whitespace-pre-wrap">
                          {inputValue}^C
                      </span>
                  </div>
                </>
              )}
            </div>
        )
      };

      setLines(prev => [...prev, cancelledLine]);
      setInputValue('');
      setCursorPos(0);
      setSuggestion('');
      setHistoryIndex(-1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      
      const newIndex = historyIndex + 1;
      if (newIndex < commandHistory.length) {
        setHistoryIndex(newIndex);
        const item = commandHistory[commandHistory.length - 1 - newIndex];
        const cmd = item.command;
        setInputValue(cmd);
        setCursorPos(cmd.length);
        setTimeout(() => {
            if(inputRef.current) {
                inputRef.current.setSelectionRange(cmd.length, cmd.length);
            }
        }, 0);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        const item = commandHistory[commandHistory.length - 1 - newIndex];
        const cmd = item.command;
        setInputValue(cmd);
        setCursorPos(cmd.length);
        setTimeout(() => {
            if(inputRef.current) {
                inputRef.current.setSelectionRange(cmd.length, cmd.length);
            }
        }, 0);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInputValue('');
        setCursorPos(0);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (suggestion) {
        setInputValue(suggestion);
        setCursorPos(suggestion.length);
      } else if (!hasTypedCommand && !inputValue && hintText) {
        const targetCmd = availableHints[hintIndex % availableHints.length];
        setInputValue(targetCmd);
        setCursorPos(targetCmd.length);
      }
    } else if (e.key === 'ArrowRight') {
      if (suggestion && cursorPos === inputValue.length) {
        setInputValue(suggestion);
        setCursorPos(suggestion.length);
      } else if (!hasTypedCommand && !inputValue && hintText) {
        const targetCmd = availableHints[hintIndex % availableHints.length];
        setInputValue(targetCmd);
        setCursorPos(targetCmd.length);
      }
    }
  };

  const focusInput = () => {
    if (!isProcessing && !isTyping && !isMinimized) {
        inputRef.current?.focus({ preventScroll: true });
    }
  };

  const currentLower = inputValue.trim().toLowerCase();
  const currentFirstWord = currentLower.split(' ')[0];
  const isTypingKnownCommand = availableCommands.includes(currentFirstWord) || currentLower.startsWith('sudo apt') || currentLower.startsWith('apt');

  return (
    <div
      className={`h-full flex flex-col font-mono text-base relative ${
        isMobileEffective ? 'bg-[#000000]' : 'bg-terminal-black'
      }`}
      onClick={focusInput}
    >
      {isMobileEffective ? (
        <div
          className="flex-none h-[34px] py-1 px-1 border-b border-white/[0.08] bg-[#1c1c1e]/[0.90] backdrop-blur-xl z-20 sticky top-0 flex items-center gap-0.5"
          style={{
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
          }}
        >
          <button
            type="button"
            onClick={() => scrollShortcuts('left')}
            className="w-6 h-6 flex items-center justify-center text-[#0A84FF] active:opacity-50 transition-opacity focus:outline-none select-none shrink-0"
            aria-label="Scroll commands left"
          >
            <ChevronLeft className="w-3 h-3 stroke-[2.2]" />
          </button>

          <div
            ref={shortcutsRef}
            className="flex-1 overflow-x-auto scrollbar-hide scroll-smooth"
          >
            <div className="flex items-center gap-1 px-0.5">
              {availableShortcuts.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => !isProcessing && !isTyping && handleCommand(cmd)}
                  disabled={isProcessing || isTyping}
                  className="px-2.5 h-[22px] rounded-full bg-[#2c2c2e] border border-white/[0.08] text-[11px] font-medium text-white/90 active:bg-[#0A84FF] active:border-[#0A84FF] active:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap select-none shrink-0 flex items-center"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollShortcuts('right')}
            className="w-6 h-6 flex items-center justify-center text-[#0A84FF] active:opacity-50 transition-opacity focus:outline-none select-none shrink-0"
            aria-label="Scroll commands right"
          >
            <ChevronRight className="w-3 h-3 stroke-[2.2]" />
          </button>
        </div>
      ) : (
        <div className="flex-none p-3 border-b border-terminal-dim bg-terminal-black z-20 sticky top-0 flex items-center gap-2">
          <button 
              onClick={() => scrollShortcuts('left')}
              className="p-2 text-terminal-text-dim hover:text-terminal-primary transition-colors focus:outline-none select-none flex-shrink-0"
          >
              ◀
          </button>

          <div 
              ref={shortcutsRef}
              className="flex-1 overflow-x-auto scrollbar-hide scroll-smooth"
          >
              <div className="flex items-center gap-2 px-1">
                  {availableShortcuts.map((cmd) => (
                       <button 
                          key={cmd}
                          onClick={() => !isProcessing && !isTyping && handleCommand(cmd)}
                          disabled={isProcessing || isTyping}
                          className="px-3 py-1.5 border border-terminal-dim text-terminal-text rounded text-sm font-mono hover:border-terminal-text hover:bg-terminal-dim/20 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 whitespace-nowrap select-none"
                      >
                          {cmd}
                      </button>
                  ))}
              </div>
          </div>
          
          <button 
              onClick={() => scrollShortcuts('right')}
              className="p-2 text-terminal-text-dim hover:text-terminal-primary transition-colors focus:outline-none select-none flex-shrink-0"
          >
              ▶
          </button>
        </div>
      )}

      <div 
        ref={scrollRef}
        onScroll={handleScroll}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        className="flex-grow overflow-y-auto p-4 sm:p-6 space-y-2 pb-48 scroll-smooth scrollbar-hide scrollbar-none [&::-webkit-scrollbar]:hidden"
      >
        {lines.map((line, idx) => {
            const isLast = idx === lines.length - 1;
            
            return (
              <div key={idx}>
                {line.type === 'custom' ? (
                    line.content
                ) : line.type === 'input' ? (
                    line.content
                ) : (
                    (isLast || line.isStopped) && line.type !== 'system' ? (
                        <Typewriter 
                            onComplete={() => setIsTyping(false)} 
                            onUpdate={scrollToBottom}
                            isStopped={line.isStopped}
                        >
                            {line.content}
                        </Typewriter>
                    ) : (
                         isLast && line.type === 'system' ? (
                            <Typewriter 
                                onComplete={() => setIsTyping(false)} 
                                onUpdate={scrollToBottom}
                                speed={1}
                                step={5}
                            >
                                {line.content}
                            </Typewriter>
                         ) : (
                            line.content
                         )
                    )
                )}
              </div>
            );
        })}
        
        {isProcessing && (
           <div className="text-terminal-text-dim animate-pulse mt-2 text-sm">... thinking ...</div>
        )}

        {(!isProcessing && !isTyping) && (
            <div className="mt-4 text-terminal-blue font-mono">
              {isUndercover ? (
                <div className="flex items-start group relative">
                    <span className="mr-2 whitespace-nowrap text-[#0078d7] font-bold">
                        PS C:\Users\rishad{currentPath.length > 0 ? `\\${currentPath.join('\\')}` : ''}&gt;
                    </span>
                    
                    <div className="relative flex-grow">
                      <div className={`relative z-0 whitespace-pre-wrap break-all font-normal text-base min-h-[1.5rem] ${inputValue ? (isTypingKnownCommand ? 'text-[#0078d7] font-bold' : 'text-terminal-text') : 'text-zinc-500'}`} style={{ wordBreak: 'break-word' }}>
                        {inputValue ? (
                          <>
                            <span>{inputValue.slice(0, cursorPos)}</span>
                            <span className="inline-block bg-[#0078d7] animate-blink w-[4px] min-w-[4px] h-[1.2em] align-text-bottom leading-none" />
                            <span>{inputValue.slice(cursorPos)}</span>
                            
                            {suggestion && suggestion.toLowerCase().startsWith(inputValue.toLowerCase()) && (
                                <span className="font-normal font-mono select-none pointer-events-none" style={{ color: '#6e7681', opacity: 0.8 }}>{suggestion.slice(inputValue.length)}</span>
                            )}
                          </>
                        ) : (
                          <>
                            {!hasTypedCommand && hintText ? (
                              <span className="font-mono select-none pointer-events-none" style={{ color: '#6e7681', opacity: 0.8 }}>
                                {hintText}
                              </span>
                            ) : null}
                            <span className={`inline-block bg-[#0078d7] animate-blink w-[4px] min-w-[4px] h-[1.2em] align-text-bottom leading-none ${!hasTypedCommand && hintText ? 'ml-[1px]' : ''}`} />
                          </>
                        )}
                      </div>
                      
                      <textarea
                          ref={inputRef}
                          value={inputValue}
                          onChange={handleInputChange}
                          onKeyDown={handleKeyDown}
                          onSelect={handleSelect}
                          className="absolute inset-0 z-10 w-full h-full bg-transparent border-none outline-none text-transparent resize-none overflow-hidden font-inherit p-0 m-0"
                          autoFocus
                          autoComplete="off"
                          spellCheck="false"
                          rows={1}
                      />
                    </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-0">
                    <span className="text-terminal-cyan">┌──(</span>
                    <span className="text-terminal-blue font-bold">rishad㉿portfolio</span>
                    <span className="text-terminal-cyan">)-[</span>
                    <span className="text-terminal-text font-bold">{getPathString()}</span>
                    <span className="text-terminal-cyan">]</span>
                  </div>

                  <div className="flex items-start group relative">
                      <span className="mr-2 whitespace-nowrap">
                          <span className="text-terminal-cyan">└─$</span>
                      </span>
                      
                      <div className="relative flex-grow">
                        
                        <div className={`relative z-0 whitespace-pre-wrap break-all font-normal text-base min-h-[1.5rem] ${inputValue ? (isTypingKnownCommand ? 'text-terminal-blue font-bold' : 'text-terminal-text') : 'text-zinc-500'}`} style={{ wordBreak: 'break-word' }}>
                          {inputValue ? (
                            <>
                              <span>{inputValue.slice(0, cursorPos)}</span>
                              <span className="inline-block bg-terminal-green animate-blink w-[4px] min-w-[4px] h-[1.2em] align-text-bottom leading-none" />
                              <span>{inputValue.slice(cursorPos)}</span>
                              
                              {suggestion && suggestion.toLowerCase().startsWith(inputValue.toLowerCase()) && (
                                  <span className="font-normal font-mono select-none pointer-events-none" style={{ color: '#6e7681', opacity: 0.8 }}>{suggestion.slice(inputValue.length)}</span>
                              )}
                            </>
                          ) : (
                            <>
                              {!hasTypedCommand && hintText ? (
                                <span className="font-mono select-none pointer-events-none" style={{ color: '#6e7681', opacity: 0.8 }}>
                                  {hintText}
                                </span>
                              ) : null}
                              <span className={`inline-block bg-terminal-green animate-blink w-[4px] min-w-[4px] h-[1.2em] align-text-bottom leading-none ${!hasTypedCommand && hintText ? 'ml-[1px]' : ''}`} />
                            </>
                          )}
                        </div>
                        
                        <textarea
                            ref={inputRef}
                            value={inputValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onSelect={handleSelect}
                            className="absolute inset-0 z-10 w-full h-full bg-transparent border-none outline-none text-transparent resize-none overflow-hidden font-inherit p-0 m-0"
                            autoFocus={!isUndercover && !isMinimized}
                            autoComplete="off"
                            spellCheck="false"
                            rows={1}
                            disabled={isProcessing || isTyping || isMinimized}
                            tabIndex={isMinimized ? -1 : 0}
                        />
                      </div>
                  </div>
                </>
              )}
            </div>
        )}

        <div className="h-16 shrink-0 w-full"></div>
      </div>

      {showScrollButton && (
        <button
            type="button"
            onClick={() => {
                scrollToBottom();
                inputRef.current?.focus({ preventScroll: true });
            }}
            className={
              isMobileEffective
                ? 'absolute bottom-14 right-4 z-40 w-7 h-7 flex items-center justify-center rounded-full bg-[#2c2c2e]/[0.92] text-[#0A84FF] border border-white/[0.14] shadow-lg backdrop-blur-xl active:scale-95 transition-transform'
                : 'absolute bottom-20 right-6 z-40 p-2 bg-terminal-dim/90 text-terminal-primary rounded-full hover:bg-terminal-dim hover:text-white transition-all border border-terminal-primary/30 shadow-[0_0_15px_rgba(74,246,38,0.2)] backdrop-blur-sm'
            }
            title="Scroll to Bottom"
            aria-label="Scroll to Bottom"
        >
            {isMobileEffective ? (
              <ArrowDown className="w-3 h-3 stroke-[2.2]" />
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            )}
        </button>
      )}

    </div>
  );
};

export default Terminal;
