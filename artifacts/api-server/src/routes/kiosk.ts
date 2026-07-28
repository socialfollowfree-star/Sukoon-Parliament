import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, kioskStateTable, electionsTable, adminSettingsTable } from "@workspace/db";
import { SetKioskElectionBody, UnlockKioskBody } from "@workspace/api-zod";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

async function getOrCreateKioskState() {
  const [state] = await db.select().from(kioskStateTable);
  if (!state) {
    const [newState] = await db
      .insert(kioskStateTable)
      .values({ isLocked: false })
      .returning();
    return newState;
  }
  return state;
}

async function buildKioskResponse(state: typeof kioskStateTable.$inferSelect) {
  let activeElectionName: string | null = null;
  let activeElectionStatus: string | null = null;

  if (state.activeElectionId != null) {
    const [election] = await db
      .select()
      .from(electionsTable)
      .where(eq(electionsTable.id, state.activeElectionId));
    if (election) {
      activeElectionName = election.name;
      activeElectionStatus = election.status;
    }
  }

  return {
    isLocked: state.isLocked,
    activeElectionId: state.activeElectionId ?? null,
    activeElectionName,
    activeElectionStatus,
    lockedAt: state.lockedAt?.toISOString() ?? null,
  };
}

// GET /kiosk
router.get("/kiosk", async (_req, res): Promise<void> => {
  const state = await getOrCreateKioskState();
  res.json(await buildKioskResponse(state));
});

// PATCH /kiosk
router.patch("/kiosk", async (req, res): Promise<void> => {
  const parsed = SetKioskElectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await getOrCreateKioskState();
  const [updated] = await db
    .update(kioskStateTable)
    .set({ activeElectionId: parsed.data.electionId ?? null })
    .where(eq(kioskStateTable.id, existing.id))
    .returning();

  res.json(await buildKioskResponse(updated));
});

// POST /kiosk/lock
router.post("/kiosk/lock", async (_req, res): Promise<void> => {
  const existing = await getOrCreateKioskState();
  const [updated] = await db
    .update(kioskStateTable)
    .set({ isLocked: true, lockedAt: new Date() })
    .where(eq(kioskStateTable.id, existing.id))
    .returning();

  res.json(await buildKioskResponse(updated));
});

// POST /kiosk/unlock
router.post("/kiosk/unlock", async (req, res): Promise<void> => {
  const parsed = UnlockKioskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Verify PIN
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

  const existing = await getOrCreateKioskState();
  const [updated] = await db
    .update(kioskStateTable)
    .set({ isLocked: false, lockedAt: null })
    .where(eq(kioskStateTable.id, existing.id))
    .returning();

  res.json(await buildKioskResponse(updated));
});

export default router;
