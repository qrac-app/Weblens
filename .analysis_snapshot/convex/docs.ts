import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

async function ensureWorkspaceMember(ctx: any, workspaceId: any, userId: any) {
  const ws = await ctx.db.get(workspaceId);
  if (!ws) throw new Error("workspace not found");
  if (ws.ownerId === userId) return;
  const member = await ctx.db
    .query("members")
    .withIndex("by_workspace", (q: any) => q.eq("workspaceId", workspaceId))
    .filter((q: any) => q.eq(q.field("userId"), userId))
    .first();
  if (!member) throw new Error("forbidden");
}

async function ensureDocMember(ctx: any, docId: any, userId: any) {
  const doc = await ctx.db.get(docId);
  if (!doc) throw new Error("doc not found");
  await ensureWorkspaceMember(ctx, doc.workspaceId, userId);
  return doc;
}

export const createDoc = mutation({
  args: { workspaceId: v.id("workspaces"), title: v.string() },
  handler: async (ctx, { workspaceId, title }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    await ensureWorkspaceMember(ctx, workspaceId, userId);
    const docId = await ctx.db.insert("docs", {
      workspaceId,
      title,
      content: "",
      status: "draft",
      publishedSlug: undefined,
      updatedAt: Date.now(),
    });
    return docId;
  },
});

export const listDocsInWorkspace = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await ensureWorkspaceMember(ctx, workspaceId, userId);
    return await ctx.db
      .query("docs")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();
  },
});

export const getDoc = query({
  args: { docId: v.id("docs") },
  handler: async (ctx, { docId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const doc = await ensureDocMember(ctx, docId, userId);
    return doc;
  },
});

export const updateDocContent = mutation({
  args: { docId: v.id("docs"), content: v.string(), title: v.optional(v.string()) },
  handler: async (ctx, { docId, content, title }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    const doc = await ensureDocMember(ctx, docId, userId);
    await ctx.db.patch(doc._id, {
      content,
      title: title ?? doc.title,
      updatedAt: Date.now(),
    });
  },
});

export const publishDoc = mutation({
  args: { docId: v.id("docs"), slug: v.string() },
  handler: async (ctx, { docId, slug }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    const doc = await ensureDocMember(ctx, docId, userId);

    // Consume 1 publish credit for this workspace
    const credits = await ctx.db
      .query("credits")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", doc.workspaceId))
      .first();

    if (!credits || credits.balance < 1) {
      throw new Error("Insufficient publish credits");
    }

    await ctx.db.patch(credits._id, {
      balance: credits.balance - 1,
      updatedAt: Date.now(),
    });

    await ctx.db.patch(doc._id, {
      status: "published",
      publishedSlug: slug,
      updatedAt: Date.now(),
    });
  },
});

export const getDocBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const doc = await ctx.db
      .query("docs")
      .withIndex("by_slug", (q) => q.eq("publishedSlug", slug))
      .first();
    if (!doc || doc.status !== "published") return null;
    return doc;
  },
});
