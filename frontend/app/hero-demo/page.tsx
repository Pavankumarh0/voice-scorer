import { AnomalousMatterHero } from "@/components/ui/anomalous-matter-hero";

// Preview route for the hero component: http://localhost:3000/hero-demo
export default function HeroDemoPage() {
  return (
    <AnomalousMatterHero
      title="Launch Sequence: Anomaly 12"
      subtitle="Energy dances along unseen frontiers."
      description="This demo shows how to override the default copy and integrate the hero into a page layout."
    />
  );
}
