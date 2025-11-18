"use node";

import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import Firecrawl from "@mendable/firecrawl-js";

async function ensureDocMember(ctx: any, docId: any) {
  const doc = await ctx.runQuery(api.docs.getDoc, { docId });
  if (!doc) throw new Error("doc not found");
  return doc;
}


export const scrapeUrl = action({
  args: { docId: v.id("docs"), url: v.string() },
  handler: async (ctx, { docId, url }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    const doc = await ensureDocMember(ctx, docId);

    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) throw new Error("FIRECRAWL_API_KEY not set in Convex env");

    // Consume 1 scrape credit for this workspace via credits.consume
    const consumeResult = await ctx.runMutation(api.credits.consume, {
      workspaceId: doc.workspaceId,
      amount: 1,
    });

    if (!consumeResult.ok) {
      if (consumeResult.code === "insufficient") {
        throw new Error("Insufficient credits to scrape this URL.");
      }
      throw new Error("No credits configured for this workspace.");
    }

    const jobId = await ctx.runMutation(api.crawlJobs.createCrawlJob, {
      docId,
      url,
    });

    try {
      const firecrawl = new Firecrawl({ apiKey });
      const result = await firecrawl.scrape(url, { formats: ["markdown"] });

      if (!result || !result.markdown) {
        await ctx.runMutation(api.crawlJobs.updateJob, {
          jobId,
          status: "error",
          error: "Scrape failed - no markdown returned",
        });
        throw new Error("Firecrawl scrape failed");
      }

      const markdown = result.markdown || "";
      await ctx.runMutation(api.crawlJobs.storePage, { jobId, url, markdown });
      await ctx.runMutation(api.crawlJobs.updateJob, {
        jobId,
        status: "done",
        resultCount: 1,
      });

      return { ok: true, markdown };
    } catch (error: any) {
      await ctx.runMutation(api.crawlJobs.updateJob, {
        jobId,
        status: "error",
        error: error.message || "Unknown error",
      });
      throw error;
    }
  },
});
