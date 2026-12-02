'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Sparkles, X } from 'lucide-react';
import {
  ANNUAL_SHAMBALA_EVENTS,
  getUpcomingShambalaEvents,
  type UpcomingEventItem,
} from '@/lib/upcomingEvents';

export type EventItem = UpcomingEventItem;

export const SHAMBALA_EVENTS: EventItem[] = ANNUAL_SHAMBALA_EVENTS.map((ev) => ({
  ...ev,
  year: new Date().getFullYear(),
  date: `${ev.day}, ${ev.monthName} ${new Date().getFullYear()}`,
}));

interface EventFloatingBarProps {
  variant?: 'floating' | 'embedded';
}

export default function EventFloatingBar({ variant = 'floating' }: EventFloatingBarProps) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [upcomingEvents, setUpcomingEvents] = useState<UpcomingEventItem[]>(() =>
    getUpcomingShambalaEvents()
  );

  useEffect(() => {
    const refreshUpcoming = () => {
      setUpcomingEvents(getUpcomingShambalaEvents(new Date()));
    };

    refreshUpcoming();
    const clockInterval = setInterval(refreshUpcoming, 60_000);
    return () => clearInterval(clockInterval);
  }, []);

  if (!isVisible || upcomingEvents.length === 0) return null;

  // Repeat enough times so the marquee stays smoothly filled even when only 1–3 events remain
  const repeatCount = Math.max(3, Math.ceil(12 / upcomingEvents.length));
  const marqueeItems = Array.from({ length: repeatCount }, () => upcomingEvents).flat();

  const containerClasses =
    variant === 'embedded'
      ? 'w-full max-w-6xl mx-auto mb-6 z-20 font-body px-4 sm:px-6'
      : 'fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-6xl font-body pointer-events-auto';

  return (
    <>
      {/* Infinite Looping Marquee Bar */}
      <div className={containerClasses}>
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="relative rounded-full bg-white/95 backdrop-blur-xl border-2 border-[#DFC47A] shadow-xl p-2 sm:p-2.5 text-[#352043] flex items-center justify-between overflow-hidden group"
        >
          {/* Static Left Badge */}
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#352043] text-[#DFC47A] font-extrabold text-[11px] sm:text-xs shrink-0 z-20 shadow-md uppercase tracking-wider">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#DFC47A]" />
            <span className="hidden sm:inline">UPCOMING SHAMBALA EVENTS</span>
            <span className="sm:hidden">EVENTS</span>
          </div>

          {/* Marquee Infinite Loop Track */}
          <div className="relative flex-1 overflow-hidden mx-2 z-10">
            <div
              className="flex items-center gap-6 whitespace-nowrap animate-marquee"
              style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
            >
              {marqueeItems.map((item, idx) => (
                <div
                  key={`${item.id}-${item.year}-${idx}`}
                  onClick={() => router.push('/shambala-contribution')}
                  className="inline-flex items-center gap-2 bg-[#FAF5EF] hover:bg-[#F8F2E8] border border-[#DFC47A]/60 rounded-full pl-3.5 pr-1.5 py-1 text-xs font-semibold text-[#352043] transition-all shadow-xs cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#8C5D00] shrink-0" />
                  <span className="font-extrabold text-[#352043]">{item.location}</span>
                  <span className="text-[#8C5D00] font-bold">• {item.date}</span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push('/maala');
                    }}
                    className="ml-1 px-2.5 py-1 rounded-full bg-[#352043] hover:bg-[#8C5D00] text-white font-extrabold text-[10px] uppercase tracking-wider shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <span>Maala</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push('/shambala-contribution');
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#8C5D00] hover:bg-[#352043] text-white font-extrabold text-[10px] uppercase tracking-wider shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <span>Shambala</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Close Floating Bar Button (Only for floating mode) */}
          {variant === 'floating' && (
            <button
              onClick={() => setIsVisible(false)}
              className="w-7 h-7 rounded-full bg-[#FAF5EF] hover:bg-[#352043] text-[#352043] hover:text-white flex items-center justify-center shrink-0 z-20 transition-colors ml-1 border border-[#DFC47A]/50"
              title="Close Ticker"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
