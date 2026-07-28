import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  electionsTable,
  categoriesTable,
  candidatesTable,
  votesTable,
} from "@workspace/db";
import {
  CreateElectionBody,
  UpdateElectionBody,
  GetElectionParams,
  UpdateElectionParams,
  GetElectionResultsParams,
  GetElectionSummaryParams,
  ResetElectionVotesParams,
  ResetElectionVotesBody,
} from "@workspace/api-zod";
import bcrypt from "bcryptjs";
import { adminSettingsTable } from "@workspace/db";

const router: IRouter = Router();

// GET /elections
router.get("/elections", async (_req, res): Promise<void> => {
  const elections = await db
    .select()
    .from(electionsTable)
    .orderBy(electionsTable.createdAt);
  res.json(elections);
});

// POST /elections
router.post("/elections", async (req, res): Promise<void> => {
  const parsed = CreateElectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [election] = await db
    .insert(electionsTable)
    .values({ name: parsed.data.name, status: parsed.data.status ?? "draft" })
    .returning();
  res.status(201).json(election);
});

// GET /elections/:id
router.get("/elections/:id", async (req, res): Promise<void> => {
  const params = GetElectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [election] = await db
    .select()
    .from(electionsTable)
    .where(eq(electionsTable.id, params.data.id));
  if (!election) {
    res.status(404).json({ error: "Election not found" });
    return;
  }
  res.json(election);
});

// PATCH /elections/:id
router.patch("/elections/:id", async (req, res): Promise<void> => {
  const params = UpdateElectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateElectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Partial<{ name: string; status: string }> = {};
  if (parsed.data.name != null) updates.name = parsed.data.name;
  if (parsed.data.status != null) updates.status = parsed.data.status;

  const [election] = await db
    .update(electionsTable)
    .set(updates)
    .where(eq(electionsTable.id, params.data.id))
    .returning();
  if (!election) {
    res.status(404).json({ error: "Election not found" });
    return;
  }
  res.json(election);
});

// GET /elections/:id/results
router.get("/elections/:id/results", async (req, res): Promise<void> => {
  const params = GetElectionResultsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [election] = await db
    .select()
    .from(electionsTable)
    .where(eq(electionsTable.id, params.data.id));
  if (!election) {
    res.status(404).json({ error: "Election not found" });
    return;
  }

  const categories = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.electionId, params.data.id));

  const categoryResults = await Promise.all(
    categories.map(async (cat) => {
      const candidates = await db
        .select()
        .from(candidatesTable)
        .where(eq(candidatesTable.categoryId, cat.id));

      const voteCounts = await db
        .select({
          candidateId: votesTable.candidateId,
          count: sql<number>`cast(count(*) as int)`,
        })
        .from(votesTable)
        .where(eq(votesTable.categoryId, cat.id))
        .groupBy(votesTable.candidateId);

      const countMap = new Map(voteCounts.map((v) => [v.candidateId, v.count]));
      const totalVotes = voteCounts.reduce((s, v) => s + v.count, 0);

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        totalVotes,
        candidates: candidates.map((c) => {
          const voteCount = countMap.get(c.id) ?? 0;
          return {
            candidateId: c.id,
            candidateName: c.name,
            classSection: c.classSection,
            photoUrl: c.photoUrl ?? null,
            partyLogoUrl: c.partyLogoUrl ?? null,
            voteCount,
            percentage: totalVotes > 0 ? Math.round((voteCount / totalVotes) * 1000) / 10 : 0,
          };
        }),
      };
    })
  );

  // Count unique voters (unique sessionTokens per election)
  const voterCount = await db
    .select({ count: sql<number>`cast(count(distinct ${votesTable.sessionToken}) as int)` })
    .from(votesTable)
    .innerJoin(categoriesTable, eq(votesTable.categoryId, categoriesTable.id))
    .where(eq(categoriesTable.electionId, params.data.id));

  res.json({
    electionId: election.id,
    electionName: election.name,
    totalVoters: voterCount[0]?.count ?? 0,
    categories: categoryResults,
  });
});

// GET /elections/:id/summary
router.get("/elections/:id/summary", async (req, res): Promise<void> => {
  const params = GetElectionSummaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [election] = await db
    .select()
    .from(electionsTable)
    .where(eq(electionsTable.id, params.data.id));
  if (!election) {
    res.status(404).json({ error: "Election not found" });
    return;
  }

  const categories = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.electionId, params.data.id));

  const totalCandidates = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(candidatesTable)
    .innerJoin(categoriesTable, eq(candidatesTable.categoryId, categoriesTable.id))
    .where(eq(categoriesTable.electionId, params.data.id));

  const voterCount = await db
    .select({ count: sql<number>`cast(count(distinct ${votesTable.sessionToken}) as int)` })
    .from(votesTable)
    .innerJoin(categoriesTable, eq(votesTable.categoryId, categoriesTable.id))
    .where(eq(categoriesTable.electionId, params.data.id));

  const categorySummaries = await Promise.all(
    categories.map(async (cat) => {
      const voteCounts = await db
        .select({
          candidateId: votesTable.candidateId,
          count: sql<number>`cast(count(*) as int)`,
        })
        .from(votesTable)
        .where(eq(votesTable.categoryId, cat.id))
        .groupBy(votesTable.candidateId);

      const totalVotes = voteCounts.reduce((s, v) => s + v.count, 0);
      let leadingCandidate: string | null = null;

      if (voteCounts.length > 0) {
        const top = voteCounts.reduce((a, b) => (a.count > b.count ? a : b));
        const [cand] = await db
          .select()
          .from(candidatesTable)
          .where(eq(candidatesTable.id, top.candidateId));
        leadingCandidate = cand?.name ?? null;
      }

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        totalVotes,
        leadingCandidate,
      };
    })
  );

  res.json({
    electionId: election.id,
    electionName: election.name,
    status: election.status,
    totalCategories: categories.length,
    totalCandidates: totalCandidates[0]?.count ?? 0,
    totalVoters: voterCount[0]?.count ?? 0,
    categorySummaries,
  });
});

// DELETE /elections/:id/votes
router.delete("/elections/:id/votes", async (req, res): Promise<void> => {
  const params = ResetElectionVotesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = ResetElectionVotesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Verify admin PIN
  const [settings] = await db.select().from(adminSettingsTable);
  if (!settings) {
    res.status(401).json({ error: "Admin not configured" });
    return;
  }
  const valid = await bcrypt.compare(parsed.data.pin, settings.pinHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid PIN" });
    return;
  }

  const [election] = await db
    .select()
    .from(electionsTable)
    .where(eq(electionsTable.id, params.data.id));
  if (!election) {
    res.status(404).json({ error: "Election not found" });
    return;
  }

  // Delete all votes for this election's categories
  const cats = await db
    .select({ id: categoriesTable.id })
    .from(categoriesTable)
    .where(eq(categoriesTable.electionId, params.data.id));

  for (const cat of cats) {
    await db.delete(votesTable).where(eq(votesTable.categoryId, cat.id));
  }

  res.json({ message: "All votes reset for this election" });
});

export default router;
