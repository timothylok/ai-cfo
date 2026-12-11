import { connection } from "next/server";
import { aiConfigured, modelLabel } from "@/lib/ai";

export async function GET() {
  await connection(); // read env at request time, not build time
  return Response.json({ configured: aiConfigured(), model: modelLabel() });
}
