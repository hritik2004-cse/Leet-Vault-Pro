import { redirect } from "next/navigation";

// /u/[username] → /portfolio/[username]
// Clean shareable URL: leetvault.app/u/ashsinha → ashsinha's public portfolio
export default function ShortProfileRedirect({ params }: { params: { username: string } }) {
  redirect(`/portfolio/${params.username}`);
}
