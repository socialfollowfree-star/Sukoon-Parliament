import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, votesTable, categoriesTable, electionsTable } from "@workspace/db";
import { SubmitBallotBody } from "@workspace/api-zod";

const router: IRouter = Router();

// POST /ballot
router.post("/ballot", async (req, res): Promise<void> => {
  const parsed = SubmitBallotBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { electionId, sessionToken, votes } = parsed.data;

  // Verify election is active
  const [election] = await db
    .select()
    .from(electionsTable)
    .where(eq(electionsTable.id, electionId));

  if (!election) {
    res.status(400).json({ error: "Election not found" });
    return;
  }
  if (election.status !== "active") {
    res.status(400).json({ error: "Election is not active" });
    return;
  }

  // Check for duplicate session token in any category of this election
  const existingVote = await db
    .select({ id: votesTable.id })
    .from(votesTable)
    .innerJoin(categoriesTable, eq(votesTable.categoryId, categoriesTable.id))
    .where(
      and(
        eq(categoriesTable.electionId, electionId),
        eq(votesTable.sessionToken, sessionToken)
      )
    )
    .limit(1);

  if (existingVote.length > 0) {
    res.status(400).json({ error: "This session has already voted" });
    return;
  }

  // Validate all votes reference valid categories in this election
  for (const vote of votes) {
    const [cat] = await db
      .select()
      .from(categoriesTable)
      .where(
        and(
          eq(categoriesTable.id, vote.categoryId),
          eq(categoriesTable.electionId, electionId)
        )
      );
    if (!cat) {
      res.status(400).json({ error: `Category ${vote.categoryId} not in this election` });
      return;
    }
  }

  // Insert all votes atomically
  await db.insert(votesTable).values(
    votes.map((v) => ({
      categoryId: v.categoryId,
      candidateId: v.candidateId,
      sessionToken,
    }))
  );

  res.status(201).json({
    success: true,
    message: "Ballot submitted successfully",
    sessionToken,
  });
});

export default router;
