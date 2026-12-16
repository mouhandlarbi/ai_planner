import { exportAllData } from "@/lib/store";

export async function GET() {
  const payload = exportAllData();
  const filename = `elan-export-${payload.exported_at.slice(0, 10)}.json`;
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
