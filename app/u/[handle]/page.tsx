import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PublicCalendarView } from "@/components/public-calendar-view";

interface PageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ month?: string }>;
}

export default async function PublicPage({ params, searchParams }: PageProps) {
  const { handle } = await params;
  const { month } = await searchParams;

  const user = await prisma.user.findUnique({
    where: { handle },
    select: {
      id: true,
      handle: true,
      displayName: true,
      bio: true,
      showBookerName: true,
      privacyMode: true,
    },
  });

  if (!user) {
    notFound();
  }

  const currentMonth = month || new Date().toISOString().slice(0, 7);

  return <PublicCalendarView user={user} month={currentMonth} />;
}



