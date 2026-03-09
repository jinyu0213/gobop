import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMonthKey, parseMonthKey } from "@/lib/utils";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await params;
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") || new Date().toISOString().slice(0, 7);

    const user = await prisma.user.findUnique({
      where: { handle },
      select: { id: true, showBookerName: true, privacyMode: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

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

    // TimeSlot 조회 (열린 슬롯만)
    const timeSlots = await prisma.timeSlot.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
        isOpen: true,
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
        bookerName:
          booking && user.showBookerName && !user.privacyMode
            ? booking.request.requesterName
            : undefined,
      });
    });

    // 각 날짜별로 예약자 이름 배열 생성 및 열린 슬롯 여부 계산
    const days = Array.from(daysMap.values())
      .map((day) => {
        const openSlots = day.slots.filter((s: any) => s.isOpen && !s.isBooked);
        const bookedSlots = day.slots.filter((s: any) => s.isBooked);
        const allBookerNames = bookedSlots
          .map((s: any) => s.bookerName)
          .filter((name: string | undefined) => name)
          .filter((name: string, index: number, arr: string[]) => arr.indexOf(name) === index); // 중복 제거

        return {
          ...day,
          hasOpenSlots: openSlots.length > 0,
          allBooked: bookedSlots.length > 0 && openSlots.length === 0,
          bookerNames: allBookerNames,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({ days });
  } catch (error) {
    console.error("Calendar API error:", error);
    return NextResponse.json(
      { error: "Failed to load calendar" },
      { status: 500 }
    );
  }
}

