import { db } from "@/lib/db";

export const CONTENT_TYPES = ["bulletin", "article", "library"];

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.filter(Boolean).join(", ");
  return tags || null;
}

function formatItem(item, bookmarked = false) {
  return {
    ...item,
    tags: item.tags ? item.tags.split(",").map((tag) => tag.trim()).filter(Boolean) : [],
    bookmarked,
    file_path: item.file_path || (item.file_id ? `/uploads/${item.file_id}` : null),
  };
}

export function contentQuery({ type, q, category, includeDrafts = false, featured = false } = {}) {
  let query = db("resources as r")
    .select(
      "r.*",
      "c.name as category_name",
      "c.slug as category_slug",
      "c.color as category_color"
    )
    .leftJoin("resource_categories as c", "r.category_id", "c.id")
    .whereIn("r.content_type", type ? [type] : CONTENT_TYPES);

  if (!includeDrafts) query = query.where("r.status", "published").where("r.is_active", 1);
  if (category && category !== "all") query = query.where("r.category_id", category);
  if (featured) query = query.where("r.is_featured", 1);
  if (q) {
    const term = `%${q}%`;
    query = query.where((builder) =>
      builder.where("r.title", "like", term)
        .orWhere("r.excerpt", "like", term)
        .orWhere("r.content", "like", term)
        .orWhere("r.tags", "like", term)
    );
  }

  return query.orderBy("r.published_at", "desc").orderBy("r.created_at", "desc");
}

export async function listContent(options = {}, userId = null) {
  const rows = await contentQuery(options);
  let bookmarkedIds = new Set();
  if (userId && rows.length) {
    const bookmarks = await db("content_bookmarks")
      .where("user_id", userId)
      .whereIn("resource_id", rows.map((row) => row.id))
      .select("resource_id");
    bookmarkedIds = new Set(bookmarks.map((bookmark) => bookmark.resource_id));
  }
  return rows.map((row) => formatItem(row, bookmarkedIds.has(row.id)));
}

export async function getContent(id, userId = null, includeDrafts = false) {
  let query = contentQuery({ includeDrafts }).where("r.id", id).first();
  const row = await query;
  if (!row) return null;
  const bookmarked = userId
    ? Boolean(await db("content_bookmarks").where({ resource_id: id, user_id: userId }).first())
    : false;
  return formatItem(row, bookmarked);
}

export async function saveContent(data, userId, id = null) {
  const type = CONTENT_TYPES.includes(data.content_type) ? data.content_type : "library";
  const payload = {
    title: data.title?.trim(),
    content_type: type,
    category_id: data.category_id || null,
    tags: normalizeTags(data.tags),
    description: data.description || null,
    excerpt: data.excerpt || data.description || null,
    content: data.content || null,
    cover_image_path: data.cover_image_path || null,
    status: data.status === "draft" ? "draft" : "published",
    is_featured: Boolean(data.is_featured),
    published_at: data.status === "draft" ? null : (data.published_at || new Date()),
    is_active: data.status === "draft" ? 0 : 1,
  };

  if (data.file_id) payload.file_id = data.file_id;
  if (data.file_path) payload.file_path = data.file_path;

  if (!payload.title) throw new Error("Title is required");
  if (type === "library" && !id && !payload.file_id && !payload.file_path) {
    throw new Error("A PDF file is required for a new library book");
  }

  if (id) {
    await db("resources").where({ id }).update(payload);
    return getContent(id, userId, true);
  }

  const [createdId] = await db("resources").insert({ ...payload, created_by: userId });
  return getContent(createdId, userId, true);
}

export async function deleteContent(id) {
  return db("resources").where({ id }).delete();
}
