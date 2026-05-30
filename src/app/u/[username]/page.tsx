import { redirect } from "next/navigation";

// /u/[username] → /portfolio/[username]
// Clean shareable URL: leetvault.app/u/ashsinha → ashsinha's public portfolio
export default async function ShortProfileRedirect({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  redirect(`/portfolio/${username}`);
}
