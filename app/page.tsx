import { getCommunityStatistics } from "@/lib/data/communityStatsQueries";
import { getFeaturedLeaderboardByTimeControl } from "@/lib/data/leaderboardQueries";
import { HeroSection } from "@/features/home/components/HeroSection";
import { CommunityStatsStrip } from "@/features/home/components/CommunityStatsStrip";
import { FeaturedLeaderboardSection } from "@/features/home/components/FeaturedLeaderboardSection";
import { NotablePlayersGrid } from "@/features/home/components/NotablePlayersGrid";
import { CommunityCalloutBand } from "@/features/home/components/CommunityCalloutBand";

export default async function HomePage() {
  const [
    communityStatistics,
    rapidLeaderboardResult,
    blitzLeaderboardResult,
    bulletLeaderboardResult,
  ] = await Promise.all([
    getCommunityStatistics(),
    getFeaturedLeaderboardByTimeControl("rapid", 5),
    getFeaturedLeaderboardByTimeControl("blitz", 5),
    getFeaturedLeaderboardByTimeControl("bullet", 5),
  ]);

  const notableCommunityPlayers = rapidLeaderboardResult.entries.slice(0, 3);

  return (
    <main className="flex-1">
      <HeroSection statistics={communityStatistics} />
      <CommunityStatsStrip statistics={communityStatistics} />
      <FeaturedLeaderboardSection
        entriesByTimeControl={{
          rapid: rapidLeaderboardResult.entries,
          blitz: blitzLeaderboardResult.entries,
          bullet: bulletLeaderboardResult.entries,
        }}
      />
      <NotablePlayersGrid notablePlayers={notableCommunityPlayers} />
      {/* <CommunityCalloutBand /> */}
    </main>
  );
}
