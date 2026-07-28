import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, candidatesTable } from "@workspace/db";
import {
  CreateCandidateBody,
  UpdateCandidateBody,
  UpdateCandidateParams,
  DeleteCandidateParams,
  ListCandidatesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// GET /candidates
router.get("/candidates", async (req, res): Promise<void> => {
  const query = ListCandidatesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let rows;
  if (query.data.categoryId != null) {
    rows = await db
      .select()
      .from(candidatesTable)
      .where(eq(candidatesTable.categoryId, query.data.categoryId))
      .orderBy(candidatesTable.createdAt);
  } else {
    rows = await db
      .select()
      .from(candidatesTable)
      .orderBy(candidatesTable.createdAt);
  }

  res.json(rows);
});

// POST /candidates
router.post("/candidates", async (req, res): Promise<void> => {
  const parsed = CreateCandidateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [candidate] = await db
    .insert(candidatesTable)
    .values({
      categoryId: parsed.data.categoryId,
      name: parsed.data.name,
      classSection: parsed.data.classSection,
      manifesto: parsed.data.manifesto ?? null,
      photoUrl: parsed.data.photoUrl ?? null,
      partyLogoUrl: parsed.data.partyLogoUrl ?? null,
    })
    .returning();
  res.status(201).json(candidate);
});

// PATCH /candidates/:id
router.patch("/candidates/:id", async (req, res): Promise<void> => {
  const params = UpdateCandidateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCandidateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, string | null> = {};
  if (parsed.data.name != null) updates.name = parsed.data.name;
  if (parsed.data.classSection != null) updates.classSection = parsed.data.classSection;
  if (parsed.data.manifesto != null) updates.manifesto = parsed.data.manifesto;
  if (parsed.data.photoUrl != null) updates.photoUrl = parsed.data.photoUrl;
  if (parsed.data.partyLogoUrl != null) updates.partyLogoUrl = parsed.data.partyLogoUrl;

  const [candidate] = await db
    .update(candidatesTable)
    .set(updates)
    .where(eq(candidatesTable.id, params.data.id))
    .returning();
  if (!candidate) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }
  res.json(candidate);
});

// DELETE /candidates/:id
router.delete("/candidates/:id", async (req, res): Promise<void> => {
  const params = DeleteCandidateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(candidatesTable)
    .where(eq(candidatesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }
  res.json({ message: "Candidate deleted" });
});

export default router;
