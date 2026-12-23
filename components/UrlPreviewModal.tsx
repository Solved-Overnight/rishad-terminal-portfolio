import React, { useState, useEffect } from 'react';
import {
  Share2,
  Copy,
  Check,
  Globe,
  MessageSquare,
  Send,
  Code,
  Image as ImageIcon,
  ExternalLink
} from 'lucide-react';
import { useMacOSGenie } from '../utils/macosGenie';

interface UrlPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UrlPreviewModal: React.FC<UrlPreviewModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'social' | 'chat' | 'meta'>('social');
  const [copiedUrl, setCopiedUrl] = useState<'primary' | 'netlify' | 'meta' | null>(null);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const genie = useMacOSGenie({
    isOpen,
    isMinimized,
    setIsMinimized,
    dockSelector: '[data-dock-app="urlpreview"]',
    fallbackCorner: 'bottom-right',
  });

  const primaryUrl = 'https://mzrishad.is-a.dev/';
  const netlifyUrl = 'https://mzrishad.netlify.app/';
  const previewImage = '/img/url-preview-img.png';
  const title = 'Rishad Habib | AI & ML Engineer';
  const description =
    'Official interactive terminal portfolio of Rishad Habib, an AI & ML Engineer. Explore machine learning systems, computer vision models, LLM agents, and projects.';

  useEffect(() => {
    if (!isOpen) {
      setIsMaximized(false);
      setIsMinimized(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = (url: string, type: 'primary' | 'netlify' | 'meta') => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(type);
    setTimeout(() => setCopiedUrl(null), 2200);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: description,
          url: primaryUrl,
        });
      } catch {
        // User cancelled native share
      }
    } else {
      handleCopy(primaryUrl, 'primary');
    }
  };

  const metaTagsCode = `<!-- Open Graph / WhatsApp / Discord / LinkedIn / Slack -->
<meta property="og:type" content="website" />
<meta property="og:url" content="${primaryUrl}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:image" content="${primaryUrl}img/url-preview-img.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:type" content="image/png" />

<!-- Twitter / X Cards -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:url" content="${primaryUrl}" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<meta name="twitter:image" content="${primaryUrl}img/url-preview-img.png" />`;

  if (isMobile) {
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
          className="w-full h-[88dvh] rounded-t-[28px] bg-[#1c1c1e]/[0.96] backdrop-blur-3xl border-t border-white/[0.14] shadow-[0_-16px_48px_rgba(0,0,0,0.65)] text-white flex flex-col overflow-hidden select-none"
        >
          {/* iOS Sheet Grabber */}
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-9 h-1 rounded-full bg-white/30" />
          </div>

          {/* iOS Share Sheet Header */}
          <div className="px-4 pt-1 pb-3 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-[9px] bg-[#0A84FF]/20 text-[#0A84FF] flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-white truncate">{title}</div>
                <div className="text-[12px] text-[#EBEBF5]/55 truncate">mzrishad.is-a.dev</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-[15px] font-semibold text-[#0A84FF] active:opacity-55 shrink-0 cursor-pointer"
            >
              Done
            </button>
          </div>

          {/* Segmented Control */}
          <div className="px-4 pt-3 shrink-0">
            <div className="grid grid-cols-3 bg-[#767680]/[0.24] rounded-[9px] p-[2px]">
              {[
                { id: 'social' as const, label: 'Social Card' },
                { id: 'chat' as const, label: 'Messages' },
                { id: 'meta' as const, label: 'Meta Tags' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`h-7 rounded-[7px] text-[12px] font-semibold transition-colors cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-[#636366]/[0.65] text-white shadow-sm'
                      : 'text-[#EBEBF5]/65'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 pb-8 space-y-4 select-text">
            {activeTab === 'social' && (
              <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden border border-white/[0.08]">
                <div className="w-full aspect-[1.91/1] bg-[#141416] overflow-hidden">
                  {!imgError ? (
                    <img
                      src={previewImage}
                      alt="Rishad Habib Portfolio URL Preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-white/55">
                      <ImageIcon className="w-6 h-6" />
                      <span className="text-[12px]">{title}</span>
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <div className="text-[11px] text-[#EBEBF5]/50">mzrishad.is-a.dev</div>
                  <div className="text-[14px] font-semibold text-white">{title}</div>
                  <div className="text-[12px] text-[#EBEBF5]/65 line-clamp-2">{description}</div>
                </div>
              </div>
            )}

            {activeTab === 'chat' && (
              <div className="p-3.5 rounded-[14px] bg-[#141416] border border-white/[0.08] space-y-1.5">
                <div className="max-w-[88%] ml-auto bg-[#0A84FF] rounded-[16px] rounded-br-[4px] p-2 text-white space-y-1.5">
                  <div className="text-[11.5px] underline break-all px-1">{primaryUrl}</div>
                  <div className="rounded-[10px] overflow-hidden bg-[#2c2c2e]">
                    {!imgError && (
                      <img
                        src={previewImage}
                        alt="Messages link preview"
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[1.91/1] object-cover"
                        onError={() => setImgError(true)}
                      />
                    )}
                    <div className="p-2.5 space-y-0.5">
                      <div className="text-[12.5px] font-semibold text-white">{title}</div>
                      <div className="text-[11px] text-[#EBEBF5]/65 line-clamp-2">{description}</div>
                    </div>
                  </div>
                </div>
                <div className="text-[10.5px] text-[#EBEBF5]/45 text-right pr-1">Delivered</div>
              </div>
            )}

            {activeTab === 'meta' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#EBEBF5]/55">Open Graph &amp; Twitter Cards</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(metaTagsCode, 'meta')}
                    className="text-[13px] font-medium text-[#0A84FF] cursor-pointer"
                  >
                    {copiedUrl === 'meta' ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
                <div className="rounded-[14px] bg-[#141416] border border-white/[0.08] p-3 font-mono text-[11px] text-white/80 overflow-x-auto">
                  <pre><code>{metaTagsCode}</code></pre>
                </div>
              </div>
            )}

            {/* Grouped Inset Domain Rows */}
            <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-[#EBEBF5]/50">Primary Domain</div>
                  <div className="text-[12.5px] font-mono text-white truncate">{primaryUrl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(primaryUrl, 'primary')}
                  className="h-8 px-3 rounded-[8px] bg-[#0A84FF]/20 text-[#0A84FF] text-[12px] font-semibold shrink-0 cursor-pointer"
                >
                  {copiedUrl === 'primary' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-[#EBEBF5]/50">Netlify Mirror</div>
                  <div className="text-[12.5px] font-mono text-white truncate">{netlifyUrl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(netlifyUrl, 'netlify')}
                  className="h-8 px-3 rounded-[8px] bg-[#0A84FF]/20 text-[#0A84FF] text-[12px] font-semibold shrink-0 cursor-pointer"
                >
                  {copiedUrl === 'netlify' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* iOS Share Apps Row */}
            <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] p-3.5">
              <div className="grid grid-cols-4 gap-2 text-center">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${description}\n${primaryUrl}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1.5 active:opacity-70"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#30D158] flex items-center justify-center text-white">
                    <MessageSquare className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] text-[#EBEBF5]/75">WhatsApp</span>
                </a>

                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} — ${description}`)}&url=${encodeURIComponent(primaryUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1.5 active:opacity-70"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#141416] flex items-center justify-center text-white border border-white/[0.12]">
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </div>
                  <span className="text-[11px] text-[#EBEBF5]/75">X</span>
                </a>

                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(primaryUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1.5 active:opacity-70"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#0A84FF] flex items-center justify-center text-white">
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                    </svg>
                  </div>
                  <span className="text-[11px] text-[#EBEBF5]/75">LinkedIn</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(primaryUrl)}&text=${encodeURIComponent(title)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1.5 active:opacity-70"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#32ADE6] flex items-center justify-center text-white">
                    <Send className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] text-[#EBEBF5]/75">Telegram</span>
                </a>
              </div>
            </div>

            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full h-11 rounded-[13px] bg-[#0A84FF] active:bg-[#0070E0] text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share via iOS Sheet</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!genie.shouldRenderWindow) {
    return (
      <div
        onClick={() => genie.triggerRestore()}
        className="fixed bottom-4 right-4 z-50 rounded-[10px] px-3.5 py-2 shadow-[0_14px_36px_rgba(0,0,0,0.45)] border border-white/[0.16] bg-[#242427]/[0.92] text-white/90 hover:bg-[#2c2c30] backdrop-blur-2xl flex items-center gap-2 text-[12px] font-medium cursor-default transition-colors animate-fadeIn"
        title="Restore Web Preview"
      >
        <Globe className="w-4 h-4 text-[#0a84ff]" />
        <span>Web Preview</span>
      </div>
    );
  }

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
        className={`relative border border-white/[0.16] shadow-[0_28px_80px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden flex flex-col font-sans text-white rounded-[12px] select-none ${
          genie.phase === 'idle'
            ? 'bg-[#1c1c1e]/[0.92] backdrop-blur-3xl transition-[width,height,box-shadow] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
            : 'bg-[#1c1c1e]/[0.96]'
        } ${genie.genieClassName} ${
          isMaximized
            ? 'w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2.5rem)] h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2.5rem)]'
            : 'w-[min(672px,calc(100vw-1.5rem))] h-[min(680px,86vh)]'
        }`}
      >
        {/* macOS Unified Titlebar */}
        <div
          onDoubleClick={() => setIsMaximized((prev) => !prev)}
          className="h-11 px-3.5 bg-[#2a2a2d]/[0.92] border-b border-white/[0.08] flex items-center justify-between flex-shrink-0 relative"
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

          {/* Centered Window Title */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[12.5px] font-medium text-white/85 tracking-[-0.01em] pointer-events-none truncate max-w-[60%]">
            <Globe className="w-3.5 h-3.5 text-[#0a84ff] shrink-0" />
            <span className="truncate">Web Preview — mzrishad.is-a.dev</span>
          </div>

          {/* Right Native Share Action */}
          <div className="flex items-center gap-1.5 z-10">
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                onClick={handleNativeShare}
                className="h-6 px-2.5 rounded-[6px] bg-white/[0.08] hover:bg-white/[0.14] text-white/85 hover:text-white text-[11.5px] font-medium flex items-center gap-1.5 transition-colors cursor-default whitespace-nowrap"
                title="Share via system sheet"
              >
                <Share2 className="w-3 h-3" />
                <span className="hidden sm:inline">Share</span>
              </button>
            )}
          </div>
        </div>

        {/* macOS Segmented Toolbar */}
        <div className="px-4 py-2.5 bg-[#232326]/75 border-b border-white/[0.08] flex items-center justify-center flex-shrink-0 overflow-x-auto scrollbar-hide">
          <div className="inline-flex items-center p-0.5 rounded-[8px] bg-white/[0.07] border border-white/[0.06]">
            <button
              onClick={() => setActiveTab('social')}
              className={`px-3 py-1 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-default ${
                activeTab === 'social'
                  ? 'bg-[#3a3a3f] text-white shadow-sm'
                  : 'text-white/60 hover:text-white/90'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Social Card</span>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-3 py-1 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-default ${
                activeTab === 'chat'
                  ? 'bg-[#3a3a3f] text-white shadow-sm'
                  : 'text-white/60 hover:text-white/90'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Messages</span>
            </button>
            <button
              onClick={() => setActiveTab('meta')}
              className={`px-3 py-1 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-default ${
                activeTab === 'meta'
                  ? 'bg-[#3a3a3f] text-white shadow-sm'
                  : 'text-white/60 hover:text-white/90'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Meta Tags</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1 select-text">
          {/* Tab 1: Social Card */}
          {activeTab === 'social' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11.5px] text-white/50">
                <span>Link preview on X, LinkedIn, Discord, and Slack</span>
                <span className="tabular-nums text-white/45">1200 × 630</span>
              </div>

              <div className="rounded-[10px] border border-white/[0.1] bg-[#252528]/80 overflow-hidden shadow-lg">
                <div className="relative w-full aspect-[1.91/1] bg-[#141416] overflow-hidden border-b border-white/[0.08]">
                  {!imgError ? (
                    <img
                      src={previewImage}
                      alt="Rishad Habib Portfolio URL Preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1f2430] to-[#14161c] text-white/60">
                      <ImageIcon className="w-8 h-8 text-white/40" />
                      <span className="text-[12px] font-medium">{title}</span>
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-1">
                  <div className="text-[11.5px] text-white/50 flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-white/45" />
                    <span>mzrishad.is-a.dev</span>
                  </div>
                  <h3 className="text-[15px] font-semibold text-white tracking-[-0.01em] leading-snug">
                    {title}
                  </h3>
                  <p className="text-[12.5px] text-white/65 line-clamp-2 leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Messages Preview */}
          {activeTab === 'chat' && (
            <div className="space-y-2.5">
              <div className="text-[11.5px] text-white/50">
                Rich link preview when shared in Messages, WhatsApp, or Telegram
              </div>

              <div className="p-4 bg-[#141416]/90 rounded-[10px] border border-white/[0.08] space-y-2">
                <div className="max-w-md ml-auto bg-[#0a84ff] rounded-[16px] rounded-br-[4px] p-2.5 shadow-md text-white space-y-2">
                  <div className="text-[12px] text-white/95 break-all underline decoration-white/50 px-1">
                    {primaryUrl}
                  </div>
                  <div className="rounded-[10px] overflow-hidden bg-[#1e1e22] border border-black/15">
                    {!imgError ? (
                      <img
                        src={previewImage}
                        alt="Messages link preview"
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[1.91/1] object-cover"
                        onError={() => setImgError(true)}
                      />
                    ) : (
                      <div className="w-full aspect-[1.91/1] flex items-center justify-center bg-[#252529] text-white/50 text-xs">
                        {title}
                      </div>
                    )}
                    <div className="p-2.5 space-y-1">
                      <div className="text-[12.5px] font-semibold text-white leading-tight">
                        {title}
                      </div>
                      <div className="text-[11.5px] text-white/65 line-clamp-2 leading-normal">
                        {description}
                      </div>
                      <div className="text-[10.5px] text-white/45 pt-0.5">
                        mzrishad.is-a.dev
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-[10.5px] text-white/40 text-right pr-1">
                  Delivered
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Meta Tags Inspector */}
          {activeTab === 'meta' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11.5px] text-white/50">
                <span>Open Graph & Twitter Card HTML tags</span>
                <button
                  onClick={() => handleCopy(metaTagsCode, 'meta')}
                  className="px-2.5 py-1 rounded-[6px] bg-white/[0.08] hover:bg-white/[0.14] text-white/85 text-[11.5px] font-medium transition-colors flex items-center gap-1.5 cursor-default"
                >
                  {copiedUrl === 'meta' ? (
                    <Check className="w-3.5 h-3.5 text-[#30d158]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedUrl === 'meta' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="bg-[#121214] border border-white/[0.08] rounded-[10px] p-3.5 font-mono text-[11.5px] text-white/80 overflow-x-auto leading-relaxed">
                <pre>
                  <code>{metaTagsCode}</code>
                </pre>
              </div>
            </div>
          )}

          {/* Quick Copy & Share Section */}
          <div className="pt-3 border-t border-white/[0.08] space-y-3">
            <div className="text-[11.5px] font-medium text-white/55">
              Share Links
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between p-2.5 bg-white/[0.04] border border-white/[0.08] rounded-[9px]">
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="text-[10.5px] text-white/45 font-medium">Primary Domain</span>
                  <span className="text-[12px] font-mono text-white/90 truncate">{primaryUrl}</span>
                </div>
                <button
                  onClick={() => handleCopy(primaryUrl, 'primary')}
                  className="p-1.5 rounded-[6px] bg-white/[0.08] hover:bg-[#0a84ff] text-white/85 hover:text-white transition-colors flex-shrink-0 cursor-default"
                  title="Copy Primary URL"
                >
                  {copiedUrl === 'primary' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-white/[0.04] border border-white/[0.08] rounded-[9px]">
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="text-[10.5px] text-white/45 font-medium">Netlify Mirror</span>
                  <span className="text-[12px] font-mono text-white/90 truncate">{netlifyUrl}</span>
                </div>
                <button
                  onClick={() => handleCopy(netlifyUrl, 'netlify')}
                  className="p-1.5 rounded-[6px] bg-white/[0.08] hover:bg-[#0a84ff] text-white/85 hover:text-white transition-colors flex-shrink-0 cursor-default"
                  title="Copy Netlify URL"
                >
                  {copiedUrl === 'netlify' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${description}\n${primaryUrl}`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-[7px] text-[12px] font-medium text-white/85 hover:text-white transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#30d158]" />
                <span>WhatsApp</span>
                <ExternalLink className="w-3 h-3 opacity-45" />
              </a>

              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} — ${description}`)}&url=${encodeURIComponent(primaryUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-[7px] text-[12px] font-medium text-white/85 hover:text-white transition-colors whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5 text-white/80" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>X</span>
                <ExternalLink className="w-3 h-3 opacity-45" />
              </a>

              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(primaryUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-[7px] text-[12px] font-medium text-white/85 hover:text-white transition-colors whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5 text-[#0a84ff]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3 opacity-45" />
              </a>

              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(primaryUrl)}&text=${encodeURIComponent(title)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-[7px] text-[12px] font-medium text-white/85 hover:text-white transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5 text-[#5ac8fa]" />
                <span>Telegram</span>
                <ExternalLink className="w-3 h-3 opacity-45" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom macOS Bar */}
        <div className="h-11 px-4 bg-[#242427]/[0.92] border-t border-white/[0.08] flex items-center justify-between text-[12px] flex-shrink-0">
          <span className="text-white/45 text-[11.5px]">
            Open Graph metadata verified for mzrishad.is-a.dev
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1 rounded-[7px] bg-[#0a84ff] hover:bg-[#0071e3] text-white font-medium text-[12px] transition-colors cursor-default"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default UrlPreviewModal;
