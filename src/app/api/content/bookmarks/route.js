import { NextResponse } from "next/server";
import { getSession } from "@/server/content/authorization";
import { db } from "@/lib/db";

async function authenticatedUser() {
  const session = await getSession();
  return session?.user || null;
}

export async function GET() {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const rows = await db("content_bookmarks as b")
    .join("resources as r", "r.id", "b.resource_id")
    .where("b.user_id", user.id)
    .select("r.id", "r.title", "r.content_type", "r.cover_image_path", "r.created_at");
  return NextResponse.json({ success: true, data: rows });
}

export async function POST(request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { resource_id } = await request.json();
  if (!resource_id) return NextResponse.json({ success: false, error: "resource_id is required" }, { status: 400 });
  await db("content_bookmarks").insert({ resource_id, user_id: user.id }).onConflict(["resource_id", "user_id"]).ignore();
  return NextResponse.json({ success: true });
}

export async function DELETE(request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  await db("content_bookmarks").where({ resource_id: searchParams.get("resource_id"), user_id: user.id }).delete();
  return NextResponse.json({ success: true });
}
