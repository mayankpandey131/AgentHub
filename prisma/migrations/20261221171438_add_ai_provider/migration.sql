-- AlterTable
ALTER TABLE "Agent" ADD COLUMN     "provider" TEXT NOT NULL DEFAULT 'GROQ',
ALTER COLUMN "model" SET DEFAULT 'openai/gpt-oss-20b';
