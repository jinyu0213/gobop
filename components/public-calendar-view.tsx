"use client";

import { useState, useEffect, useRef } from "react";
import { format, addMonths, subMonths } from "date-fns";
import { Calendar } from "./calendar";
import { SlotList } from "./slot-list";
import { RequestForm } from "./request-form";
import { Button } from "./ui/button";
import { formatDate, formatHour, getMonthKey, parseMonthKey } from "@/lib/utils";
import { Copy } from "lucide-react";
import Link from "next/link";

interface User {
  id: string;
  handle: string;
  displayName: string;
  bio: string | null;
  showBookerName: boolean;
  privacyMode: boolean;
}

interface DayData {
  date: string;
  status?: "OPEN" | "CLOSE";
  slots: Array<{
    hour: number;
    isOpen: boolean;
    note?: string | null;
    isBooked?: boolean;
    bookerName?: string;
  }>;
  hasOpenSlots?: boolean;
  allBooked?: boolean;
  bookerNames?: string[];
}

interface PublicCalendarViewProps {
  user: User;
  month: string;
}

export function PublicCalendarView({ user, month: initialMonth }: PublicCalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [days, setDays] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);

  const publicUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/u/${user.handle}`;

  useEffect(() => {
    loadCalendar();
  }, [currentMonth, user.id]);

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/public/${user.handle}/calendar?month=${currentMonth}`);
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
  }, [currentMonth, selectedDate, selectedHour, days]);

  const handleMonthChange = (direction: "prev" | "next") => {
    scrollPositionRef.current = window.scrollY;
    const { year, month } = parseMonthKey(currentMonth);
    const date = new Date(year, month - 1, 1);
    const newDate = direction === "next" ? addMonths(date, 1) : subMonths(date, 1);
    setCurrentMonth(getMonthKey(newDate.getFullYear(), newDate.getMonth() + 1));
    setSelectedDate(null);
    setSelectedHour(null);
  };

  const handleDayClick = (date: string) => {
    scrollPositionRef.current = window.scrollY;
    const dayData = days.find((d) => d.date === date);
    // 열린 슬롯이 있으면 클릭 가능 (약속이 있어도 열린 시간이 남아있으면 가능)
    const hasOpenSlots = dayData?.slots.some((s) => s.isOpen && !s.isBooked);
    if (dayData && (dayData.status === "OPEN" || hasOpenSlots)) {
      setSelectedDate(date);
      setSelectedHour(null);
    }
  };

  const handleSlotSelect = (hour: number) => {
    scrollPositionRef.current = window.scrollY;
    setSelectedHour(hour);
  };

  const handleRequestSubmit = async (data: {
    requesterName: string;
    requesterContact?: string;
    message?: string;
  }) => {
    if (!selectedDate || selectedHour === null) return;

    const res = await fetch(`/api/public/${user.handle}/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: selectedDate,
        hour: selectedHour,
        ...data,
      }),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || "요청 전송에 실패했습니다.");
    }

    setShowSuccess(true);
    setSelectedDate(null);
    setSelectedHour(null);
    setTimeout(() => setShowSuccess(false), 3000);
    loadCalendar();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      alert("링크가 복사되었습니다!");
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const selectedDayData = selectedDate
    ? days.find((d) => d.date === selectedDate)
    : null;

  const { year, month } = parseMonthKey(currentMonth);
  const monthDisplay = format(new Date(year, month - 1, 1), "yyyy년 M월");

  return (
    <div className="min-h-screen p-4 max-w-2xl mx-auto">
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold hover:opacity-80 transition">
            GOBOP
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 border border-foreground/20 rounded-lg font-medium hover:bg-foreground/5 transition"
          >
            회원가입
          </Link>
        </div>

        {/* User Header */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">
            {user.displayName} ({user.handle})
          </h1>
          {user.bio && <p className="text-muted-foreground">{user.bio}</p>}
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="flex items-center gap-2"
          >
            <Copy className="w-4 h-4" />
            링크 복사
          </Button>
        </div>

        {showSuccess && (
          <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg text-green-500">
            요청이 전송되었습니다!
          </div>
        )}

        {/* Calendar */}
        <div className="space-y-4">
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
            <Calendar
              month={currentMonth}
              days={days.map((d) => {
                // API에서 이미 계산된 값 사용
                const hasOpenSlots = d.hasOpenSlots ?? d.slots.some((s) => s.isOpen && !s.isBooked);
                const allBooked = d.allBooked ?? (d.slots.some((s) => s.isBooked) && !hasOpenSlots);
                const bookerNames = d.bookerNames || [];

                return {
                  date: d.date,
                  status: d.status === "CLOSE" && !hasOpenSlots ? "CLOSE" : undefined,
                  hasOpenSlots,
                  allBooked,
                  bookerNames: user.showBookerName && !user.privacyMode && bookerNames.length > 0 ? bookerNames : undefined,
                };
              })}
              onDayClick={handleDayClick}
              selectedDate={selectedDate || undefined}
            />
          )}
        </div>

        {/* Slot List */}
        {selectedDate && selectedDayData && !selectedHour && (
          <div className="space-y-4">
            <h3 className="font-semibold">
              {formatDate(selectedDate)} - 시간 선택
            </h3>
            <SlotList
              slots={selectedDayData.slots}
              onSlotSelect={handleSlotSelect}
              showBookerName={user.showBookerName}
              privacyMode={user.privacyMode}
            />
          </div>
        )}

        {/* Request Form */}
        {selectedDate && selectedHour !== null && (
          <div className="space-y-4">
            <h3 className="font-semibold">
              {formatDate(selectedDate)} {formatHour(selectedHour)} - 요청 보내기
            </h3>
            <RequestForm
              date={selectedDate}
              hour={selectedHour}
              onSubmit={handleRequestSubmit}
              onCancel={() => {
                setSelectedHour(null);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

