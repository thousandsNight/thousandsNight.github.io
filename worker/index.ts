interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number; changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

interface AssetsFetcher {
  fetch(input: Request | string): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsFetcher;
  DB?: D1Database;
  ADMIN_TOKEN?: string;
}

interface CommentRow {
  id: number;
  slug: string;
  parent_id: number | null;
  author: string;
  email_hash: string;
  website: string;
  content: string;
  is_admin: number;
  created_at: string;
}

let schemaReady = false;

async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL,
        parent_id INTEGER DEFAULT NULL,
        author TEXT NOT NULL,
        email_hash TEXT NOT NULL DEFAULT '',
        website TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0,
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_comments_slug_created
      ON comments (slug, created_at ASC)
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS page_views (
        slug TEXT PRIMARY KEY,
        views INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
      )
    `),
  ]);
  schemaReady = true;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function normalizeSlug(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed.length > 200) return null;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function normalizeWebsite(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return "";
  }
  return "";
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function isAuthorizedAdmin(request: Request, env: Env): boolean {
  const expected = env.ADMIN_TOKEN?.trim();
  if (!expected) return false;
  const auth = request.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return false;
  const token = auth.slice("Bearer ".length).trim();
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

async function handleGetComments(request: Request, db: D1Database): Promise<Response> {
  const url = new URL(request.url);
  const slug = normalizeSlug(url.searchParams.get("slug"));
  if (!slug) {
    return json({ error: "缺少有效的文章路径参数" }, 400);
  }

  const [commentsRes, viewsRow] = await Promise.all([
    db
      .prepare(
        `SELECT id, slug, parent_id, author, email_hash, website, content, is_admin, created_at
         FROM comments
         WHERE slug = ?
         ORDER BY created_at ASC, id ASC`
      )
      .bind(slug)
      .all<CommentRow>(),
    db
      .prepare(`SELECT views FROM page_views WHERE slug = ?`)
      .bind(slug)
      .first<{ views: number }>(),
  ]);

  return json({
    comments: commentsRes.results,
    views: viewsRow?.views ?? 0,
  });
}

async function handlePostComment(
  request: Request,
  env: Env,
  db: D1Database
): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "请求体格式无效" }, 400);
  }

  // Honeypot field: silently ignore automated bot submissions
  if (typeof body.hp === "string" && body.hp.trim().length > 0) {
    return json({ ok: true }, 201);
  }

  const slug = normalizeSlug(body.slug);
  if (!slug) {
    return json({ error: "文章路径无效" }, 400);
  }

  const author = typeof body.author === "string" ? body.author.trim() : "";
  if (author.length < 1 || author.length > 32) {
    return json({ error: "昵称长度需在 1 到 32 个字符之间" }, 400);
  }

  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (content.length < 1 || content.length > 2000) {
    return json({ error: "评论内容需在 1 到 2000 个字符之间" }, 400);
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 120) {
    return json({ error: "邮箱地址过长" }, 400);
  }
  const emailHash = email ? (await sha256Hex(email)).slice(0, 16) : "";
  const website = normalizeWebsite(body.website);

  let parentId: number | null = null;
  if (body.parent_id !== undefined && body.parent_id !== null && body.parent_id !== "") {
    const parsed = Number(body.parent_id);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return json({ error: "回复目标无效" }, 400);
    }
    const parent = await db
      .prepare(`SELECT id, parent_id FROM comments WHERE id = ? AND slug = ?`)
      .bind(parsed, slug)
      .first<{ id: number; parent_id: number | null }>();
    if (!parent) {
      return json({ error: "回复的评论不存在" }, 404);
    }
    // Keep replies to 2 levels max: replying to a reply attaches to its top-level parent
    parentId = parent.parent_id ?? parent.id;
  }

  const isAdmin = isAuthorizedAdmin(request, env) ? 1 : 0;

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = (await sha256Hex(ip)).slice(0, 24);

  if (!isAdmin) {
    const recent = await db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM comments
         WHERE ip_hash = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-60 seconds')`
      )
      .bind(ipHash)
      .first<{ cnt: number }>();

    if ((recent?.cnt ?? 0) >= 3) {
      return json({ error: "评论过于频繁，请稍后再试" }, 429);
    }
  }

  const insertResult = await db
    .prepare(
      `INSERT INTO comments (slug, parent_id, author, email_hash, website, content, is_admin, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(slug, parentId, author, emailHash, website, content, isAdmin, ipHash)
    .run();

  const newId = insertResult.meta.last_row_id;
  const created = await db
    .prepare(
      `SELECT id, slug, parent_id, author, email_hash, website, content, is_admin, created_at
       FROM comments
       WHERE id = ?`
    )
    .bind(newId)
    .first<CommentRow>();

  return json({ comment: created }, 201);
}

async function handleDeleteComment(
  idStr: string,
  request: Request,
  env: Env,
  db: D1Database
): Promise<Response> {
  if (!isAuthorizedAdmin(request, env)) {
    return json({ error: "未授权操作" }, 401);
  }

  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return json({ error: "评论 ID 无效" }, 400);
  }

  await db.batch([
    db.prepare(`DELETE FROM comments WHERE parent_id = ?`).bind(id),
    db.prepare(`DELETE FROM comments WHERE id = ?`).bind(id),
  ]);

  return json({ ok: true });
}

async function handlePostView(request: Request, db: D1Database): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "请求体格式无效" }, 400);
  }

  const slug = normalizeSlug(body.slug);
  if (!slug) {
    return json({ error: "文章路径无效" }, 400);
  }

  await db
    .prepare(
      `INSERT INTO page_views (slug, views, updated_at)
       VALUES (?, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
       ON CONFLICT(slug) DO UPDATE SET
         views = views + 1,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`
    )
    .bind(slug)
    .run();

  const row = await db
    .prepare(`SELECT views FROM page_views WHERE slug = ?`)
    .bind(slug)
    .first<{ views: number }>();

  return json({ views: row?.views ?? 1 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      if (url.pathname === "/api/admin/verify" && request.method === "POST") {
        return json({ ok: isAuthorizedAdmin(request, env) }, isAuthorizedAdmin(request, env) ? 200 : 401);
      }

      if (!env.DB) {
        return json({ error: "评论数据库尚未绑定，请先在 Cloudflare 绑定 D1 数据库 (DB)" }, 503);
      }

      try {
        await ensureSchema(env.DB);

        if (url.pathname === "/api/comments") {
          if (request.method === "GET") {
            return await handleGetComments(request, env.DB);
          }
          if (request.method === "POST") {
            return await handlePostComment(request, env, env.DB);
          }
          return json({ error: "Method Not Allowed" }, 405);
        }

        const deleteMatch = /^\/api\/comments\/(\d+)$/.exec(url.pathname);
        if (deleteMatch) {
          if (request.method === "DELETE") {
            return await handleDeleteComment(deleteMatch[1], request, env, env.DB);
          }
          return json({ error: "Method Not Allowed" }, 405);
        }

        if (url.pathname === "/api/views") {
          if (request.method === "POST") {
            return await handlePostView(request, env.DB);
          }
          return json({ error: "Method Not Allowed" }, 405);
        }

        return json({ error: "API route not found" }, 404);
      } catch (err) {
        console.error("Worker API error:", err);
        return json({ error: "服务器处理请求时出错" }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
