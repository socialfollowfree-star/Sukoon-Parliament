import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, adminSettingsTable } from "@workspace/db";
import { VerifyAdminBody, ChangeAdminPinBody } from "@workspace/api-zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router: IRouter = Router();

const JWT_SECRET = process.env.SESSION_SECRET ?? "election-kiosk-secret";
const TOKEN_TTL = "8h";

// POST /admin/verify
router.post("/admin/verify", async (req, res): Promise<void> => {
  const parsed = VerifyAdminBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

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

  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
  const token = jwt.sign({ role: "admin", expiresAt }, JWT_SECRET, { expiresIn: TOKEN_TTL });

  res.json({ token, expiresAt });
});

// POST /admin/pin
router.post("/admin/pin", async (req, res): Promise<void> => {
  const parsed = ChangeAdminPinBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [settings] = await db.select().from(adminSettingsTable);
  if (!settings) {
    res.status(401).json({ error: "Admin not configured" });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.currentPin, settings.pinHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid current PIN" });
    return;
  }

  const newHash = await bcrypt.hash(parsed.data.newPin, 12);
  await db
    .update(adminSettingsTable)
    .set({ pinHash: newHash })
    .where(eq(adminSettingsTable.id, settings.id));

  res.json({ message: "PIN updated successfully" });
});

export default router;
