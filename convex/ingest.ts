import { action, query, mutation } from "./_generated/server";
import { api } from "./_generated/api";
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

export const listPages = query({
  args: { docId: v.id("docs") },
  handler: async (ctx, { docId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await ensureDocMember(ctx, docId, userId);
    const jobs = await ctx.db
      .query("crawl_jobs")
      .withIndex("by_doc", (q) => q.eq("docId", docId))
      .collect();
    const pages = (
      await Promise.all(
        jobs.map((j) =>
          ctx.db
            .query("pages")
            .withIndex("by_job", (q) => q.eq("crawlJobId", j._id))
            .collect(),
        ),
      )
    ).flat();
    return pages.map((p) => ({ _id: p._id, url: p.url }));
  },
});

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

export const scrapeUrl = action({
  args: { docId: v.id("docs"), url: v.string() },
  handler: async (ctx, { docId, url }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    await ensureDocMember(ctx, docId, userId);

    const apiKey = (globalThis as any).process?.env?.FIRECRAWL_API_KEY as
      | string
      | undefined;
    if (!apiKey) throw new Error("FIRECRAWL_API_KEY not set in Convex env");

    const jobId = await ctx.runMutation(api.ingest.createCrawlJob, {
      docId,
      url,
    });

    const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ url, formats: ["markdown"] }),
    });

    if (!res.ok) {
      const text = await res.text();
      await ctx.runMutation(api.ingest.updateJob, {
        jobId,
        status: "error",
        error: text,
      });
      throw new Error(`Firecrawl scrape failed: ${text}`);
    }

    const json: any = await res.json();
    let markdown = "";
    if (json?.markdown) markdown = json.markdown;
    else if (Array.isArray(json?.data) && json.data[0]?.markdown) markdown = json.data[0].markdown;
    else if (json?.data?.markdown) markdown = json.data.markdown;
    else markdown = JSON.stringify(json);

    await ctx.runMutation(api.ingest.storePage, { jobId, url, markdown });

    await ctx.runMutation(api.ingest.updateJob, {
      jobId,
      status: "done",
      resultCount: 1,
    });

    return { ok: true };
  },
});
