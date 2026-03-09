import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const requestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hour: z.number().int().min(0).max(23),
  requesterName: z.string().min(1),
  requesterContact: z.string().optional(),
  message: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await params;
    const body = await request.json();
    const validated = requestSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { handle },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // DayStatus가 CLOSE인지 확인
    const dayStatus = await prisma.dayStatus.findUnique({
      where: {
        userId_date: {
          userId: user.id,
          date: validated.date,
        },
      },
    });

    if (dayStatus?.status === "CLOSE") {
      return NextResponse.json(
        { error: "해당 날짜는 예약이 불가능합니다." },
        { status: 400 }
      );
    }

    // 해당 슬롯이 열려있는지 확인
    const timeSlot = await prisma.timeSlot.findUnique({
      where: {
        userId_date_hour: {
          userId: user.id,
          date: validated.date,
          hour: validated.hour,
        },
      },
    });

    if (!timeSlot || !timeSlot.isOpen) {
      return NextResponse.json(
        { error: "해당 시간 슬롯은 열려있지 않습니다." },
        { status: 400 }
      );
    }

    // 이미 Booking이 있는지 확인
    const existingBooking = await prisma.booking.findUnique({
      where: {
        ownerUserId_date_hour: {
          ownerUserId: user.id,
          date: validated.date,
          hour: validated.hour,
        },
      },
    });

    if (existingBooking) {
      return NextResponse.json(
        { error: "이미 예약된 시간입니다." },
        { status: 400 }
      );
    }

    // BookingRequest 생성
    const bookingRequest = await prisma.bookingRequest.create({
      data: {
        ownerUserId: user.id,
        date: validated.date,
        hour: validated.hour,
        requesterName: validated.requesterName,
        requesterContact: validated.requesterContact,
        message: validated.message,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      { message: "요청이 전송되었습니다.", requestId: bookingRequest.id },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "입력값이 올바르지 않습니다." },
        { status: 400 }
      );
    }
    console.error("Request API error:", error);
    return NextResponse.json(
      { error: "Failed to create request" },
      { status: 500 }
    );
  }
}

