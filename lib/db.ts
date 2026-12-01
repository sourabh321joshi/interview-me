import { MongoClient, type Db } from "mongodb";

declare global {
  // Cached across hot reloads and serverless invocations.
  var _mongoClient: MongoClient | undefined;
}

function getMongoClient(): MongoClient {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  return globalThis._mongoClient ??= new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 });
}

export function getClientPromise(): Promise<MongoClient> {
  return getMongoClient().connect();
}

export async function getDb(): Promise<Db> {
  // The driver connects on the first operation, so creating an adapter stays local.
  return getMongoClient().db(process.env.MONGODB_DB ?? "interview_app");
}


export const COLLECTIONS = {
  app_users: "app_users",
  candidate_profiles: "candidate_profiles",
  interviews: "interviews",
  reports: "reports",
  usage_events: "usage_events",
  rate_limit_counters: "rate_limit_counters",
} as const;
