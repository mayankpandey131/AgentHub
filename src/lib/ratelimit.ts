
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// Connect to Upstash Redis using environment variables
const redis = Redis.fromEnv();

// Configure rate limiting
export const ratelimit = new Ratelimit({
  redis,

  // Allow 10 requests per user every 1 minute
  limiter: Ratelimit.slidingWindow(10, "1 m"),

  // Enable analytics
  analytics: true,

  // Redis key prefix
  prefix: "agenthub:ratelimit",
});
