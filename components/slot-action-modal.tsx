"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { X } from "lucide-react";

interface SlotActionModalProps {
  hour: number;
  onClose: () => void;
  onConfirm: (action: "open" | "busy" | null, note?: string) => void;
  currentNote?: string | null;
  currentAction?: "open" | "busy" | null;
}

export function SlotActionModal({
  hour,
  onClose,
  onConfirm,
  currentNote,
  currentAction,
}: SlotActionModalProps) {
  const [note, setNote] = useState(currentNote || "");
  const [selectedAction, setSelectedAction] = useState<"open" | "busy" | null>(
    currentAction || null
  );

  const formatHour = (h: number): string => {
    return `${h.toString().padStart(2, "0")}:00 - ${(h + 1)
      .toString()
      .padStart(2, "0")}:00`;
  };

  const handleConfirm = () => {
    // selectedAction이 null이면 초기 상태로, 아니면 선택한 액션 적용
    onConfirm(selectedAction, note.trim() || undefined);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-foreground/20 rounded-lg p-6 max-w-md w-full space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{formatHour(hour)}</h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <Button
            variant={selectedAction === "open" ? "default" : "outline"}
            className="w-full justify-start"
            onClick={() => {
              // 이미 선택된 상태면 해제, 아니면 선택
              setSelectedAction(selectedAction === "open" ? null : "open");
            }}
          >
            <span className="w-3 h-3 rounded-full bg-green-500 mr-2"></span>
            Open (예약 가능)
          </Button>
          <Button
            variant={selectedAction === "busy" ? "default" : "outline"}
            className="w-full justify-start"
            onClick={() => {
              // 이미 선택된 상태면 해제, 아니면 선택
              setSelectedAction(selectedAction === "busy" ? null : "busy");
            }}
          >
            <span className="w-3 h-3 rounded-full bg-red-500 mr-2"></span>
            Busy (바쁨)
          </Button>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">메모 (선택)</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="메모를 입력하세요..."
            rows={3}
            className="w-full px-3 py-2 border border-foreground/20 rounded-lg bg-background resize-none"
          />
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">
            취소
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1"
          >
            확인
          </Button>
        </div>
      </div>
    </div>
  );
}

