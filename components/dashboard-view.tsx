"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { format, addMonths, subMonths } from "date-fns";
import { Calendar } from "./calendar";
import { Button } from "./ui/button";
import { getMonthKey, parseMonthKey, formatDate, formatHour } from "@/lib/utils";
import { DashboardCalendar } from "./dashboard-calendar";
import { RequestsPanel } from "./requests-panel";
import { SettingsPanel } from "./settings-panel";
import { BookingsPanel } from "./bookings-panel";
import { LogOut, Calendar as CalendarIcon, MessageSquare, Settings, Copy, CheckSquare } from "lucide-react";

interface User {
  id: string;
  handle: string;
  displayName: string;
  showBookerName: boolean;
  privacyMode: boolean;
}

interface DashboardViewProps {
  user: User;
}

type Tab = "calendar" | "requests" | "bookings" | "settings";

export function DashboardView({ user }: DashboardViewProps) {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<Tab>("calendar");
  const [currentMonth, setCurrentMonth] = useState(
    getMonthKey(new Date().getFullYear(), new Date().getMonth() + 1)
  );

  const publicUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/u/${user.handle}`;

  return (
    <div className="min-h-screen p-4 max-w-4xl mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">GOBOP</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {user.displayName} (@{user.handle})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(publicUrl);
                  alert("링크가 복사되었습니다!");
                } catch (err) {
                  console.error("Failed to copy:", err);
                }
              }}
            >
              <Copy className="w-4 h-4 mr-2" />
              링크 복사
            </Button>
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              <LogOut className="w-4 h-4 mr-2" />
              로그아웃
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b overflow-x-auto scrollbar-hide">
          <div className="flex gap-2 flex-nowrap min-w-max">
          <button
            onClick={() => {
              const scrollY = window.scrollY;
              setActiveTab("calendar");
              setTimeout(() => {
                window.scrollTo(0, scrollY);
              }, 0);
            }}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === "calendar"
                ? "border-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarIcon className="w-4 h-4 inline mr-2" />
            달력 편집
          </button>
          <button
            onClick={() => {
              const scrollY = window.scrollY;
              setActiveTab("requests");
              setTimeout(() => {
                window.scrollTo(0, scrollY);
              }, 0);
            }}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === "requests"
                ? "border-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageSquare className="w-4 h-4 inline mr-2" />
            요청 관리
          </button>
          <button
            onClick={() => {
              const scrollY = window.scrollY;
              setActiveTab("bookings");
              setTimeout(() => {
                window.scrollTo(0, scrollY);
              }, 0);
            }}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === "bookings"
                ? "border-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <CheckSquare className="w-4 h-4 inline mr-2" />
            약속 함
          </button>
          <button
            onClick={() => {
              const scrollY = window.scrollY;
              setActiveTab("settings");
              setTimeout(() => {
                window.scrollTo(0, scrollY);
              }, 0);
            }}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === "settings"
                ? "border-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Settings className="w-4 h-4 inline mr-2" />
            설정
          </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "calendar" && (
          <DashboardCalendar
            userId={user.id}
            month={currentMonth}
            onNavigateToBookings={() => {
              const scrollY = window.scrollY;
              setActiveTab("bookings");
              setTimeout(() => {
                window.scrollTo(0, scrollY);
              }, 0);
            }}
          />
        )}
        {activeTab === "requests" && (
          <RequestsPanel
            userId={user.id}
            month={currentMonth}
            onNavigateToBookings={() => {
              const scrollY = window.scrollY;
              setActiveTab("bookings");
              setTimeout(() => {
                window.scrollTo(0, scrollY);
              }, 0);
            }}
          />
        )}
        {activeTab === "bookings" && (
          <BookingsPanel userId={user.id} month={currentMonth} />
        )}
        {activeTab === "settings" && (
          <SettingsPanel user={user} publicUrl={publicUrl} />
        )}
      </div>
    </div>
  );
}

