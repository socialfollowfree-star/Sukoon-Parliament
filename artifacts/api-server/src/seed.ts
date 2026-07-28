/**
 * Seed script — run once to populate demo data.
 * Usage: node --loader tsx src/seed.ts
 */
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import {
  adminSettingsTable,
  electionsTable,
  categoriesTable,
  candidatesTable,
  kioskStateTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./lib/logger";

async function seed() {
  logger.info("Starting seed...");

  // 1. Admin settings — default PIN is "1234"
  const [existingAdmin] = await db.select().from(adminSettingsTable);
  if (!existingAdmin) {
    const pinHash = await bcrypt.hash("1234", 12);
    await db.insert(adminSettingsTable).values({ pinHash });
    logger.info("Admin settings seeded (PIN: 1234)");
  } else {
    logger.info("Admin settings already exist, skipping");
  }

  // 2. Demo election
  const [existingElection] = await db.select().from(electionsTable);
  if (existingElection) {
    logger.info("Elections already exist, skipping");
    return;
  }

  const [election] = await db
    .insert(electionsTable)
    .values({ name: "Student Council 2026", status: "active" })
    .returning();
  logger.info({ electionId: election.id }, "Election seeded");

  // 3. Categories
  const categoryNames = [
    { name: "Head Boy", description: "Lead male representative for the student council" },
    { name: "Head Girl", description: "Lead female representative for the student council" },
    { name: "Sports Captain", description: "Student leader for all sports and athletic activities" },
  ];

  for (const cat of categoryNames) {
    const [category] = await db
      .insert(categoriesTable)
      .values({ electionId: election.id, name: cat.name, description: cat.description })
      .returning();
    logger.info({ categoryId: category.id, name: cat.name }, "Category seeded");

    // 4. Two candidates per category
    const candidateData: Array<{ name: string; classSection: string; manifesto: string }> = cat.name === "Head Boy"
      ? [
          {
            name: "Arjun Sharma",
            classSection: "Class XII - A",
            manifesto: "I will champion student voice, improve our library, and create better sports facilities for everyone.",
          },
          {
            name: "Ravi Patel",
            classSection: "Class XII - B",
            manifesto: "My focus is on introducing tech clubs, improving the cafeteria, and ensuring every student is heard.",
          },
        ]
      : cat.name === "Head Girl"
      ? [
          {
            name: "Priya Nair",
            classSection: "Class XII - A",
            manifesto: "I will lead with empathy — better counseling support, inclusive events, and a greener campus for all.",
          },
          {
            name: "Anjali Mehta",
            classSection: "Class XII - C",
            manifesto: "I believe in student wellness. More art programs, mental health awareness, and representation for every student.",
          },
        ]
      : [
          {
            name: "Karan Singh",
            classSection: "Class XI - A",
            manifesto: "New sports equipment, inter-house tournaments, and making Sukoon Edu Village proud on every field.",
          },
          {
            name: "Deepak Kumar",
            classSection: "Class XI - B",
            manifesto: "Fitness for all — yoga sessions, cricket league, and annual sports day that celebrates every student.",
          },
        ];

    for (const cand of candidateData) {
      const [candidate] = await db
        .insert(candidatesTable)
        .values({
          categoryId: category.id,
          name: cand.name,
          classSection: cand.classSection,
          manifesto: cand.manifesto,
        })
        .returning();
      logger.info({ candidateId: candidate.id, name: cand.name }, "Candidate seeded");
    }
  }

  // 5. Kiosk state — set to active election, unlocked
  const [existingKiosk] = await db.select().from(kioskStateTable);
  if (!existingKiosk) {
    await db.insert(kioskStateTable).values({
      activeElectionId: election.id,
      isLocked: false,
    });
    logger.info("Kiosk state seeded");
  } else {
    await db
      .update(kioskStateTable)
      .set({ activeElectionId: election.id })
      .where(eq(kioskStateTable.id, existingKiosk.id));
    logger.info("Kiosk state updated with active election");
  }

  logger.info("Seed complete!");
}

seed().catch((err) => {
  logger.error({ err }, "Seed failed");
  process.exit(1);
});
