import { VoidLanding } from "@/components/void-landing";
import { Operation } from "@/components/sections/operation";
import { Protocol } from "@/components/sections/protocol";
import { Timeline } from "@/components/sections/timeline";
import { SiteFooter } from "@/components/site-footer";
import { MissionRoute } from "@/components/mission-route";
import { TactileActions } from "@/components/tactile-actions";

export default function Home() {
  return (
    <TactileActions>
      <VoidLanding />
      <MissionRoute />
      <Timeline />
      <Operation />
      <Protocol />
      <SiteFooter />
    </TactileActions>
  );
}
