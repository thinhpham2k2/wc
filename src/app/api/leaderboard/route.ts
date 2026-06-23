export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeStats } from "@/lib/stats";

// GET: Bảng xếp hạng
export async function GET() {
  try {
    const users = await prisma.user.findMany({
      where: { isAdmin: false },
      include: {
        predictions: {
          where: { points: { not: null } },
          select: { points: true },
        },
      },
    });

    const leaderboard = users
      .map((user) => {
        const { totalPoints, correctResults, exactScores } = computeStats(user.predictions);

        return {
          userId: user.id,
          username: user.username,
          totalPoints,
          correctResults,
          exactScores,
          totalPredictions: user.predictions.length,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);

    return NextResponse.json({ leaderboard });
  } catch {
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
