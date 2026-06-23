export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  handleAuthError,
  findMatchOrFail,
  validateNonNegativeScores,
  scorePredictionsForMatch,
} from "@/lib/api-utils";

// PUT: Cập nhật kết quả trận đấu + tính điểm ngay lập tức
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { scoreA, scoreB, penaltyA, penaltyB } = await request.json();

    if (scoreA === undefined || scoreB === undefined) {
      return NextResponse.json(
        { error: "scoreA và scoreB là bắt buộc" },
        { status: 400 }
      );
    }

    const scoreError = validateNonNegativeScores(scoreA, scoreB);
    if (scoreError) return scoreError;

    if ((penaltyA !== undefined && penaltyA < 0) || (penaltyB !== undefined && penaltyB < 0)) {
      return NextResponse.json(
        { error: "Tỉ số penalty không được âm" },
        { status: 400 }
      );
    }

    const result = await findMatchOrFail(id);
    if (result.error) return result.error;

    // Cập nhật kết quả
    await prisma.match.update({
      where: { id },
      data: {
        scoreA,
        scoreB,
        penaltyA: penaltyA ?? null,
        penaltyB: penaltyB ?? null,
        isCompleted: true,
      },
    });

    // Tính điểm cho tất cả predictions của trận này
    const predictionsScored = await scorePredictionsForMatch(id, scoreA, scoreB);

    return NextResponse.json({
      message: "Đã cập nhật kết quả và tính điểm",
      matchId: id,
      scoreA,
      scoreB,
      penaltyA: penaltyA ?? null,
      penaltyB: penaltyB ?? null,
      predictionsScored,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
