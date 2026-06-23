export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearAuthCookie();
    return NextResponse.json({ message: "Đã đăng xuất" });
  } catch (error) {
    console.error("[Auth Logout]", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
