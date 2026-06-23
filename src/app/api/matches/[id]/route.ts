export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleAuthError, findMatchOrFail } from "@/lib/api-utils";

// PUT: Cập nhật trận đấu
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = await request.json();

    const result = await findMatchOrFail(id);
    if (result.error) return result.error;
    const { match } = result;

    const updated = await prisma.match.update({
      where: { id },
      data: {
        teamA: data.teamA ?? match.teamA,
        teamB: data.teamB ?? match.teamB,
        kickoffTime: data.kickoffTime ? new Date(data.kickoffTime) : match.kickoffTime,
        allowDraw: data.allowDraw ?? match.allowDraw,
      },
    });

    return NextResponse.json({ match: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}

// DELETE: Xóa trận đấu
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const result = await findMatchOrFail(id);
    if (result.error) return result.error;

    // Xóa predictions trước rồi xóa match
    await prisma.prediction.deleteMany({ where: { matchId: id } });
    await prisma.match.delete({ where: { id } });

    return NextResponse.json({ message: "Đã xóa trận" });
  } catch (error) {
    return handleAuthError(error);
  }
}
