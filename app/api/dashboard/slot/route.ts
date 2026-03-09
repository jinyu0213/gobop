import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const slotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hour: z.number().int().min(0).max(23),
  isOpen: z.boolean(),
  note: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validated = slotSchema.parse(body);

    // open이면 메모 없어도 저장, busy면 메모 없으면 삭제
    if (!validated.isOpen && !validated.note) {
      // busy이고 note가 없으면 슬롯 삭제
      await prisma.timeSlot.deleteMany({
        where: {
          userId: user.id,
          date: validated.date,
          hour: validated.hour,
        },
      });
    } else {
      // open이거나 (busy이고 note가 있는 경우) - 생성 또는 업데이트
      await prisma.timeSlot.upsert({
        where: {
          userId_date_hour: {
            userId: user.id,
            date: validated.date,
            hour: validated.hour,
          },
        },
        update: {
          isOpen: validated.isOpen,
          note: validated.note || null,
        },
        create: {
          userId: user.id,
          date: validated.date,
          hour: validated.hour,
          isOpen: validated.isOpen,
          note: validated.note || null,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input" },
        { status: 400 }
      );
    }
    console.error("Slot API error:", error);
    return NextResponse.json(
      { error: "Failed to update slot" },
      { status: 500 }
    );
  }
}

