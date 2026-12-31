-- New members can only view unless the owner changes their role
ALTER TABLE "ListMember" ALTER COLUMN "role" SET DEFAULT 'viewer';

-- Lets an invite code stay the same until the owner asks for a new one
ALTER TABLE "List" ADD COLUMN "joinCodeVersion" INTEGER NOT NULL DEFAULT 0;
