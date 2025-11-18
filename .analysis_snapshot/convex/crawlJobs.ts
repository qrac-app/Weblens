import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

async function ensureDocMember(ctx: any, docId: any, userId: any) {
  const doc = await ctx.db.get(docId);
  if (!doc) throw new Error("doc not found");
  const ws = await ctx.db.get(doc.workspaceId);
  if (!ws) throw new Error("workspace not found");
  if (ws.ownerId === userId) return doc;
  const member = await ctx.db
    .query("members")
    .withIndex("by_workspace", (q: any) => q.eq("workspaceId", doc.workspaceId))
    .filter((q: any) => q.eq(q.field("userId"), userId))
    .first();
  if (!member) throw new Error("forbidden");
  return doc;
}

export const createCrawlJob = mutation({
  args: { docId: v.id("docs"), url: v.string() },
  handler: async (ctx, { docId, url }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    await ensureDocMember(ctx, docId, userId);
    const jobId = await ctx.db.insert("crawl_jobs", {
      docId,
      url,
      status: "running",
      updatedAt: Date.now(),
    });
    return jobId;
  },
});

export const storePage = mutation({
  args: {
    jobId: v.id("crawl_jobs"),
    url: v.string(),
    markdown: v.string(),
  },
  handler: async (ctx, { jobId, url, markdown }) => {
    await ctx.db.insert("pages", { crawlJobId: jobId, url, markdown, metadata: undefined });
  },
});

export const updateJob = mutation({
  args: {
    jobId: v.id("crawl_jobs"),
    status: v.string(),
    resultCount: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, { jobId, status, resultCount, error }) => {
    await ctx.db.patch(jobId, { status, resultCount, error, updatedAt: Date.now() });
  },
});
