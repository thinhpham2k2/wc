export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireUser,
  validateNonNegativeScores,
  validatePredictionTiming,
  validateAllowDraw,
} from "@/lib/api-utils";

// PUT: Sửa dự đoán
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const result = await requireUser();
    if (result.error) return result.error;
    const { user } = result;

    const { id } = await params;
    const { predictedScoreA, predictedScoreB } = await request.json();

    if (predictedScoreA === undefined || predictedScoreB === undefined) {
      return NextResponse.json(
        { error: "predictedScoreA và predictedScoreB là bắt buộc" },
        { status: 400 }
      );
    }

    const scoreError = validateNonNegativeScores(predictedScoreA, predictedScoreB);
    if (scoreError) return scoreError;

    const prediction = await prisma.prediction.findUnique({
      where: { id },
      include: { match: true },
    });

    if (!prediction) {
      return NextResponse.json({ error: "Không tìm thấy dự đoán" }, { status: 404 });
    }

    if (prediction.userId !== user.id) {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
    }

    const timingError = validatePredictionTiming(prediction.match.kickoffTime);
    if (timingError) return timingError;

    const drawError = validateAllowDraw(prediction.match.allowDraw, predictedScoreA, predictedScoreB);
    if (drawError) return drawError;

    const updated = await prisma.prediction.update({
      where: { id },
      data: { predictedScoreA, predictedScoreB },
    });

    return NextResponse.json({ prediction: updated });
  } catch {
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
