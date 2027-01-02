import { redirect } from "next/navigation";

export default function SiteWatchlistRedirectPage() {
  redirect("/bookmarks?tab=site");
}
