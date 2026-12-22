ALTER TABLE "teams"
ADD COLUMN "isPrimaryClub" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "teams_one_primary_club"
ON "teams" ("isPrimaryClub")
WHERE "isPrimaryClub" = true;

ALTER TABLE "competitions"
ADD COLUMN "currentMatchday" INTEGER;

ALTER TABLE "matches"
ADD COLUMN "resultConfirmedAt" TIMESTAMP(3),
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "matches_resultConfirmedAt_idx"
ON "matches" ("resultConfirmedAt");
