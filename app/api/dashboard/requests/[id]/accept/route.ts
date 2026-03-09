import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // 트랜잭션으로 처리
    const result = await prisma.$transaction(async (tx) => {
      // 요청 조회 및 검증
      const bookingRequest = await tx.bookingRequest.findUnique({
        where: { id },
      });

      if (!bookingRequest) {
        throw new Error("Request not found");
      }

      if (bookingRequest.ownerUserId !== user.id) {
        throw new Error("Unauthorized");
      }

      if (bookingRequest.status !== "PENDING") {
        throw new Error("Request is not pending");
      }

      // 이미 Booking이 있는지 확인
      const existingBooking = await tx.booking.findUnique({
        where: {
          ownerUserId_date_hour: {
            ownerUserId: user.id,
            date: bookingRequest.date,
            hour: bookingRequest.hour,
          },
        },
      });

      if (existingBooking) {
        throw new Error("Slot is already booked");
      }

      // Booking 생성
      const booking = await tx.booking.create({
        data: {
          ownerUserId: user.id,
          date: bookingRequest.date,
          hour: bookingRequest.hour,
          acceptedRequestId: bookingRequest.id,
        },
      });

      // 요청 상태를 ACCEPTED로 변경
      await tx.bookingRequest.update({
        where: { id },
        data: { status: "ACCEPTED" },
      });

      // 동일 슬롯의 다른 PENDING 요청들을 REJECTED로 변경
      await tx.bookingRequest.updateMany({
        where: {
          ownerUserId: user.id,
          date: bookingRequest.date,
          hour: bookingRequest.hour,
          status: "PENDING",
          id: { not: id },
        },
        data: { status: "REJECTED" },
      });

      // 해당 TimeSlot의 isOpen을 false로 변경 (예약 확정)
      await tx.timeSlot.updateMany({
        where: {
          userId: user.id,
          date: bookingRequest.date,
          hour: bookingRequest.hour,
        },
        data: {
          isOpen: false,
        },
      });

      // DayStatus를 CLOSE로 변경
      await tx.dayStatus.upsert({
        where: {
          userId_date: {
            userId: user.id,
            date: bookingRequest.date,
          },
        },
        update: {
          status: "CLOSE",
        },
        create: {
          userId: user.id,
          date: bookingRequest.date,
          status: "CLOSE",
        },
      });

      return booking;
    });

    return NextResponse.json({ success: true, booking: result });
  } catch (error: any) {
    console.error("Accept request API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to accept request" },
      { status: 400 }
    );
  }
}


