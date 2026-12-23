import React, { useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import {
  Folder,
  Home,
  Clock,
  Star,
  Globe,
  Trash2,
  HardDrive,
  Search,
  LayoutGrid,
  List,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  Copy,
  Check,
  Terminal as TerminalIcon,
  Share2,
  BookOpen,
  ZoomIn,
  ZoomOut,
  FileCode,
  ArrowUpDown,
} from 'lucide-react';
import { BlogPost } from '../types';
import { fetchAllBlogs, findBlog } from '../utils/blogUtils';
import { useTheme } from '../contexts/ThemeContext';
import { useMacOSGenie } from '../utils/macosGenie';

interface BlogModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBlogId?: string | null;
  onOpenInTerminal?: (cmd: string) => void;
}

const FINDER_TAG_COLORS = [
  '#0a84ff',
  '#30d158',
  '#ff9f0a',
  '#bf5af2',
  '#ff375f',
  '#5ac8fa',
];

export const BlogModal: React.FC<BlogModalProps> = ({
  isOpen,
  onClose,
  selectedBlogId,
  onOpenInTerminal,
}) => {
  const { currentTheme } = useTheme();
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeBlog, setActiveBlog] = useState<BlogPost | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [copiedCmd, setCopiedCmd] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [sidebarSection, setSidebarSection] = useState<'home' | 'recent' | 'starred' | 'all' | string>('home');
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  const genie = useMacOSGenie({
    isOpen,
    isMinimized,
    setIsMinimized,
    dockSelector: '[data-dock-app="blogs"]',
    fallbackCorner: 'bottom-left',
  });

  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'title-asc' | 'readTime-asc'>('date-desc');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [hoveredBlog, setHoveredBlog] = useState<BlogPost | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetchAllBlogs().then((data) => {
        setBlogs(data);
        setLoading(false);

        if (selectedBlogId) {
          const found = findBlog(data, selectedBlogId);
          if (found) setActiveBlog(found);
        }
      });
    } else {
      setActiveBlog(null);
      setSearchQuery('');
      setSelectedTag('All');
      setSidebarSection('home');
      setSortBy('date-desc');
      setIsMaximized(false);
      setIsMinimized(false);
      setZoomLevel(100);
    }
  }, [isOpen, selectedBlogId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeBlog) {
          setActiveBlog(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeBlog, onClose]);

  if (!isOpen) return null;

  const allTags = ['All', ...Array.from(new Set(blogs.flatMap((b) => b.tags || [])))];

  const filteredBlogs = blogs.filter((b) => {
    if (sidebarSection !== 'home' && sidebarSection !== 'all' && sidebarSection !== 'recent' && sidebarSection !== 'starred') {
      if (!b.tags?.includes(sidebarSection)) return false;
    }

    const matchesTag = selectedTag === 'All' || (b.tags && b.tags.includes(selectedTag));
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      searchQuery === '' ||
      b.title.toLowerCase().includes(q) ||
      b.summary.toLowerCase().includes(q) ||
      b.filename.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q);

    return matchesTag && matchesQuery;
  });

  const sortedBlogs = [...filteredBlogs].sort((a, b) => {
    if (sortBy === 'date-desc') return new Date(b.date).getTime() - new Date(a.date).getTime();
    if (sortBy === 'date-asc') return new Date(a.date).getTime() - new Date(b.date).getTime();
    if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
    if (sortBy === 'readTime-asc') {
      const parseReadTime = (t: string) => parseInt(t.replace(/\D/g, ''), 10) || 0;
      return parseReadTime(a.readTime) - parseReadTime(b.readTime);
    }
    return 0;
  });

  const handleCopyCmd = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  const handleShareArticle = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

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
          className="w-full h-[92dvh] rounded-t-[28px] bg-[#1c1c1e]/[0.96] backdrop-blur-3xl border-t border-white/[0.14] shadow-[0_-16px_48px_rgba(0,0,0,0.65)] text-white flex flex-col overflow-hidden select-none"
        >
          {/* iOS Sheet Grabber */}
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-9 h-1 rounded-full bg-white/30" />
          </div>

          {activeBlog ? (
            <>
              {/* iOS Article Reader Navigation Bar */}
              <div className="h-11 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0 relative">
                <button
                  type="button"
                  onClick={() => setActiveBlog(null)}
                  className="flex items-center gap-0.5 text-[15px] font-medium text-[#0A84FF] active:opacity-55 cursor-pointer z-10"
                >
                  <ChevronLeft className="w-4 h-4 -ml-1 stroke-[2.2]" />
                  <span>Files</span>
                </button>

                <span className="absolute left-1/2 -translate-x-1/2 text-[14px] font-semibold text-white truncate max-w-[46%] pointer-events-none">
                  {activeBlog.filename}
                </span>

                <div className="flex items-center gap-2 z-10">
                  <button
                    type="button"
                    onClick={handleShareArticle}
                    className="w-8 h-8 rounded-full bg-[#2c2c2e] flex items-center justify-center text-[#0A84FF] active:opacity-60 cursor-pointer"
                    title="Copy Link"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Share2 className="w-3.5 h-3.5" />}
                  </button>
                  {onOpenInTerminal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenInTerminal(`blogs ${activeBlog.filename}`);
                      }}
                      className="w-8 h-8 rounded-full bg-[#0A84FF] flex items-center justify-center text-white active:opacity-80 cursor-pointer"
                      title="Open in Terminal"
                    >
                      <TerminalIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* iOS Reader Content */}
              <div className="flex-1 overflow-y-auto p-4 pb-8 select-text bg-[#141416]">
                <article className="space-y-4">
                  <header className="space-y-2.5 border-b border-white/[0.08] pb-4">
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#EBEBF5]/55">
                      <span>{activeBlog.author}</span>
                      <span>·</span>
                      <span>{activeBlog.date}</span>
                      <span>·</span>
                      <span>{activeBlog.readTime}</span>
                    </div>
                    <h1 className="text-[21px] font-semibold tracking-tight leading-snug text-white">
                      {activeBlog.title}
                    </h1>
                    <p className="text-[13.5px] leading-relaxed p-3 rounded-[12px] bg-[#2c2c2e]/[0.85] text-white/80">
                      {activeBlog.summary}
                    </p>
                  </header>

                  {activeBlog.image && (
                    <div className="rounded-[12px] overflow-hidden border border-white/[0.08]">
                      <img
                        src={activeBlog.image}
                        alt={activeBlog.title}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-video object-cover block"
                      />
                    </div>
                  )}

                  <div className="text-[14.5px] leading-relaxed text-white/90">
                    <Markdown
                      components={{
                        h1: ({ children }) => (
                          <h1 className="text-[19px] font-semibold mt-6 mb-2.5 pb-1.5 border-b border-white/[0.08]">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="text-[17px] font-semibold mt-5 mb-2">{children}</h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="text-[15px] font-semibold mt-4 mb-1.5">{children}</h3>
                        ),
                        p: ({ children }) => <div className="mb-3.5 leading-relaxed">{children}</div>,
                        ul: ({ children }) => (
                          <ul className="list-disc list-inside space-y-1.5 my-3 pl-1">{children}</ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal list-inside space-y-1.5 my-3 pl-1 tabular-nums">{children}</ol>
                        ),
                        blockquote: ({ children }) => (
                          <blockquote className="p-3 my-3 rounded-[10px] bg-[#2c2c2e] text-[13px] italic text-white/80">
                            {children}
                          </blockquote>
                        ),
                        pre: ({ children }) => (
                          <div className="rounded-[10px] bg-[#1c1c1e] border border-white/[0.08] p-3 my-3 overflow-x-auto text-[12px] font-mono text-[#5ac8fa]">
                            <pre><code>{children}</code></pre>
                          </div>
                        ),
                        code: ({ inline, children }: { inline?: boolean; children?: React.ReactNode }) =>
                          inline ? (
                            <code className="font-mono text-[12px] px-1.5 py-0.5 rounded-[5px] bg-white/[0.09] text-[#5ac8fa]">
                              {children}
                            </code>
                          ) : (
                            <code>{children}</code>
                          ),
                        img: ({ src, alt }) => (
                          <img
                            src={src}
                            alt={alt || ''}
                            referrerPolicy="no-referrer"
                            className="w-full rounded-[10px] my-3 object-cover"
                          />
                        ),
                      }}
                    >
                      {activeBlog.content || ''}
                    </Markdown>
                  </div>
                </article>
              </div>
            </>
          ) : (
            <>
              {/* iOS Files Navigation Header */}
              <div className="h-11 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0 relative">
                <div className="flex items-center gap-1 bg-[#767680]/[0.24] rounded-[8px] p-[2px] z-10">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1 rounded-[6px] transition-colors cursor-pointer ${
                      viewMode === 'list' ? 'bg-[#636366]/[0.65] text-white' : 'text-[#EBEBF5]/60'
                    }`}
                    aria-label="List view"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1 rounded-[6px] transition-colors cursor-pointer ${
                      viewMode === 'grid' ? 'bg-[#636366]/[0.65] text-white' : 'text-[#EBEBF5]/60'
                    }`}
                    aria-label="Grid view"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h2 className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold tracking-tight text-white pointer-events-none">
                  Files &amp; Blogs
                </h2>

                <button
                  type="button"
                  onClick={onClose}
                  className="text-[15px] font-semibold text-[#0A84FF] active:opacity-55 cursor-pointer z-10"
                >
                  Done
                </button>
              </div>

              {/* Search + Tag Pills */}
              <div className="px-4 pt-3 pb-2 space-y-2.5 border-b border-white/[0.08] shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#EBEBF5]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search articles"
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

                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
                  {allTags.map((tag) => {
                    const active = selectedTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(tag)}
                        className={`h-7 px-3 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#0A84FF] text-white'
                            : 'bg-[#2c2c2e] text-[#EBEBF5]/70'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* iOS File List / Grid */}
              <div className="flex-1 overflow-y-auto p-4 pb-8">
                {loading ? (
                  <div className="py-16 text-center space-y-2 text-[#EBEBF5]/55">
                    <FileCode className="w-7 h-7 mx-auto opacity-60" />
                    <p className="text-[13px]">Loading files...</p>
                  </div>
                ) : sortedBlogs.length === 0 ? (
                  <div className="py-16 text-center space-y-3 text-[#EBEBF5]/55">
                    <p className="text-[14px]">No matching files</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedTag('All');
                        setSidebarSection('home');
                      }}
                      className="h-8 px-4 rounded-full bg-[#0A84FF] text-white text-[13px] font-medium cursor-pointer"
                    >
                      Show All
                    </button>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 gap-3">
                    {sortedBlogs.map((blog) => (
                      <button
                        key={blog.id}
                        type="button"
                        onClick={() => setActiveBlog(blog)}
                        className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden text-left border border-white/[0.06] active:opacity-80 transition-opacity flex flex-col cursor-pointer"
                      >
                        <div className="w-full aspect-video bg-[#141416] overflow-hidden">
                          {blog.image ? (
                            <img
                              src={blog.image}
                              alt={blog.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0A84FF]/80 to-[#5E5CE6]/80">
                              <BookOpen className="w-5 h-5 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                          <div className="text-[13px] font-semibold text-white line-clamp-2 leading-snug">
                            {blog.title}
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[#EBEBF5]/50 pt-1">
                            <span className="truncate">{blog.date}</span>
                            <span className="text-[#0A84FF] shrink-0">{blog.readTime}</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08]">
                    {sortedBlogs.map((blog) => (
                      <button
                        key={blog.id}
                        type="button"
                        onClick={() => setActiveBlog(blog)}
                        className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left active:bg-white/[0.08] transition-colors cursor-pointer"
                      >
                        {blog.image ? (
                          <img
                            src={blog.image}
                            alt={blog.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-[8px] object-cover shrink-0 bg-[#141416]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-[8px] bg-[#0A84FF]/20 text-[#0A84FF] flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-[14px] font-medium text-white truncate">
                            {blog.title}
                          </div>
                          <div className="text-[11.5px] text-[#EBEBF5]/55 truncate">
                            {blog.filename} · {blog.readTime}
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-[#EBEBF5]/35 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const isLight = currentTheme.isDark === false;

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
    ? 'bg-white border-black/[0.08] hover:border-black/[0.18]'
    : 'bg-white/[0.045] border-white/[0.09] hover:border-white/[0.2]';
  const dividerClass = isLight ? 'border-black/[0.08]' : 'border-white/[0.08]';
  const mutedText = isLight ? 'text-[#6e6e73]' : 'text-white/50';
  const inputSurface = isLight
    ? 'bg-black/[0.05] border-black/[0.08] text-[#1d1d1f] placeholder-[#8e8e93]'
    : 'bg-white/[0.07] border-white/[0.1] text-white placeholder-white/40';

  if (!genie.shouldRenderWindow) {
    return (
      <div
        onClick={() => genie.triggerRestore()}
        className={`fixed bottom-4 left-4 z-50 rounded-[10px] px-3.5 py-2 shadow-[0_14px_36px_rgba(0,0,0,0.45)] border backdrop-blur-2xl flex items-center gap-2 text-[12px] font-medium cursor-default transition-colors animate-fadeIn ${
          isLight
            ? 'bg-[#f5f5f7]/[0.92] border-black/[0.12] text-[#1d1d1f] hover:bg-white'
            : 'bg-[#242427]/[0.92] border-white/[0.16] text-white/90 hover:bg-[#2c2c30]'
        }`}
        title="Restore Finder window"
      >
        <Folder className="w-4 h-4 text-[#0a84ff] fill-[#0a84ff]/80" />
        <span>{activeBlog ? activeBlog.filename : 'Finder — Articles'}</span>
      </div>
    );
  }

  const renderTrafficLights = (onRedClick: () => void) => (
    <div className="flex items-center gap-2 group/traffic z-10 shrink-0">
      <button
        onClick={onRedClick}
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
  );

  /* ==================================================================== */
  /* 1. MACOS PREVIEW / DOCUMENT READER VIEW                              */
  /* ==================================================================== */
  if (activeBlog) {
    const wordCount = activeBlog.content.split(/\s+/).filter(Boolean).length;

    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center transition-[background-color,backdrop-filter] duration-300 ${
          genie.phase === 'minimizing' ? 'bg-transparent backdrop-blur-none pointer-events-none' : 'bg-black/25 backdrop-blur-[2px]'
        }`}
        onClick={() => setActiveBlog(null)}
      >
        <div
          ref={genie.windowRef}
          onClick={(e) => e.stopPropagation()}
          onAnimationEnd={genie.handleAnimationEnd}
          style={genie.phase !== 'idle' ? { willChange: 'transform, clip-path, opacity', transition: 'none' } : undefined}
          className={`${genie.phase === 'idle' ? 'backdrop-blur-3xl transition-[width,height,box-shadow] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]' : ''} border shadow-[0_28px_80px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col overflow-hidden rounded-[12px] select-none font-sans ${windowSurface} ${genie.genieClassName} ${
            isMaximized
              ? 'w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2.5rem)] h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2.5rem)]'
              : 'w-[min(1024px,calc(100vw-1rem))] sm:w-[min(1024px,calc(100vw-2rem))] h-[min(860px,90vh)]'
          }`}
        >
          {/* macOS Preview Unified Titlebar */}
          <div
            onDoubleClick={() => setIsMaximized((prev) => !prev)}
            className={`h-12 px-3.5 border-b flex items-center justify-between gap-3 flex-shrink-0 relative ${toolbarSurface}`}
          >
            {/* Left: Traffic Lights + Back to Finder */}
            <div className="flex items-center gap-3 z-10">
              {renderTrafficLights(() => setActiveBlog(null))}
              <button
                onClick={() => setActiveBlog(null)}
                className={`h-7 px-2 rounded-[6px] flex items-center gap-1 text-[12px] font-medium transition-colors cursor-default ${
                  isLight
                    ? 'hover:bg-black/[0.06] text-[#1d1d1f]/80'
                    : 'hover:bg-white/[0.08] text-white/80 hover:text-white'
                }`}
                title="Back to Finder"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Finder</span>
              </button>
            </div>

            {/* Centered Filename */}
            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[12.5px] font-medium pointer-events-none truncate max-w-[42%] sm:max-w-[46%]">
              <BookOpen className="w-3.5 h-3.5 text-[#0a84ff] shrink-0" />
              <span className="truncate">{activeBlog.filename}</span>
            </div>

            {/* Right: Zoom Controls + Copy + Terminal */}
            <div className="flex items-center gap-1.5 z-10">
              <div
                className={`hidden sm:flex items-center rounded-[7px] p-0.5 border ${
                  isLight ? 'bg-black/[0.04] border-black/[0.08]' : 'bg-white/[0.06] border-white/[0.08]'
                }`}
              >
                <button
                  onClick={() => setZoomLevel((prev) => Math.max(70, prev - 10))}
                  className={`p-1 rounded-[5px] transition-colors cursor-default ${
                    isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
                  }`}
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className={`px-2 text-[11px] font-medium tabular-nums ${mutedText}`}>
                  {zoomLevel}%
                </span>
                <button
                  onClick={() => setZoomLevel((prev) => Math.min(150, prev + 10))}
                  className={`p-1 rounded-[5px] transition-colors cursor-default ${
                    isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
                  }`}
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={() => handleCopyCmd(`blogs ${activeBlog.filename}`)}
                className={`h-7 px-2.5 rounded-[6px] border text-[11.5px] font-medium flex items-center gap-1.5 transition-colors cursor-default ${
                  isLight
                    ? 'bg-white border-black/[0.1] hover:bg-black/[0.03]'
                    : 'bg-white/[0.07] border-white/[0.1] hover:bg-white/[0.12]'
                }`}
                title="Copy terminal command"
              >
                {copiedCmd ? <Check className="w-3.5 h-3.5 text-[#30d158]" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{copiedCmd ? 'Copied' : 'Copy Cmd'}</span>
              </button>

              {onOpenInTerminal && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenInTerminal(`blogs ${activeBlog.filename}`);
                  }}
                  className="h-7 px-2.5 rounded-[6px] bg-[#0a84ff] hover:bg-[#0071e3] text-white text-[11.5px] font-medium flex items-center gap-1.5 transition-colors cursor-default"
                  title="Open in Terminal"
                >
                  <TerminalIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open in Terminal</span>
                </button>
              )}
            </div>
          </div>

          {/* Document Canvas */}
          <div
            className={`flex-1 p-3 sm:p-8 overflow-y-auto overflow-x-hidden select-text ${
              isLight ? 'bg-[#ededf0]' : 'bg-[#141416]'
            }`}
          >
            <article
              className={`mx-auto max-w-3xl rounded-[10px] border shadow-xl p-5 sm:p-10 transition-all duration-200 ${
                isLight ? 'bg-white border-black/[0.08] text-[#1d1d1f]' : 'bg-[#1c1c1e] border-white/[0.08] text-white/90'
              }`}
              style={{ zoom: `${zoomLevel}%` }}
            >
              {/* Clean Editorial Header */}
              <header className={`border-b pb-6 mb-6 space-y-3 ${dividerClass}`}>
                <div className={`flex flex-wrap items-center gap-2 text-[12px] ${mutedText}`}>
                  <span>{activeBlog.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeBlog.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeBlog.readTime} read</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{wordCount} words</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] leading-tight">
                  {activeBlog.title}
                </h1>

                <p
                  className={`text-[14px] leading-relaxed p-3.5 rounded-[8px] border ${
                    isLight ? 'bg-[#f5f5f7] border-black/[0.06] text-[#3a3a3c]' : 'bg-white/[0.04] border-white/[0.07] text-white/75'
                  }`}
                >
                  {activeBlog.summary}
                </p>

                {activeBlog.tags && activeBlog.tags.length > 0 && (
                  <div className={`flex flex-wrap gap-3 pt-1 text-[11.5px] ${mutedText}`}>
                    {activeBlog.tags.map((t) => (
                      <span key={t}>#{t}</span>
                    ))}
                  </div>
                )}
              </header>

              {/* Featured Cover Image */}
              {activeBlog.image && (
                <div className={`mb-6 rounded-[10px] overflow-hidden border ${dividerClass}`}>
                  <img
                    src={activeBlog.image}
                    alt={activeBlog.title}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-cover block"
                  />
                </div>
              )}

              {/* Markdown Body */}
              <div className="text-[15px] leading-relaxed">
                <Markdown
                  components={{
                    h1: ({ children }) => (
                      <h1 className={`text-xl sm:text-2xl font-semibold tracking-[-0.015em] mt-7 mb-3 pb-2 border-b ${dividerClass}`}>
                        {children}
                      </h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.01em] mt-6 mb-2.5">
                        {children}
                      </h2>
                    ),
                    h3: ({ children }) => (
                      <h3 className="text-base font-semibold mt-5 mb-2">
                        {children}
                      </h3>
                    ),
                    p: ({ children }) => (
                      <div className="mb-4 leading-relaxed opacity-90">{children}</div>
                    ),
                    ul: ({ children }) => (
                      <ul className="list-disc list-inside space-y-1.5 my-3 pl-2 opacity-90">{children}</ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="list-decimal list-inside space-y-1.5 my-3 pl-2 opacity-90 tabular-nums">{children}</ol>
                    ),
                    blockquote: ({ children }) => (
                      <blockquote
                        className={`p-3.5 my-4 rounded-[8px] border text-[13.5px] italic ${
                          isLight ? 'bg-[#f5f5f7] border-black/[0.08] text-[#3a3a3c]' : 'bg-white/[0.04] border-white/[0.08] text-white/75'
                        }`}
                      >
                        {children}
                      </blockquote>
                    ),
                    pre: ({ children }) => (
                      <div
                        className={`border rounded-[8px] p-4 my-4 overflow-x-auto text-[12.5px] font-mono leading-relaxed ${
                          isLight ? 'bg-[#f5f5f7] border-black/[0.08] text-[#1d1d1f]' : 'bg-[#121214] border-white/[0.08] text-[#7cc4ff]'
                        }`}
                      >
                        <pre><code>{children}</code></pre>
                      </div>
                    ),
                    code: ({ inline, children }: { inline?: boolean; children?: React.ReactNode }) => {
                      if (inline) {
                        return (
                          <code
                            className={`font-mono text-[12.5px] px-1.5 py-0.5 rounded-[5px] ${
                              isLight ? 'bg-black/[0.06] text-[#0066cc]' : 'bg-white/[0.09] text-[#5ac8fa]'
                            }`}
                          >
                            {children}
                          </code>
                        );
                      }
                      return <code>{children}</code>;
                    },
                    hr: () => <hr className={`my-6 ${dividerClass}`} />,
                    img: ({ src, alt }) => (
                      <img
                        src={src}
                        alt={alt || ''}
                        referrerPolicy="no-referrer"
                        className={`w-full rounded-[8px] border my-4 object-cover ${dividerClass}`}
                      />
                    ),
                  }}
                >
                  {activeBlog.content || ''}
                </Markdown>
              </div>
            </article>
          </div>

          {/* Reader Bottom Bar */}
          <div className={`h-9 px-4 border-t flex items-center justify-between text-[11.5px] flex-shrink-0 ${toolbarSurface} ${mutedText}`}>
            <span className="tabular-nums">UTF-8 · {wordCount} words</span>
            <div className="flex items-center gap-4">
              <button
                onClick={handleShareArticle}
                className="hover:text-[#0a84ff] transition-colors flex items-center gap-1 cursor-default"
              >
                <Share2 className="w-3 h-3" />
                <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
              </button>
              <button
                onClick={() => setActiveBlog(null)}
                className="text-[#0a84ff] hover:underline font-medium flex items-center gap-1 cursor-default"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>All Articles</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ==================================================================== */
  /* 2. MACOS FINDER MAIN WINDOW                                          */
  /* ==================================================================== */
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
        className={`${genie.phase === 'idle' ? 'backdrop-blur-3xl transition-[width,height,box-shadow] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]' : ''} border shadow-[0_28px_80px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col overflow-hidden rounded-[12px] select-none font-sans ${windowSurface} ${genie.genieClassName} ${
          isMaximized
            ? 'w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2.5rem)] h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2.5rem)]'
            : 'w-[min(1152px,calc(100vw-1rem))] sm:w-[min(1152px,calc(100vw-2rem))] h-[min(820px,90vh)]'
        }`}
      >
        <div className="flex-1 flex overflow-hidden relative">
          {/* Mobile Backdrop */}
          {mobileSidebarOpen && (
            <div
              className="md:hidden absolute inset-0 bg-black/45 z-30 animate-fadeIn"
              onClick={() => setMobileSidebarOpen(false)}
            />
          )}

          {/* LEFT FINDER SIDEBAR */}
          <aside
            className={`border-r flex flex-col flex-shrink-0 select-none transition-all duration-200 ${sidebarSurface} ${
              mobileSidebarOpen
                ? 'absolute inset-y-0 left-0 z-40 w-60 shadow-2xl flex'
                : 'hidden md:flex w-56'
            }`}
          >
            {/* Sidebar Top: Traffic Lights */}
            <div className="h-12 px-4 flex items-center justify-between flex-shrink-0">
              {renderTrafficLights(onClose)}
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className={`md:hidden p-1 rounded hover:bg-white/10 ${mutedText}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sidebar Groups */}
            <div className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-4 text-[12.5px] custom-scrollbar">
              {/* Favorites */}
              <div>
                <div className={`px-2.5 mb-1 text-[11px] font-semibold ${mutedText}`}>
                  Favorites
                </div>
                <div className="space-y-0.5">
                  {[
                    { id: 'home', label: 'Documents', icon: <Home className="w-4 h-4 text-[#0a84ff]" /> },
                    { id: 'recent', label: 'Recents', icon: <Clock className="w-4 h-4 text-[#0a84ff]" /> },
                    { id: 'starred', label: 'Starred', icon: <Star className="w-4 h-4 text-[#ff9f0a]" /> },
                    { id: 'all', label: 'All Articles', icon: <Globe className="w-4 h-4 text-[#0a84ff]" /> },
                  ].map((item) => {
                    const isActive = sidebarSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSidebarSection(item.id);
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] transition-colors cursor-default ${
                          isActive
                            ? isLight
                              ? 'bg-black/[0.08] font-medium text-[#1d1d1f]'
                              : 'bg-white/[0.12] font-medium text-white'
                            : isLight
                            ? 'text-[#3a3a3c] hover:bg-black/[0.04]'
                            : 'text-white/80 hover:bg-white/[0.06]'
                        }`}
                      >
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}

                  <button
                    disabled
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] opacity-40 cursor-default ${mutedText}`}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Trash</span>
                  </button>
                </div>
              </div>

              {/* Topics / Finder Tags */}
              <div>
                <div className={`px-2.5 mb-1 text-[11px] font-semibold ${mutedText}`}>
                  Tags
                </div>
                <div className="space-y-0.5">
                  {allTags.map((tag, idx) => {
                    const isActive = sidebarSection === tag;
                    const dotColor = FINDER_TAG_COLORS[idx % FINDER_TAG_COLORS.length];
                    const count = tag === 'All' ? blogs.length : blogs.filter((b) => b.tags?.includes(tag)).length;
                    return (
                      <button
                        key={tag}
                        onClick={() => {
                          setSidebarSection(tag === 'All' ? 'home' : tag);
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] transition-colors cursor-default ${
                          isActive
                            ? isLight
                              ? 'bg-black/[0.08] font-medium text-[#1d1d1f]'
                              : 'bg-white/[0.12] font-medium text-white'
                            : isLight
                            ? 'text-[#3a3a3c] hover:bg-black/[0.04]'
                            : 'text-white/80 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span className="truncate">{tag === 'All' ? 'All Topics' : tag}</span>
                        </div>
                        <span className={`text-[11px] tabular-nums ${mutedText}`}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Locations */}
              <div>
                <div className={`px-2.5 mb-1 text-[11px] font-semibold ${mutedText}`}>
                  Locations
                </div>
                <div className="space-y-0.5">
                  <div className={`flex items-center gap-2.5 px-2.5 py-1.5 text-[12px] ${mutedText}`}>
                    <HardDrive className="w-4 h-4 shrink-0" />
                    <span className="truncate">Macintosh HD</span>
                  </div>
                  <div className={`flex items-center gap-2.5 px-2.5 py-1.5 text-[12px] opacity-65 ${mutedText}`}>
                    <HardDrive className="w-4 h-4 shrink-0" />
                    <span className="truncate">GitHub Archive</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT FINDER PANE */}
          <div className="flex-1 flex flex-col overflow-hidden relative min-w-0">
            {/* Finder Unified Toolbar */}
            <div className={`h-12 px-3.5 border-b flex items-center justify-between gap-2 flex-shrink-0 ${toolbarSurface}`}>
              <div className="flex items-center gap-2 min-w-0">
                <div className="md:hidden shrink-0">{renderTrafficLights(onClose)}</div>

                <button
                  onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
                  className={`md:hidden h-7 px-2 rounded-[6px] border text-[12px] font-medium flex items-center gap-1 ${
                    isLight ? 'bg-white border-black/[0.1]' : 'bg-white/[0.07] border-white/[0.1]'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5 text-[#0a84ff]" />
                  <span>Sidebar</span>
                </button>

                <div className="hidden sm:flex items-center gap-0.5">
                  <button
                    disabled
                    className={`p-1 rounded-[5px] opacity-30 cursor-default ${mutedText}`}
                    title="Back"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled
                    className={`p-1 rounded-[5px] opacity-30 cursor-default ${mutedText}`}
                    title="Forward"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] truncate">
                  {sidebarSection === 'home' ? 'Articles & Blogs' : sidebarSection}
                </h2>
              </div>

              {/* Right Toolbar Controls */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Grid / List Segmented Control */}
                <div
                  className={`flex items-center rounded-[7px] p-0.5 border ${
                    isLight ? 'bg-black/[0.05] border-black/[0.08]' : 'bg-white/[0.06] border-white/[0.08]'
                  }`}
                >
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1 rounded-[5px] transition-colors cursor-default ${
                      viewMode === 'grid'
                        ? isLight
                          ? 'bg-white shadow-sm text-[#1d1d1f]'
                          : 'bg-[#3a3a3f] text-white'
                        : mutedText
                    }`}
                    title="Icon View"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-1 rounded-[5px] transition-colors cursor-default ${
                      viewMode === 'list'
                        ? isLight
                          ? 'bg-white shadow-sm text-[#1d1d1f]'
                          : 'bg-[#3a3a3f] text-white'
                        : mutedText
                    }`}
                    title="List View"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Sort Select */}
                <div
                  className={`flex items-center gap-1 rounded-[7px] border px-2 h-7 text-[11.5px] ${
                    isLight ? 'bg-white border-black/[0.08]' : 'bg-white/[0.06] border-white/[0.08]'
                  }`}
                >
                  <ArrowUpDown className={`w-3 h-3 shrink-0 ${mutedText}`} />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="bg-transparent font-medium focus:outline-none cursor-default text-[11.5px]"
                  >
                    <option value="date-desc" className="bg-[#1c1c1e] text-white">Date Modified</option>
                    <option value="date-asc" className="bg-[#1c1c1e] text-white">Oldest First</option>
                    <option value="title-asc" className="bg-[#1c1c1e] text-white">Name</option>
                    <option value="readTime-asc" className="bg-[#1c1c1e] text-white">Read Time</option>
                  </select>
                </div>

                {/* Compact Search */}
                <div className="relative hidden md:block">
                  <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search"
                    className={`border rounded-[7px] pl-8 pr-6 h-7 text-[12px] w-32 lg:w-44 focus:outline-none focus:ring-2 focus:ring-[#0a84ff]/60 ${inputSurface}`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className={`absolute right-2 top-1/2 -translate-y-1/2 text-xs ${mutedText} cursor-default`}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Folder Tags Bar */}
            <div
              className={`md:hidden flex items-center gap-1.5 px-3 py-2 border-b overflow-x-auto scrollbar-hide flex-shrink-0 ${sidebarSurface}`}
            >
              <button
                onClick={() => setSidebarSection('home')}
                className={`px-2.5 py-1 rounded-[7px] text-[11.5px] font-medium whitespace-nowrap ${
                  sidebarSection === 'home' ? 'bg-[#0a84ff] text-white' : mutedText
                }`}
              >
                Documents
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSidebarSection(tag === 'All' ? 'home' : tag)}
                  className={`px-2.5 py-1 rounded-[7px] text-[11.5px] font-medium whitespace-nowrap ${
                    sidebarSection === tag ? 'bg-[#0a84ff] text-white' : mutedText
                  }`}
                >
                  {tag === 'All' ? 'All Topics' : tag}
                </button>
              ))}
            </div>

            {/* Main Finder Files Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-12 custom-scrollbar">
              {loading ? (
                <div className={`py-24 text-center space-y-2.5 ${mutedText}`}>
                  <FileCode className="w-8 h-8 mx-auto opacity-60" />
                  <p className="text-[12.5px]">Loading documents...</p>
                </div>
              ) : sortedBlogs.length === 0 ? (
                <div className={`py-20 text-center border border-dashed rounded-[10px] p-8 space-y-3 ${dividerClass} ${mutedText}`}>
                  <p className="text-[13px]">No matching documents</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedTag('All');
                      setSidebarSection('home');
                    }}
                    className="px-3.5 py-1.5 rounded-[7px] bg-[#0a84ff] hover:bg-[#0071e3] text-white text-[12px] font-medium cursor-default"
                  >
                    Show All Files
                  </button>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedBlogs.map((blog) => (
                    <div
                      key={blog.id}
                      onClick={() => setActiveBlog(blog)}
                      onMouseEnter={() => setHoveredBlog(blog)}
                      onMouseLeave={() => setHoveredBlog(null)}
                      className={`group flex flex-col cursor-default rounded-[10px] border overflow-hidden transition-all duration-150 ${cardSurface}`}
                    >
                      <div className={`relative w-full aspect-video overflow-hidden border-b ${dividerClass}`}>
                        {blog.image ? (
                          <img
                            src={blog.image}
                            alt={blog.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0a84ff]/80 to-[#5e5ce6]/80">
                            <BookOpen className="w-7 h-7 text-white/90" />
                          </div>
                        )}
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 text-left">
                        <div className="space-y-1">
                          <div className={`flex items-center justify-between gap-2 text-[11px] ${mutedText}`}>
                            <span className="truncate font-mono">{blog.filename}</span>
                            <span className="shrink-0 tabular-nums">{blog.readTime}</span>
                          </div>
                          <h3 className="text-[13.5px] font-semibold leading-snug line-clamp-2 group-hover:text-[#0a84ff] transition-colors">
                            {blog.title}
                          </h3>
                          <p className={`text-[12px] line-clamp-2 leading-relaxed ${mutedText}`}>
                            {blog.summary}
                          </p>
                        </div>

                        <div className={`flex items-center justify-between pt-2 border-t text-[11px] ${dividerClass} ${mutedText}`}>
                          <span>{blog.date}</span>
                          <span className="text-[#0a84ff] font-medium flex items-center gap-0.5 opacity-85 group-hover:opacity-100">
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`border rounded-[10px] overflow-hidden text-[12.5px] ${dividerClass} ${isLight ? 'bg-white' : 'bg-white/[0.03]'}`}>
                  <div className={`grid grid-cols-12 gap-2 px-4 py-2 border-b text-[11px] font-medium ${dividerClass} ${mutedText}`}>
                    <div className="col-span-5 sm:col-span-4">Name</div>
                    <div className="col-span-4 sm:col-span-4 truncate">Title</div>
                    <div className="col-span-2 hidden sm:block">Date Modified</div>
                    <div className="col-span-3 sm:col-span-2 text-right">Read Time</div>
                  </div>

                  <div className={`divide-y ${dividerClass}`}>
                    {sortedBlogs.map((blog) => (
                      <div
                        key={blog.id}
                        onClick={() => setActiveBlog(blog)}
                        onMouseEnter={() => setHoveredBlog(blog)}
                        onMouseLeave={() => setHoveredBlog(null)}
                        className={`grid grid-cols-12 gap-2 px-4 py-2.5 items-center cursor-default transition-colors ${
                          isLight ? 'hover:bg-[#0a84ff]/10' : 'hover:bg-[#0a84ff]/20'
                        }`}
                      >
                        <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5 min-w-0">
                          {blog.image ? (
                            <img
                              src={blog.image}
                              alt={blog.title}
                              referrerPolicy="no-referrer"
                              className={`w-9 h-6 rounded-[4px] object-cover flex-shrink-0 border ${dividerClass}`}
                            />
                          ) : (
                            <div className="p-1.5 rounded-[6px] bg-[#0a84ff]/15 text-[#0a84ff] flex-shrink-0">
                              <BookOpen className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <span className="font-medium truncate">{blog.filename}</span>
                        </div>

                        <div className={`col-span-4 sm:col-span-4 truncate ${mutedText}`}>{blog.title}</div>
                        <div className={`col-span-2 hidden sm:block text-[11.5px] tabular-nums ${mutedText}`}>{blog.date}</div>
                        <div className="col-span-3 sm:col-span-2 text-right text-[11.5px] font-medium tabular-nums text-[#0a84ff]">
                          {blog.readTime}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Finder Path / Status Bar */}
            <div className={`h-8 px-4 border-t flex items-center justify-between text-[11px] flex-shrink-0 ${toolbarSurface} ${mutedText}`}>
              <div className="flex items-center gap-2 truncate">
                <span className="tabular-nums">{sortedBlogs.length} items</span>
                <span aria-hidden="true">·</span>
                <span>142.8 GB available</span>
              </div>

              <div className="hidden sm:flex items-center gap-2 truncate">
                {hoveredBlog ? (
                  <span className="truncate tabular-nums">
                    {hoveredBlog.filename} · {((hoveredBlog.content?.length || 500) / 1024).toFixed(1)} KB
                  </span>
                ) : (
                  <span>Double-click or click any article to preview</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogModal;
