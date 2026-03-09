"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Copy } from "lucide-react";

interface User {
  id: string;
  handle: string;
  displayName: string;
  showBookerName: boolean;
  privacyMode: boolean;
}

interface SettingsPanelProps {
  user: User;
  publicUrl: string;
}

export function SettingsPanel({ user, publicUrl }: SettingsPanelProps) {
  // 양자택일: 전체공개 모드 또는 프라이버시 모드
  const [privacyMode, setPrivacyMode] = useState(user.privacyMode);
  const [saving, setSaving] = useState(false);

  const handleModeChange = (mode: "public" | "privacy") => {
    setPrivacyMode(mode === "privacy");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showBookerName: !privacyMode, // 프라이버시 모드가 아니면 전체공개
          privacyMode,
        }),
      });

      if (res.ok) {
        alert("설정이 저장되었습니다.");
      } else {
        alert("설정 저장 중 오류가 발생했습니다.");
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("설정 저장 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      alert("링크가 복사되었습니다!");
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h3 className="font-semibold mb-4">설정</h3>
          <div className="space-y-3">
            <label className="flex items-start p-4 border rounded-lg cursor-pointer hover:bg-foreground/5 transition">
              <input
                type="radio"
                name="privacyMode"
                checked={!privacyMode}
                onChange={() => handleModeChange("public")}
                className="mt-1 mr-3 w-4 h-4"
              />
              <div className="flex-1">
                <div className="font-medium">전체공개 모드</div>
                <div className="text-sm text-muted-foreground">
                  공개 페이지에서 예약된 시간에 예약자 이름을 표시합니다.
                </div>
              </div>
            </label>

            <label className="flex items-start p-4 border rounded-lg cursor-pointer hover:bg-foreground/5 transition">
              <input
                type="radio"
                name="privacyMode"
                checked={privacyMode}
                onChange={() => handleModeChange("privacy")}
                className="mt-1 mr-3 w-4 h-4"
              />
              <div className="flex-1">
                <div className="font-medium">프라이버시 모드</div>
                <div className="text-sm text-muted-foreground">
                  공개 페이지에는 예약자 이름/정보가 표시되지 않습니다. 주인에게만 표시됩니다.
                </div>
              </div>
            </label>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? "저장 중..." : "설정 저장"}
        </Button>
      </div>
    </div>
  );
}

