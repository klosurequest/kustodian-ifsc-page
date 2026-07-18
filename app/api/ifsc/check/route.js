import { NextResponse } from "next/server";
import { buildReport } from "@/lib/ifsc";

// Manual entry: the user types in one or more accounts, we validate live.
// Body: { banks: [{ bankName?, ifsc, accountNumber? }] }  — read-only.
export async function POST(request) {
  try {
    const body = await request.json();
    const banks = Array.isArray(body.banks) ? body.banks : [];
    if (banks.length === 0) {
      return NextResponse.json({ error: "Add at least one account to check." }, { status: 400 });
    }
    const report = await buildReport(banks);
    return NextResponse.json({ source: "manual", ...report });
  } catch {
    return NextResponse.json({ error: "Something went wrong checking those accounts." }, { status: 500 });
  }
}
