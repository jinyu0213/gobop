"use client";

import { useState, useEffect, useRef } from "react";
import { addMonths, subMonths, format } from "date-fns";
import { Calendar } from "./calendar";
import { Button } from "./ui/button";
import { getMonthKey, parseMonthKey, formatDate } from "@/lib/utils";
import { SlotActionModal } from "./slot-action-modal";

interface DashboardCalendarProps {
  userId: string;
  month: string;
}

interface DayData {
  date: string;
  status?: "OPEN" | "CLOSE";
  slots: Array<{
    hour: number;
    isOpen: boolean;
    note?: string | null;
    isBooked?: boolean;
    bookerName?: string | null;
  }>;
}

interface DashboardCalendarProps {
  userId: string;
  month: string;
  onNavigateToBookings?: () => void;
}

export function DashboardCalendar({ userId, month: initialMonth, onNavigateToBookings }: DashboardCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [days, setDays] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCalendar();
  }, [currentMonth, userId]);

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard/calendar?month=${currentMonth}`);
      const data = await res.json();
      if (res.ok) {
        setDays(data.days || []);
      }
    } catch (err) {
      console.error("Failed to load calendar:", err);
    } finally {
      setLoading(false);
    }
  };

  // 스크롤 위치 유지를 위한 ref
  const scrollPositionRef = useRef<number>(0);

  useEffect(() => {
    // 상태 변경 후 스크롤 위치 복원
    const timer = setTimeout(() => {
      window.scrollTo(0, scrollPositionRef.current);
    }, 0);
    return () => clearTimeout(timer);
  }, [currentMonth, selectedDate, days]);

  const handleMonthChange = (direction: "prev" | "next") => {
    scrollPositionRef.current = window.scrollY;
    const { year, month } = parseMonthKey(currentMonth);
    const date = new Date(year, month - 1, 1);
    const newDate = direction === "next" ? addMonths(date, 1) : subMonths(date, 1);
    setCurrentMonth(getMonthKey(newDate.getFullYear(), newDate.getMonth() + 1));
    setSelectedDate(null);
  };

  const handleDayClick = (date: string) => {
    scrollPositionRef.current = window.scrollY;
    setSelectedDate(date);
  };

  const handleDayStatusChange = async (date: string, status: "OPEN" | "CLOSE" | null) => {
    try {
      const res = await fetch("/api/dashboard/day-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, status }),
      });

      if (res.ok) {
        loadCalendar();
      }
    } catch (err) {
      console.error("Failed to update day status:", err);
    }
  };

  const handleSlotAction = async (
    date: string,
    hour: number,
    action: "open" | "busy",
    note?: string
  ) => {
    const isOpen = action === "open";
    
    // busy이고 note가 없으면 슬롯 삭제 (초기 상태로)
    if (!isOpen && !note) {
      // 즉시 로컬 상태에서 제거
      setDays((prevDays) => {
        const dayIndex = prevDays.findIndex((d) => d.date === date);
        if (dayIndex === -1) return prevDays;

        const updatedDays = [...prevDays];
        const day = { ...updatedDays[dayIndex] };
        day.slots = day.slots.filter((s) => s.hour !== hour);
        
        if (day.slots.length === 0 && !day.status) {
          // 슬롯이 없고 상태도 없으면 날짜 제거
          updatedDays.splice(dayIndex, 1);
        } else {
          updatedDays[dayIndex] = day;
        }
        
        return updatedDays;
      });

      try {
        const res = await fetch("/api/dashboard/slot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date, hour, isOpen: false, note: undefined }),
        });

        if (!res.ok) {
          loadCalendar();
        }
      } catch (err) {
        console.error("Failed to delete slot:", err);
        loadCalendar();
      }
      return;
    }
    
    // 즉시 로컬 상태 업데이트
    setDays((prevDays) => {
      const dayIndex = prevDays.findIndex((d) => d.date === date);
      if (dayIndex === -1) {
        // 날짜가 없으면 새로 추가
        return [
          ...prevDays,
          {
            date,
            slots: [{ hour, isOpen, note: note || null }],
          },
        ].sort((a, b) => a.date.localeCompare(b.date));
      }

      const updatedDays = [...prevDays];
      const day = { ...updatedDays[dayIndex] };
      const slotIndex = day.slots.findIndex((s) => s.hour === hour);

      if (slotIndex === -1) {
        // 슬롯이 없으면 추가
        day.slots = [...day.slots, { hour, isOpen, note: note || null }];
      } else {
        // 슬롯이 있으면 업데이트
        // busy일 때는 isOpen=false이지만 슬롯을 유지 (note가 있으면 busy로 표시)
        if (action === "busy") {
          day.slots = day.slots.map((s) =>
            s.hour === hour ? { ...s, isOpen: false, note: note || null } : s
          );
        } else if (action === "open") {
          day.slots = day.slots.map((s) =>
            s.hour === hour ? { ...s, isOpen: true, note: note || null } : s
          );
        }
      }

      updatedDays[dayIndex] = day;
      return updatedDays;
    });

    try {
      const res = await fetch("/api/dashboard/slot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, hour, isOpen, note }),
      });

      if (res.ok) {
        // 서버와 동기화를 위해 캘린더 다시 로드
        await loadCalendar();
        // busy 선택 시 약속 함으로 이동 (메모 유무와 관계없이)
        if (action === "busy" && onNavigateToBookings) {
          setTimeout(() => {
            onNavigateToBookings();
          }, 500);
        }
      } else {
        // 실패 시 롤백
        loadCalendar();
      }
    } catch (err) {
      console.error("Failed to update slot:", err);
      // 실패 시 롤백
      loadCalendar();
    }
  };

  const handleSlotToggle = async (
    date: string,
    hour: number,
    isOpen: boolean,
    note?: string
  ) => {
    await handleSlotAction(date, hour, isOpen ? "open" : "busy", note);
  };

  const { year, month } = parseMonthKey(currentMonth);
  const monthDisplay = format(new Date(year, month - 1, 1), "yyyy년 M월");

  // selectedDayData를 useMemo로 최적화하여 days가 변경되면 자동으로 업데이트
  const selectedDayData = selectedDate
    ? days.find((d) => d.date === selectedDate)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => handleMonthChange("prev")}>
          ←
        </Button>
        <h2 className="text-lg font-semibold">{monthDisplay}</h2>
        <Button variant="ghost" onClick={() => handleMonthChange("next")}>
          →
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">로딩 중...</div>
      ) : (
        <>
          <Calendar
            month={currentMonth}
            days={days.map((d) => {
              const openSlots = d.slots.filter((s) => s.isOpen && !s.isBooked);
              const busySlots = d.slots.filter((s) => !s.isOpen && s.note && !s.isBooked);
              const bookedSlots = d.slots.filter((s) => s.isBooked);
              const hasOpenSlots = openSlots.length > 0;
              const onlyBusy = busySlots.length > 0 && !hasOpenSlots && bookedSlots.length === 0;
              const allBooked = bookedSlots.length > 0 && !hasOpenSlots;

              return {
                date: d.date,
                status: d.status === "CLOSE" && !hasOpenSlots ? "CLOSE" : undefined,
                hasOpenSlots,
                allBooked: allBooked || onlyBusy, // busy만 있어도 빨간색
              };
            })}
            onDayClick={handleDayClick}
            selectedDate={selectedDate || undefined}
          />

          {selectedDate && (
            <DayEditor
              date={selectedDate}
              dayData={selectedDayData || undefined}
              onDayStatusChange={handleDayStatusChange}
              onSlotAction={handleSlotAction}
            />
          )}
        </>
      )}
    </div>
  );
}

interface DayEditorProps {
  date: string;
  dayData?: DayData;
  onDayStatusChange: (date: string, status: "OPEN" | "CLOSE" | null) => void;
  onSlotAction: (date: string, hour: number, action: "open" | "busy", note?: string) => void;
}

function DayEditor({
  date,
  dayData,
  onDayStatusChange,
  onSlotAction,
}: DayEditorProps) {
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const currentStatus = dayData?.status;
  const slots = dayData?.slots || [];

  const handleSlotClick = (hour: number) => {
    setSelectedHour(hour);
  };

  const handleActionConfirm = (action: "open" | "busy" | null, note?: string) => {
    if (selectedHour !== null) {
      if (action === null) {
        // 선택 해제 시 슬롯 삭제 (초기 상태로)
        onSlotAction(date, selectedHour, "open", undefined);
      } else {
        onSlotAction(date, selectedHour, action, note);
      }
      setSelectedHour(null);
    }
  };

  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{format(new Date(date + "T00:00:00"), "yyyy년 M월 d일")}</h3>
        <div className="flex gap-2">
          <Button
            variant={currentStatus === "OPEN" ? "default" : "outline"}
            size="sm"
            onClick={() => onDayStatusChange(date, "OPEN")}
          >
            열기
          </Button>
          <Button
            variant={currentStatus === "CLOSE" ? "default" : "outline"}
            size="sm"
            onClick={() => onDayStatusChange(date, "CLOSE")}
          >
            닫기
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDayStatusChange(date, null)}
          >
            초기화
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-medium">시간 슬롯 (24시간)</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Array.from({ length: 24 }, (_, i) => {
            const slot = slots.find((s) => s.hour === i);
            const isOpen = slot?.isOpen || false;
            const isBooked = slot?.isBooked || false;
            const isBusy = !isOpen && slot?.note && !isBooked; // busy: isOpen=false이고 note가 있음
            const bookerName = slot?.bookerName;

            return (
              <div key={i} className="space-y-1">
                <button
                  onClick={() => handleSlotClick(i)}
                  className={`w-full p-2 text-xs rounded border transition-colors text-left ${
                    isBooked
                      ? "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700"
                      : isBusy
                      ? "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700"
                      : isOpen
                      ? "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700"
                      : "border-foreground/20 hover:border-foreground/40"
                  }`}
                >
                  <div className="font-medium">{i.toString().padStart(2, "0")}:00</div>
                  {isBooked && bookerName && (
                    <div className="text-xs mt-1 text-muted-foreground truncate">
                      {bookerName}
                    </div>
                  )}
                  {isBusy && slot?.note && (
                    <div className="text-[10px] mt-1 text-muted-foreground break-words whitespace-normal leading-tight">
                      {slot.note}
                    </div>
                  )}
                  {isOpen && !isBooked && slot?.note && (
                    <div className="text-[10px] mt-1 text-muted-foreground break-words whitespace-normal leading-tight">
                      {slot.note}
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>
        {selectedHour !== null && (
          <SlotActionModal
            hour={selectedHour}
            onClose={() => setSelectedHour(null)}
            onConfirm={handleActionConfirm}
            currentNote={slots.find((s) => s.hour === selectedHour)?.note || null}
            currentAction={
              slots.find((s) => s.hour === selectedHour)?.isOpen
                ? "open"
                : slots.find((s) => s.hour === selectedHour)?.note
                ? "busy"
                : null
            }
          />
        )}
      </div>
    </div>
  );
}

