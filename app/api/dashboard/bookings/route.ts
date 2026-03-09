import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { parseMonthKey } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") || new Date().toISOString().slice(0, 7);

    const { year, month: monthNum } = parseMonthKey(month);
    const startDate = `${year}-${monthNum.toString().padStart(2, "0")}-01`;
    const endDate = new Date(year, monthNum, 0).toISOString().slice(0, 10);

    // 내 달력에 들어온 요청이 수락된 것
    const bookings = await prisma.booking.findMany({
      where: {
        ownerUserId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      include: {
        request: {
          select: {
            requesterName: true,
            requesterContact: true,
            message: true,
          },
        },
      },
      orderBy: {
        date: "asc",
      },
    });

    // busy 슬롯 (isOpen=false이고 note가 있는 TimeSlot)도 조회
    const busySlots = await prisma.timeSlot.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
        isOpen: false,
        note: { not: null },
      },
      orderBy: {
        date: "asc",
      },
    });

    // Booking과 BusySlot을 합쳐서 반환
    const allBookings = [
      ...bookings.map((b) => ({
        id: b.id,
        date: b.date,
        hour: b.hour,
        createdAt: b.createdAt,
        type: "booking" as const,
        request: {
          requesterName: b.request.requesterName,
          requesterContact: b.request.requesterContact,
          message: b.request.message,
        },
      })),
      ...busySlots.map((s) => ({
        id: `busy-${s.id}`,
        date: s.date,
        hour: s.hour,
        createdAt: s.createdAt,
        type: "busy" as const,
        request: {
          requesterName: "개인 일정",
          requesterContact: null,
          message: s.note,
        },
      })),
    ].sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.hour - b.hour;
    });

    return NextResponse.json({ bookings: allBookings });
  } catch (error) {
    console.error("Bookings API error:", error);
    return NextResponse.json(
      { error: "Failed to load bookings" },
      { status: 500 }
    );
  }
}

