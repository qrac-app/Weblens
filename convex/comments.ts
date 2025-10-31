import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

async function ensureDocMember(ctx: any, docId: any, userId: any) {
  const doc = await ctx.db.get(docId);
  if (!doc) throw new Error("doc not found");
  const ws = await ctx.db.get(doc.workspaceId);
  if (!ws) throw new Error("workspace not found");
  if (ws.ownerId === userId) return;
  const member = await ctx.db
    .query("members")
    .withIndex("by_workspace", (q: any) => q.eq("workspaceId", doc.workspaceId))
    .filter((q: any) => q.eq(q.field("userId"), userId))
    .first();
  if (!member) throw new Error("forbidden");
}

export const list = query({
  args: { docId: v.id("docs") },
  handler: async (ctx, { docId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await ensureDocMember(ctx, docId, userId);
    const items = await ctx.db.query("comments").withIndex("by_doc", (q) => q.eq("docId", docId)).collect();
    return items.sort((a, b) => a.createdAt - b.createdAt);
  },
});

export const add = mutation({
  args: { docId: v.id("docs"), text: v.string() },
  handler: async (ctx, { docId, text }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    await ensureDocMember(ctx, docId, userId);
    await ctx.db.insert("comments", {
      docId,
      authorId: userId,
      text,
      createdAt: Date.now(),
    });
  },
});
