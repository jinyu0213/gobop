"use client";

import { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";
import { cn } from "@/lib/utils";
import { parseMonthKey } from "@/lib/utils";

interface DayData {
  date: string;
  status?: "OPEN" | "CLOSE";
  hasOpenSlots?: boolean;
  allBooked?: boolean; // 모든 슬롯이 예약됨
  bookerNames?: string[]; // 예약자 이름 배열
}

interface CalendarProps {
  month: string; // YYYY-MM
  days: DayData[];
  onDayClick?: (date: string) => void;
  selectedDate?: string;
}

export function Calendar({ month, days, onDayClick, selectedDate }: CalendarProps) {
  const { year, month: monthNum } = parseMonthKey(month);
  const monthStart = startOfMonth(new Date(year, monthNum - 1, 1));
  const monthEnd = endOfMonth(monthStart);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getDayData = (date: Date): DayData | undefined => {
    const dateStr = format(date, "yyyy-MM-dd");
    return days.find((d) => d.date === dateStr);
  };

  return (
    <div className="w-full">
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
          <div key={day} className="text-center text-sm font-medium py-2">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthDays.map((date) => {
          const dayData = getDayData(date);
          const dateStr = format(date, "yyyy-MM-dd");
          const isSelected = selectedDate === dateStr;
          const isToday = isSameDay(date, new Date());

          // 색상 결정: 열린 슬롯이 있으면 초록, 모두 찼으면 빨강, CLOSE 상태면 빨강
          const isGreen = dayData?.hasOpenSlots || dayData?.status === "OPEN";
          const isRed = dayData?.status === "CLOSE" || (dayData?.allBooked && !dayData?.hasOpenSlots);

          return (
            <button
              key={dateStr}
              onClick={() => onDayClick?.(dateStr)}
              className={cn(
                "aspect-square rounded-lg border transition-colors text-sm relative",
                {
                  "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700":
                    isGreen,
                  "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700":
                    isRed,
                  "border-2 border-foreground": isSelected,
                  "ring-2 ring-offset-2 ring-foreground": isToday,
                  "opacity-50": !dayData,
                }
              )}
            >
              <div className="font-medium">{format(date, "d")}</div>
              {dayData?.bookerNames && dayData.bookerNames.length > 0 && (
                <div className="text-xs mt-1 space-y-0.5">
                  {dayData.bookerNames.map((name, idx) => (
                    <div key={idx} className="truncate leading-tight">
                      {name}
                    </div>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

