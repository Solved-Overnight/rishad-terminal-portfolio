import React from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';

interface MacOSDesktopWidgetsProps {
  currentTime: Date;
  onOpenCalendar: () => void;
}

const AnalogClockDial: React.FC<{
  date: Date;
  timeZone?: string;
  city: string;
  subtitle: string;
  darkFace?: boolean;
}> = ({ date, timeZone, city, subtitle, darkFace = true }) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(date);

  const getNum = (type: string) => {
    const val = Number(parts.find(p => p.type === type)?.value || 0);
    return Number.isNaN(val) ? 0 : val;
  };

  const hours24 = getNum('hour') % 24;
  const minutes = getNum('minute');
  const seconds = getNum('second');

  const hourDeg = ((hours24 % 12) + minutes / 60) * 30;
  const minuteDeg = (minutes + seconds / 60) * 6;
  const secondDeg = seconds * 6;

  const formattedDigital = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

  return (
    <div
      className={`rounded-[22px] p-3 flex flex-col items-center justify-between border backdrop-blur-2xl shadow-[0_14px_34px_rgba(0,0,0,0.32)] transition-transform duration-200 hover:scale-[1.015] ${
        darkFace
          ? 'bg-slate-950/55 border-white/20 text-white'
          : 'bg-white/75 border-white/60 text-slate-900'
      }`}
      style={{
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 14px 34px rgba(0,0,0,0.3)',
      }}
    >
      {/* Dial */}
      <div
        className={`relative w-[84px] h-[84px] rounded-full flex items-center justify-center border ${
          darkFace ? 'bg-[#11131a]/90 border-white/15' : 'bg-[#f8fafc]/95 border-slate-300/70'
        }`}
      >
        {/* 12 Hour Markers */}
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="absolute inset-1 flex justify-center"
            style={{ transform: `rotate(${i * 30}deg)` }}
          >
            <div
              className={`rounded-full ${
                i % 3 === 0
                  ? `w-[2px] h-[6px] ${darkFace ? 'bg-white/85' : 'bg-slate-800'}`
                  : `w-[1px] h-[4px] ${darkFace ? 'bg-white/35' : 'bg-slate-400'}`
              }`}
            />
          </div>
        ))}

        {/* Hour Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom rounded-full"
          style={{
            width: '2.5px',
            height: '22px',
            backgroundColor: darkFace ? '#f8fafc' : '#0f172a',
            transform: `translateX(-50%) rotate(${hourDeg}deg)`,
          }}
        />

        {/* Minute Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom rounded-full"
          style={{
            width: '2px',
            height: '31px',
            backgroundColor: darkFace ? '#e2e8f0' : '#1e293b',
            transform: `translateX(-50%) rotate(${minuteDeg}deg)`,
          }}
        />

        {/* Second Hand (Apple Crimson) */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom rounded-full bg-[#ff3b30]"
          style={{
            width: '1.2px',
            height: '34px',
            transform: `translateX(-50%) rotate(${secondDeg}deg)`,
          }}
        />

        {/* Center Pin */}
        <div className="w-2 h-2 rounded-full bg-[#ff3b30] border border-white/70 z-10" />
      </div>

      {/* City & Time Readout */}
      <div className="w-full mt-2 flex items-baseline justify-between gap-1 px-0.5">
        <div className="min-w-0">
          <div className="text-[11.5px] font-semibold tracking-tight truncate">{city}</div>
          <div className={`text-[10px] truncate ${darkFace ? 'text-white/60' : 'text-slate-500'}`}>
            {subtitle}
          </div>
        </div>
        <span className="text-[11px] font-semibold tabular-nums shrink-0 opacity-90">
          {formattedDigital}
        </span>
      </div>
    </div>
  );
};

export const MacOSDesktopWidgets: React.FC<MacOSDesktopWidgetsProps> = ({
  currentTime,
  onOpenCalendar,
}) => {
  // Calendar math for current month
  const year = currentTime.getFullYear();
  const monthIdx = currentTime.getMonth();
  const todayDate = currentTime.getDate();
  const firstDayOffset = new Date(year, monthIdx, 1).getDay();
  const totalDays = new Date(year, monthIdx + 1, 0).getDate();
  const weekdayShort = currentTime.toLocaleDateString('en-US', { weekday: 'short' });
  const monthShort = currentTime.toLocaleDateString('en-US', { month: 'short' });

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  return (
    <div
      className="fixed top-10 left-5 right-5 bottom-16 z-10 pointer-events-none flex justify-start items-start overflow-hidden select-none"
      aria-label="macOS Desktop Widgets"
    >
      {/* ================================================================= */}
      {/* WIDGET STACK: WORLD CLOCKS · CALENDAR                             */}
      {/* ================================================================= */}
      <div className="hidden md:flex flex-col gap-3.5 w-[308px] pointer-events-auto">
        {/* 1. Dual World Clock Pair (2 compact 1x1 dials) */}
        <div className="grid grid-cols-2 gap-3.5">
          <AnalogClockDial
            date={currentTime}
            city="Local"
            subtitle="System Clock"
            darkFace={true}
          />
          <AnalogClockDial
            date={currentTime}
            timeZone="America/Los_Angeles"
            city="Cupertino"
            subtitle="California"
            darkFace={false}
          />
        </div>

        {/* 2. macOS Calendar Widget */}
        <button
          type="button"
          onClick={onOpenCalendar}
          className="w-full text-left rounded-[22px] bg-slate-950/55 hover:bg-slate-950/65 backdrop-blur-2xl border border-white/20 p-4 text-white transition-all duration-200 hover:scale-[1.01] cursor-pointer"
          style={{
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 14px 34px rgba(0,0,0,0.32)',
          }}
          title="Open Calendar & Notifications"
        >
          <div className="grid grid-cols-12 gap-3 items-center">
            {/* Left Date Callout */}
            <div className="col-span-5 flex flex-col justify-between h-full">
              <div>
                <div className="text-[11.5px] font-semibold tracking-wide text-[#ff453a]">
                  {weekdayShort} · {monthShort}
                </div>
                <div className="text-[56px] leading-[0.92] font-bold tracking-tighter tabular-nums mt-1 text-white">
                  {todayDate}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[10.5px] text-white/70">
                <CalendarIcon className="w-3 h-3 text-[#ff453a] shrink-0" />
                <span className="truncate">AI Lab · All Day</span>
              </div>
            </div>

            {/* Right Mini Month Grid */}
            <div className="col-span-7">
              <div className="grid grid-cols-7 gap-y-1 text-center text-[9px] font-semibold text-white/45 mb-1">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                  <span key={idx}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5 text-center text-[9.5px] tabular-nums">
                {calendarCells.slice(0, calendarCells.length > 35 ? 42 : 35).map((day, idx) => {
                  const isToday = day === todayDate;
                  return (
                    <div key={idx} className="flex items-center justify-center h-[18px]">
                      {day ? (
                        <span
                          className={`w-[18px] h-[18px] rounded-full flex items-center justify-center leading-none ${
                            isToday
                              ? 'bg-[#ff3b30] text-white font-bold text-[10px] shadow-sm'
                              : 'text-white/80'
                          }`}
                        >
                          {day}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default MacOSDesktopWidgets;
