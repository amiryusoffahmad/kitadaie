import { NextResponse } from "next/server";
import { getSession, requireContentAdmin } from "@/server/content/authorization";
import { CONTENT_TYPES, listContent, saveContent } from "@/server/content/content-service";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || undefined;
    if (type && !CONTENT_TYPES.includes(type)) {
      return NextResponse.json({ success: false, error: "Invalid content type" }, { status: 400 });
    }
    const includeDrafts = searchParams.get("includeDrafts") === "true";
    const permission = includeDrafts ? await requireContentAdmin() : null;
    if (permission?.error) return NextResponse.json({ success: false, error: permission.error }, { status: permission.status });
    const session = permission?.session || await getSession();
    const data = await listContent({
      type,
      q: searchParams.get("q") || undefined,
      category: searchParams.get("category") || undefined,
      featured: searchParams.get("featured") === "true",
      includeDrafts,
    }, session?.user?.id);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error fetching content:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch content" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const permission = await requireContentAdmin();
    if (permission.error) return NextResponse.json({ success: false, error: permission.error }, { status: permission.status });
    const data = await saveContent(await request.json(), permission.session.user.id);
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    console.error("Error creating content:", error);
    const isDatabaseError = typeof error?.code === "string" && error.code.startsWith("ER_");
    return NextResponse.json(
      { success: false, error: isDatabaseError ? "Failed to create content" : (error.message || "Failed to create content") },
      { status: isDatabaseError ? 500 : 400 },
    );
  }
}
