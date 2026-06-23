import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { calculatePoints } from "@/lib/scoring";
import { UserPayload } from "@/types";

export function handleAuthError(error: unknown): NextResponse {
  if (error instanceof Error && error.message === "Unauthorized") {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }
  if (error instanceof Error && error.message === "Forbidden") {
    return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
  }
  return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
}

export async function requireUser(): Promise<
  { user: UserPayload; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }) };
  }
  return { user };
}

export function validateNonNegativeScores(
  scoreA: number,
  scoreB: number,
  label = "Tỉ số"
): NextResponse | null {
  if (scoreA < 0 || scoreB < 0) {
    return NextResponse.json(
      { error: `${label} không được âm` },
      { status: 400 }
    );
  }
  return null;
}

export async function findMatchOrFail(id: string) {
  const match = await prisma.match.findUnique({ where: { id } });
  if (!match) {
    return { match: null as never, error: NextResponse.json({ error: "Không tìm thấy trận" }, { status: 404 }) };
  }
  return { match, error: null };
}

export function validatePredictionTiming(kickoffTime: Date): NextResponse | null {
  if (new Date() >= kickoffTime) {
    return NextResponse.json(
      { error: "Trận đã bắt đầu, không thể dự đoán" },
      { status: 403 }
    );
  }
  return null;
}

export function validateAllowDraw(
  allowDraw: boolean,
  scoreA: number,
  scoreB: number
): NextResponse | null {
  if (!allowDraw && scoreA === scoreB) {
    return NextResponse.json(
      { error: "Trận này không cho phép kết quả hòa" },
      { status: 400 }
    );
  }
  return null;
}

export async function scorePredictionsForMatch(
  matchId: string,
  actualScoreA: number,
  actualScoreB: number
): Promise<number> {
  const predictions = await prisma.prediction.findMany({
    where: { matchId },
  });

  for (const prediction of predictions) {
    const points = calculatePoints(
      prediction.predictedScoreA,
      prediction.predictedScoreB,
      actualScoreA,
      actualScoreB
    );

    await prisma.prediction.update({
      where: { id: prediction.id },
      data: { points },
    });
  }

  return predictions.length;
}
