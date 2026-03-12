import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const dayStatusSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["OPEN", "CLOSE"]).nullable(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validated = dayStatusSchema.parse(body);

    if (validated.status === null) {
      // 삭제
      await prisma.dayStatus.deleteMany({
        where: {
          userId: user.id,
          date: validated.date,
        },
      });
    } else {
      // 생성 또는 업데이트
      await prisma.dayStatus.upsert({
        where: {
          userId_date: {
            userId: user.id,
            date: validated.date,
          },
        },
        update: {
          status: validated.status,
        },
        create: {
          userId: user.id,
          date: validated.date,
          status: validated.status,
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
    console.error("Day status API error:", error);
    return NextResponse.json(
      { error: "Failed to update day status" },
      { status: 500 }
    );
  }
}




