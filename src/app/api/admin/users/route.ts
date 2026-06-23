export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

// GET: Danh sách tất cả users (Admin)
export async function GET() {
  try {
    await requireAdmin();

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        username: true,
        isAdmin: true,
        inviteToken: true,
        inviteExpiry: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    // Không trả về passwordHash thật, chỉ trả boolean
    const sanitized = users.map((u) => ({
      ...u,
      passwordHash: u.passwordHash ? "[set]" : null,
    }));

    return NextResponse.json({ users: sanitized });
  } catch (error) {
    return handleApiError(error, "Admin Users GET");
  }
}
