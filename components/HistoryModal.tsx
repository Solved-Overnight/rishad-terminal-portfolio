import React, { useEffect } from 'react';
import { HistoryItem } from '../types';
import { ColorizedOutput } from '../utils/formatTerminalOutput';
import { Terminal } from 'lucide-react';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onClear: () => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose, history, onClear }) => {
  const [isMobile, setIsMobile] = React.useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
          className="w-full h-[86dvh] rounded-t-[28px] bg-[#1c1c1e]/[0.96] backdrop-blur-3xl border-t border-white/[0.14] shadow-[0_-16px_48px_rgba(0,0,0,0.65)] text-white flex flex-col overflow-hidden select-none"
        >
          {/* iOS Grabber */}
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-9 h-1 rounded-full bg-white/30" />
          </div>

          {/* iOS Navigation Bar */}
          <div className="h-11 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                onClear();
                onClose();
              }}
              className="text-[14px] font-medium text-[#FF453A] active:opacity-55 cursor-pointer z-10"
            >
              Clear
            </button>

            <h2 className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold tracking-tight text-white pointer-events-none">
              History
            </h2>

            <button
              type="button"
              onClick={onClose}
              className="text-[15px] font-semibold text-[#0A84FF] active:opacity-55 cursor-pointer z-10"
            >
              Done
            </button>
          </div>

          {/* iOS Grouped History Entries */}
          <div className="flex-1 overflow-y-auto p-4 pb-8 select-text">
            {history.length === 0 ? (
              <div className="py-16 text-center text-[14px] text-[#EBEBF5]/50">
                No session history recorded yet.
              </div>
            ) : (
              <div className="rounded-[14px] bg-[#2c2c2e]/[0.88] overflow-hidden divide-y divide-white/[0.08] font-mono text-[12px]">
                {history
                  .slice()
                  .reverse()
                  .map((item, index) => (
                    <div key={index} className="p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[#30D158] font-semibold select-none">$</span>
                        <span className="text-white font-medium break-all">{item.command}</span>
                        <span className="text-[#EBEBF5]/40 text-[10.5px] ml-auto shrink-0 tabular-nums font-sans">
                          {new Date(item.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="pl-4 text-[#EBEBF5]/70 whitespace-pre-wrap break-words text-[11.5px] leading-relaxed">
                        {item.output ? (
                          <ColorizedOutput text={item.output} />
                        ) : (
                          <span className="italic opacity-45">No output recorded</span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[2px] animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#1c1c1e]/[0.92] backdrop-blur-3xl border border-white/[0.16] rounded-[12px] shadow-[0_28px_80px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden flex flex-col max-h-[82vh] font-sans text-white select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* macOS Window Titlebar */}
        <div className="h-10 px-3.5 bg-[#2a2a2d]/[0.92] border-b border-white/[0.08] flex items-center justify-between flex-shrink-0 relative">
          <div className="flex items-center gap-2 group/traffic z-10">
            <button
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] leading-none text-black/75 font-bold cursor-default"
              title="Close"
            >
              <span className="opacity-0 group-hover/traffic:opacity-100">×</span>
            </button>
            <span className="w-3 h-3 rounded-full bg-white/[0.15] border border-white/[0.08]" />
            <span className="w-3 h-3 rounded-full bg-white/[0.15] border border-white/[0.08]" />
          </div>

          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[12.5px] font-medium text-white/85 pointer-events-none">
            <Terminal className="w-3.5 h-3.5 text-[#0a84ff]" />
            <span>Command History — zsh</span>
          </div>

          <span className="text-[11px] text-white/45 tabular-nums z-10">
            {history.length} {history.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {/* History List */}
        <div className="p-4 overflow-y-auto custom-scrollbar flex-1 font-mono text-[12.5px] divide-y divide-white/[0.07] select-text">
          {history.length === 0 ? (
            <div className="text-white/45 font-sans text-[13px] text-center py-12">
              No session history recorded yet.
            </div>
          ) : (
            history
              .slice()
              .reverse()
              .map((item, index) => (
                <div key={index} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[#30d158] select-none font-semibold">$</span>
                    <span className="text-white font-medium break-all">{item.command}</span>
                    <span className="text-white/40 text-[11px] ml-auto shrink-0 tabular-nums font-sans">
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="pl-4 text-white/70 whitespace-pre-wrap break-words text-[12px] leading-relaxed">
                    {item.output ? (
                      <ColorizedOutput text={item.output} />
                    ) : (
                      <span className="italic opacity-45">No output recorded</span>
                    )}
                  </div>
                </div>
              ))
          )}
        </div>

        {/* Footer */}
        <div className="h-11 px-4 border-t border-white/[0.08] bg-[#242427]/[0.92] flex items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={() => {
              onClear();
              onClose();
            }}
            className="px-3 py-1 rounded-[7px] text-[#ff453a] hover:bg-[#ff453a]/15 text-[12px] font-medium transition-colors cursor-default"
          >
            Clear History
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1 rounded-[7px] bg-[#0a84ff] hover:bg-[#0071e3] text-white text-[12px] font-medium transition-colors cursor-default"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;
