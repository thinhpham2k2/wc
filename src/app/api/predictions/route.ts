export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireUser,
  findMatchOrFail,
  validateNonNegativeScores,
  validatePredictionTiming,
  validateAllowDraw,
} from "@/lib/api-utils";

// GET: Lấy danh sách predictions của user hiện tại
export async function GET() {
  try {
    const result = await requireUser();
    if (result.error) return result.error;
    const { user } = result;

    const predictions = await prisma.prediction.findMany({
      where: { userId: user.id },
      include: {
        match: {
          select: {
            teamA: true,
            teamB: true,
            kickoffTime: true,
            scoreA: true,
            scoreB: true,
            penaltyA: true,
            penaltyB: true,
            isCompleted: true,
            teamACrest: true,
            teamBCrest: true,
          },
        },
      },
      orderBy: { match: { kickoffTime: "desc" } },
    });

    return NextResponse.json({ predictions });
  } catch {
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

// POST: Tạo dự đoán
export async function POST(request: Request) {
  try {
    const result = await requireUser();
    if (result.error) return result.error;
    const { user } = result;

    const { matchId, predictedScoreA, predictedScoreB } = await request.json();

    if (!matchId || predictedScoreA === undefined || predictedScoreB === undefined) {
      return NextResponse.json(
        { error: "matchId, predictedScoreA, predictedScoreB là bắt buộc" },
        { status: 400 }
      );
    }

    const scoreError = validateNonNegativeScores(predictedScoreA, predictedScoreB);
    if (scoreError) return scoreError;

    const matchResult = await findMatchOrFail(matchId);
    if (matchResult.error) return matchResult.error;
    const { match } = matchResult;

    const timingError = validatePredictionTiming(match.kickoffTime);
    if (timingError) return timingError;

    const drawError = validateAllowDraw(match.allowDraw, predictedScoreA, predictedScoreB);
    if (drawError) return drawError;

    // Kiểm tra đã dự đoán chưa
    const existing = await prisma.prediction.findUnique({
      where: { userId_matchId: { userId: user.id, matchId } },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Bạn đã dự đoán trận này rồi. Dùng PUT để sửa." },
        { status: 409 }
      );
    }

    const prediction = await prisma.prediction.create({
      data: {
        userId: user.id,
        matchId,
        predictedScoreA,
        predictedScoreB,
      },
    });

    return NextResponse.json({ prediction }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
