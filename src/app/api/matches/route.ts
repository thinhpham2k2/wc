export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

// GET: Lấy danh sách trận đấu
export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const matches = await prisma.match.findMany({
      orderBy: { kickoffTime: "asc" },
      include: {
        predictions: user
          ? { where: { userId: user.id }, select: { id: true, predictedScoreA: true, predictedScoreB: true, points: true } }
          : undefined,
      },
    });

    return NextResponse.json({ matches });
  } catch (error) {
    return handleApiError(error, "Matches GET");
  }
}

// POST: Tạo trận đấu (Admin)
export async function POST(request: Request) {
  try {
    await requireAdmin();

    const { teamA, teamB, kickoffTime, allowDraw } = await request.json();

    if (!teamA || !teamB || !kickoffTime) {
      return NextResponse.json(
        { error: "teamA, teamB, kickoffTime là bắt buộc" },
        { status: 400 }
      );
    }

    const match = await prisma.match.create({
      data: {
        teamA,
        teamB,
        kickoffTime: new Date(kickoffTime),
        allowDraw: allowDraw ?? true,
      },
    });

    return NextResponse.json({ match }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Matches POST");
  }
}
