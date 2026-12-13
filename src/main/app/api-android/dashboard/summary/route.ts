import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function GET(req: NextRequest) {
  const user = await getAuthFromRequest(req);
  if (!user) {
    return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalTasks, pendingTasks, totalUsers, todayAttendance, pendingAnnouncements] =
    await Promise.all([
      prisma.task.count(),
      prisma.task.count({ where: { status: "pending" } }),
      prisma.user.count({ where: { deleted_at: null } }),
      prisma.kehadiran.count({ where: { tanggal: { gte: today } } }),
      prisma.announcement.count({ where: { status: "pending" } }),
    ]);

  return NextResponse.json({
    status: 200,
    data: {
      total_tasks: totalTasks,
      pending_tasks: pendingTasks,
      total_users: totalUsers,
      today_attendance: todayAttendance,
      pending_announcements: pendingAnnouncements,
    },
  });
}
