import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const ping = mutation({
  args: { docId: v.id("docs") },
  handler: async (ctx, { docId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_doc", (q) => q.eq("docId", docId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, { ts: Date.now() });
    } else {
      await ctx.db.insert("presence", { docId, userId, cursor: undefined, ts: Date.now() });
    }
  },
});

export const list = query({
  args: { docId: v.id("docs") },
  handler: async (ctx, { docId }) => {
    const items = await ctx.db
      .query("presence")
      .withIndex("by_doc", (q) => q.eq("docId", docId))
      .collect();
    // Expire after 30s
    const fresh = items.filter((p) => Date.now() - p.ts < 30_000);
    return fresh.map((p) => ({ userId: p.userId }));
  },
});
