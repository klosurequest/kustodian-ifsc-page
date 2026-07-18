import { redirect } from "next/navigation";

// This repo is the public IFSC directory. The directory index and all the
// per-code pages live under /ifsc (that URL shape is baked into the canonicals,
// sitemap, and internal links), so the site root just forwards there.
export default function Home() {
  redirect("/ifsc");
}
