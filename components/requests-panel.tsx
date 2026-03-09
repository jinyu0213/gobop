"use client";

import { useState, useEffect, useRef } from "react";
import { format, addMonths, subMonths } from "date-fns";
import { Button } from "./ui/button";
import { getMonthKey, parseMonthKey, formatDate, formatHour } from "@/lib/utils";

interface RequestsPanelProps {
  userId: string;
  month: string;
  onNavigateToBookings?: () => void;
}

interface BookingRequest {
  id: string;
  date: string;
  hour: number;
  requesterName: string;
  requesterContact?: string | null;
  message?: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
}

export function RequestsPanel({ userId, month: initialMonth, onNavigateToBookings }: RequestsPanelProps) {
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, [currentMonth, userId]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard/requests?month=${currentMonth}`);
      const data = await res.json();
      if (res.ok) {
        setRequests(data.requests || []);
      }
    } catch (err) {
      console.error("Failed to load requests:", err);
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
  }, [currentMonth, requests]);

  const handleMonthChange = (direction: "prev" | "next") => {
    scrollPositionRef.current = window.scrollY;
    const { year, month } = parseMonthKey(currentMonth);
    const date = new Date(year, month - 1, 1);
    const newDate = direction === "next" ? addMonths(date, 1) : subMonths(date, 1);
    setCurrentMonth(getMonthKey(newDate.getFullYear(), newDate.getMonth() + 1));
  };

  const handleAccept = async (requestId: string) => {
    try {
      const res = await fetch(`/api/dashboard/requests/${requestId}/accept`, {
        method: "POST",
      });

      if (res.ok) {
        loadRequests();
        // 약속 함으로 이동
        if (onNavigateToBookings) {
          setTimeout(() => {
            onNavigateToBookings();
          }, 500);
        }
      } else {
        const error = await res.json();
        alert(error.error || "수락 중 오류가 발생했습니다.");
      }
    } catch (err) {
      console.error("Failed to accept request:", err);
      alert("수락 중 오류가 발생했습니다.");
    }
  };

  const { year, month } = parseMonthKey(currentMonth);
  const monthDisplay = format(new Date(year, month - 1, 1), "yyyy년 M월");

  const pendingRequests = requests.filter((r) => r.status === "PENDING");
  const acceptedRequests = requests.filter((r) => r.status === "ACCEPTED");
  const rejectedRequests = requests.filter((r) => r.status === "REJECTED");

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
        <div className="space-y-6">
          {/* Pending Requests */}
          <div>
            <h3 className="font-semibold mb-3">대기 중인 요청 ({pendingRequests.length})</h3>
            {pendingRequests.length === 0 ? (
              <p className="text-muted-foreground text-sm">대기 중인 요청이 없습니다.</p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    onAccept={() => handleAccept(request.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Accepted Requests */}
          {acceptedRequests.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">수락된 요청 ({acceptedRequests.length})</h3>
              <div className="space-y-3">
                {acceptedRequests.map((request) => (
                  <RequestCard key={request.id} request={request} />
                ))}
              </div>
            </div>
          )}

          {/* Rejected Requests */}
          {rejectedRequests.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">거절된 요청 ({rejectedRequests.length})</h3>
              <div className="space-y-3">
                {rejectedRequests.map((request) => (
                  <RequestCard key={request.id} request={request} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface RequestCardProps {
  request: BookingRequest;
  onAccept?: () => void;
}

function RequestCard({ request, onAccept }: RequestCardProps) {
  return (
    <div className="p-4 border rounded-lg space-y-2">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="font-medium">{request.requesterName}</div>
          <div className="text-sm text-muted-foreground">
            {formatDate(request.date)} {formatHour(request.hour)}
          </div>
          {request.requesterContact && (
            <div className="text-sm text-muted-foreground">
              연락처: {request.requesterContact}
            </div>
          )}
          {request.message && (
            <div className="text-sm mt-2 p-2 bg-foreground/5 rounded">
              {request.message}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-xs px-2 py-1 rounded ${
              request.status === "PENDING"
                ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200"
                : request.status === "ACCEPTED"
                ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200"
                : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200"
            }`}
          >
            {request.status === "PENDING"
              ? "대기"
              : request.status === "ACCEPTED"
              ? "수락"
              : "거절"}
          </span>
          {request.status === "PENDING" && onAccept && (
            <Button size="sm" onClick={onAccept}>
              수락
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

