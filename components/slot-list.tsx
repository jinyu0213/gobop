"use client";

import { formatHour, cn } from "@/lib/utils";
import { Button } from "./ui/button";

interface Slot {
  hour: number;
  isOpen: boolean;
  note?: string | null;
  isBooked?: boolean;
  bookerName?: string;
}

interface SlotListProps {
  slots: Slot[];
  onSlotSelect?: (hour: number) => void;
  selectedHour?: number;
  showBookerName?: boolean;
  privacyMode?: boolean;
}

export function SlotList({
  slots,
  onSlotSelect,
  selectedHour,
  showBookerName = false,
  privacyMode = false,
}: SlotListProps) {
  const openSlots = slots.filter((s) => s.isOpen && !s.isBooked);

  if (openSlots.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        열린 시간 슬롯이 없습니다.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {openSlots.map((slot) => (
        <button
          key={slot.hour}
          onClick={() => onSlotSelect?.(slot.hour)}
          className={cn(
            "w-full p-4 rounded-lg border text-left transition-colors",
            {
              "border-foreground bg-foreground/5": selectedHour === slot.hour,
              "border-foreground/20 hover:border-foreground/40":
                selectedHour !== slot.hour,
            }
          )}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">{formatHour(slot.hour)}</div>
              {slot.note && (
                <div className="text-xs text-muted-foreground mt-1 break-words whitespace-normal">
                  {slot.note}
                </div>
              )}
            </div>
            {slot.isBooked && (
              <div className="text-sm text-muted-foreground">
                {showBookerName && !privacyMode && slot.bookerName
                  ? `예약: ${slot.bookerName}`
                  : "예약됨"}
              </div>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}

