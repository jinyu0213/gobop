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

    const requests = await prisma.bookingRequest.findMany({
      where: {
        ownerUserId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Requests API error:", error);
    return NextResponse.json(
      { error: "Failed to load requests" },
      { status: 500 }
    );
  }
}




