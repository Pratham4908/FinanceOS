/* global fetch */


import { readFileSync } from "node:fs";

const env = readFileSync(".env", "utf8");

function getEnv(name) {
  const line = env.split(/\r?\n/).find(x => x.startsWith(name + "="));
  return line ? line.slice(name.length + 1).trim() : "";
}

const url = getEnv("EXPO_PUBLIC_SUPABASE_URL");
const key = getEnv("EXPO_PUBLIC_SUPABASE_ANON_KEY");

if (!url || !key) {
  console.error("Supabase environment is not configured");
  process.exit(1);
}

const response = await fetch(
  `${url}/rest/v1/investment_transactions?select=id&limit=1`,
  {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`
    }
  }
);

const body = await response.text();

if (!response.ok) {
  console.log("LIVE_TABLE_CHECK_FAILED");
  console.log("http:", response.status);
  console.log("message:", body);
  process.exit(2);
}

console.log("LIVE_TABLE_EXISTS");
console.log("REST response:", body);
