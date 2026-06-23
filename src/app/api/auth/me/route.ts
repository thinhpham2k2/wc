export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getUser();

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("[Auth Me]", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
