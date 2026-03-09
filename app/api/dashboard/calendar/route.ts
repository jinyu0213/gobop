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

    // DayStatus 조회
    const dayStatuses = await prisma.dayStatus.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
      },
    });

    // TimeSlot 조회 (open 슬롯과 busy 슬롯 모두)
    const timeSlots = await prisma.timeSlot.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
        // isOpen=true이거나 (isOpen=false이고 note가 있는 경우)
        OR: [
          { isOpen: true },
          { isOpen: false, note: { not: null } },
        ],
      },
    });

    // Booking 조회
    const bookings = await prisma.booking.findMany({
      where: {
        ownerUserId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      include: {
        request: {
          select: {
            requesterName: true,
          },
        },
      },
    });

    // 날짜별로 그룹화
    const daysMap = new Map<string, any>();

    dayStatuses.forEach((ds) => {
      daysMap.set(ds.date, {
        date: ds.date,
        status: ds.status,
        slots: [],
      });
    });

    timeSlots.forEach((ts) => {
      if (!daysMap.has(ts.date)) {
        daysMap.set(ts.date, { date: ts.date, slots: [] });
      }
      const day = daysMap.get(ts.date)!;
      const booking = bookings.find(
        (b) => b.date === ts.date && b.hour === ts.hour
      );
      day.slots.push({
        hour: ts.hour,
        isOpen: ts.isOpen,
        note: ts.note,
        isBooked: !!booking,
        bookerName: booking?.request.requesterName || null,
      });
    });

    const days = Array.from(daysMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    return NextResponse.json({ days });
  } catch (error) {
    console.error("Dashboard calendar API error:", error);
    return NextResponse.json(
      { error: "Failed to load calendar" },
      { status: 500 }
    );
  }
}

