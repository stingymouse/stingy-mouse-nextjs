import { redirect } from "next/navigation";

export default function ItemWatchlistRedirectPage() {
  redirect("/bookmarks?tab=item");
}
