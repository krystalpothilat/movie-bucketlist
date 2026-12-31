-- A wheel belongs to a list, and is deleted with it
ALTER TABLE "Wheel" DROP CONSTRAINT "Wheel_listId_fkey";
ALTER TABLE "Wheel" ALTER COLUMN "listId" SET NOT NULL;
ALTER TABLE "Wheel" ADD CONSTRAINT "Wheel_listId_fkey" FOREIGN KEY ("listId") REFERENCES "List"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "Wheel_listId_idx" ON "Wheel"("listId");

-- A movie is on a wheel once. Also speeds up loading a wheel.
CREATE UNIQUE INDEX "WheelMovie_wheelId_movieId_key" ON "WheelMovie"("wheelId", "movieId");

-- Left over from before sign-in used tokens
DROP TABLE "session";

-- Blocks every role except the server's own, in case Supabase's public API
-- is ever given access. No policies, because only the server reads the data.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Movie" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "List" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ListMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ListMovie" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserMovieRating" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Wheel" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WheelMovie" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
