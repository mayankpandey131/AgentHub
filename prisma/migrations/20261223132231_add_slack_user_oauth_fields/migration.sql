-- AlterTable
ALTER TABLE "SlackAccount" ADD COLUMN     "slackUserId" TEXT,
ADD COLUMN     "userAccessToken" TEXT,
ADD COLUMN     "userScope" TEXT;
