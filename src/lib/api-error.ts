import { NextResponse } from "next/server";

export function handleApiError(error: unknown, context: string): NextResponse {
  if (error instanceof Error) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    if (error.message === "Forbidden") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
    }
  }

  console.error(`[${context}]`, error);
  return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
}
