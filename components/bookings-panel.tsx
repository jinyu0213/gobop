"use client";

import { useState, useEffect, useRef } from "react";
import { addMonths, subMonths, format } from "date-fns";
import { Button } from "./ui/button";
import { getMonthKey, parseMonthKey, formatDate, formatHour } from "@/lib/utils";

interface BookingsPanelProps {
  userId: string;
  month: string;
}

interface Booking {
  id: string;
  date: string;
  hour: number;
  createdAt: string;
  type: "booking" | "busy";
  request: {
    requesterName: string;
    requesterContact?: string | null;
    message?: string | null;
  };
}

export function BookingsPanel({ userId, month: initialMonth }: BookingsPanelProps) {
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  // 스크롤 위치 유지를 위한 ref
  const scrollPositionRef = useRef<number>(0);

  useEffect(() => {
    // 상태 변경 후 스크롤 위치 복원
    const timer = setTimeout(() => {
      window.scrollTo(0, scrollPositionRef.current);
    }, 0);
    return () => clearTimeout(timer);
  }, [currentMonth, bookings]);

  useEffect(() => {
    loadBookings();
  }, [currentMonth, userId]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard/bookings?month=${currentMonth}`);
      const data = await res.json();
      if (res.ok) {
        setBookings(data.bookings || []);
      }
    } catch (err) {
      console.error("Failed to load bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMonthChange = (direction: "prev" | "next") => {
    scrollPositionRef.current = window.scrollY;
    const { year, month } = parseMonthKey(currentMonth);
    const date = new Date(year, month - 1, 1);
    const newDate = direction === "next" ? addMonths(date, 1) : subMonths(date, 1);
    setCurrentMonth(getMonthKey(newDate.getFullYear(), newDate.getMonth() + 1));
  };

  const { year, month } = parseMonthKey(currentMonth);
  const monthDisplay = format(new Date(year, month - 1, 1), "yyyy년 M월");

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
      ) : bookings.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          확정된 약속이 없습니다.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div key={booking.id} className="p-4 border rounded-lg space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="font-medium">{booking.request.requesterName}</div>
                  <div className="text-sm text-muted-foreground">
                    {formatDate(booking.date)} {formatHour(booking.hour)}
                  </div>
                  {booking.request.requesterContact && (
                    <div className="text-sm text-muted-foreground">
                      연락처: {booking.request.requesterContact}
                    </div>
                  )}
                  {booking.request.message && (
                    <div className="text-sm mt-2 p-2 bg-foreground/5 rounded">
                      {booking.request.message}
                    </div>
                  )}
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded ${
                    booking.type === "booking"
                      ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200"
                      : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200"
                  }`}
                >
                  {booking.type === "booking" ? "확정" : "바쁨"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

