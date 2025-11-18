import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const consume = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    amount: v.number(),
  },
  handler: async (ctx, { workspaceId, amount }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");

    const ws = await ctx.db.get(workspaceId);
    if (!ws) throw new Error("workspace not found");

    if (ws.ownerId !== userId) {
      const member = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
        .filter((q) => q.eq(q.field("userId"), userId))
        .first();
      if (!member) throw new Error("forbidden");
    }

    const credits = await ctx.db
      .query("credits")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .first();

    if (!credits) {
      return { ok: false as const, code: "no_credits" as const };
    }

    if (credits.balance < amount) {
      return {
        ok: false as const,
        code: "insufficient" as const,
        balance: credits.balance,
      };
    }

    const newBalance = credits.balance - amount;

    await ctx.db.patch(credits._id, {
      balance: newBalance,
      updatedAt: Date.now(),
    });

    return {
      ok: true as const,
      balance: newBalance,
    };
  },
});
