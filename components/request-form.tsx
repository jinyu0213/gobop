"use client";

import { useState } from "react";
import { Button } from "./ui/button";

interface RequestFormProps {
  date: string;
  hour: number;
  onSubmit: (data: {
    requesterName: string;
    requesterContact?: string;
    message?: string;
  }) => Promise<void>;
  onCancel: () => void;
}

export function RequestForm({ date, hour, onSubmit, onCancel }: RequestFormProps) {
  const [formData, setFormData] = useState({
    requesterName: "",
    requesterContact: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await onSubmit({
        requesterName: formData.requesterName,
        requesterContact: formData.requesterContact || undefined,
        message: formData.message || undefined,
      });
    } catch (err: any) {
      setError(err.message || "요청 전송 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="requesterName" className="block text-sm font-medium mb-1">
          이름 <span className="text-red-500">*</span>
        </label>
        <input
          id="requesterName"
          type="text"
          required
          value={formData.requesterName}
          onChange={(e) =>
            setFormData({ ...formData, requesterName: e.target.value })
          }
          className="w-full px-4 py-2 border border-foreground/20 rounded-lg bg-background"
        />
      </div>
      <div>
        <label
          htmlFor="requesterContact"
          className="block text-sm font-medium mb-1"
        >
          연락처 (선택)
        </label>
        <input
          id="requesterContact"
          type="text"
          value={formData.requesterContact}
          onChange={(e) =>
            setFormData({ ...formData, requesterContact: e.target.value })
          }
          className="w-full px-4 py-2 border border-foreground/20 rounded-lg bg-background"
        />
      </div>
      <div>
        <label htmlFor="message" className="block text-sm font-medium mb-1">
          메모 (선택)
        </label>
        <textarea
          id="message"
          rows={3}
          value={formData.message}
          onChange={(e) =>
            setFormData({ ...formData, message: e.target.value })
          }
          className="w-full px-4 py-2 border border-foreground/20 rounded-lg bg-background resize-none"
        />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          취소
        </Button>
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? "전송 중..." : "요청 보내기"}
        </Button>
      </div>
    </form>
  );
}




