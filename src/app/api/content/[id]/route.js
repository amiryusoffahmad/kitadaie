import { NextResponse } from "next/server";
import { getSession, requireContentAdmin } from "@/server/content/authorization";
import { deleteContent, getContent, saveContent } from "@/server/content/content-service";

export async function GET(request, { params }) {
  try {
    const session = await getSession();
    const item = await getContent((await params).id, session?.user?.id);
    if (!item) return NextResponse.json({ success: false, error: "Content not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error("Error fetching content item:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch content" }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const permission = await requireContentAdmin();
    if (permission.error) return NextResponse.json({ success: false, error: permission.error }, { status: permission.status });
    const data = await saveContent(await request.json(), permission.session.user.id, (await params).id);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error updating content:", error);
    const isDatabaseError = typeof error?.code === "string" && error.code.startsWith("ER_");
    return NextResponse.json(
      { success: false, error: isDatabaseError ? "Failed to update content" : (error.message || "Failed to update content") },
      { status: isDatabaseError ? 500 : 400 },
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const permission = await requireContentAdmin();
    if (permission.error) return NextResponse.json({ success: false, error: permission.error }, { status: permission.status });
    await deleteContent((await params).id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting content:", error);
    return NextResponse.json({ success: false, error: "Failed to delete content" }, { status: 500 });
  }
}
