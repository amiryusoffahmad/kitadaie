/** @param { import("knex").Knex } knex */
exports.up = async function (knex) {
  if (await knex.schema.hasColumn("resources", "file_id")) {
    await knex.schema.alterTable("resources", (table) => table.string("file_id", 255).nullable().alter());
  }
  if (!(await knex.schema.hasColumn("resources", "file_path"))) {
    await knex.schema.alterTable("resources", (table) => table.string("file_path", 500).nullable());
  }

  const additions = [
    ["content_type", (table) => table.string("content_type", 24).notNullable().defaultTo("library")],
    ["slug", (table) => table.string("slug", 255).nullable()],
    ["excerpt", (table) => table.text("excerpt").nullable()],
    ["content", (table) => table.text("content").nullable()],
    ["cover_image_path", (table) => table.string("cover_image_path", 500).nullable()],
    ["status", (table) => table.string("status", 16).notNullable().defaultTo("published")],
    ["is_featured", (table) => table.boolean("is_featured").notNullable().defaultTo(false)],
    ["published_at", (table) => table.timestamp("published_at").nullable()],
  ];

  for (const [column, add] of additions) {
    if (!(await knex.schema.hasColumn("resources", column))) {
      await knex.schema.alterTable("resources", add);
    }
  }

  await knex.raw(`
    UPDATE resources r
    LEFT JOIN resource_categories c ON c.id = r.category_id
    SET r.content_type = CASE
      WHEN c.slug = 'bulletin' THEN 'bulletin'
      WHEN c.slug IN ('article', 'articles') THEN 'article'
      ELSE 'library'
    END,
    r.status = CASE WHEN r.is_active = 1 THEN 'published' ELSE 'draft' END,
    r.published_at = CASE WHEN r.is_active = 1 THEN COALESCE(r.created_at, CURRENT_TIMESTAMP) ELSE NULL END
  `);

  if (!(await knex.schema.hasTable("content_bookmarks"))) {
    await knex.schema.createTable("content_bookmarks", (table) => {
      table.bigIncrements("id").primary();
      // resources.id is a signed INT in the existing schema. MySQL requires
      // referenced and referencing columns to have the same signedness.
      table.integer("resource_id").notNullable();
      table.string("user_id", 36).notNullable();
      table.timestamp("created_at").defaultTo(knex.fn.now());
      table.unique(["resource_id", "user_id"], "content_bookmarks_resource_user_unique");
      table.index(["user_id"], "content_bookmarks_user_idx");
    });
  }

  // The migration may be retried after a MySQL DDL failure. Normalize a
  // partially-created table before adding the constraint.
  if (await knex.schema.hasTable("content_bookmarks")) {
    await knex.raw("ALTER TABLE content_bookmarks MODIFY resource_id int NOT NULL");
    const [foreignKeys] = await knex.raw(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.REFERENTIAL_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE()
        AND TABLE_NAME = 'content_bookmarks'
        AND CONSTRAINT_NAME = 'content_bookmarks_resource_id_foreign'
    `);
    if (!foreignKeys.length) {
      await knex.raw(`
        ALTER TABLE content_bookmarks
        ADD CONSTRAINT content_bookmarks_resource_id_foreign
        FOREIGN KEY (resource_id) REFERENCES resources (id) ON DELETE CASCADE
      `);
    }
  }
};

/** @param { import("knex").Knex } knex */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("content_bookmarks");
  for (const column of [
    "published_at",
    "is_featured",
    "status",
    "cover_image_path",
    "content",
    "excerpt",
    "slug",
    "content_type",
  ]) {
    if (await knex.schema.hasColumn("resources", column)) {
      await knex.schema.alterTable("resources", (table) => table.dropColumn(column));
    }
  }
};
