
import { WebClient } from "@slack/web-api";

export function getSlackClient(accessToken: string) {
  const slack = new WebClient(accessToken);

  return slack;
}
