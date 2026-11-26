import Image from "next/image";
import { content } from "@/content/site";
import map from "@/content/delhi-event-map.json";
import { projectDelhiLocation } from "@/lib/delhi-map";
import { MetroJourney } from "@/components/metro-journey";

const PRECISION = 4;
const roundPct = (n: number) => Number(n.toFixed(PRECISION));

const eventPoint = projectDelhiLocation(map.event.longitude, map.event.latitude, map);
const landmarkPoints = map.landmarks.map(place => ({
  name: place.name,
  ...projectDelhiLocation(place.longitude, place.latitude, map)
}));

export function CommunityNetwork() {
  return (
    <section id="community" className="signal-section signal-community" aria-labelledby="community-title">
      <div className="signal-section__label"><span>01 / THE BSIDES COMMUNITY</span><span>NEW DELHI / INDIA</span></div>
      <div className="signal-section__intro">
        <h2 id="community-title" className="signal-heading">One city.<br /><em>One meeting point.</em></h2>
        <p>BSides Delhi brings the security community together in New Delhi / NCR. Research talks, hands-on learning and the people behind the tools—all in one place.</p>
      </div>
      <div className="signal-community__programme">
        <span>Research talks</span><span>Hands-on workshops</span><span>Security villages</span><span>Capture the flag</span>
      </div>
      <MetroJourney mapImage={map.image}>
      <figure className="delhi-event-map" aria-describedby="delhi-map-note">
        <div className="delhi-event-map__canvas">
          <Image className="delhi-event-map__image" src={map.image} alt="Static dark street map of Delhi, with a BSides Delhi city marker. The exact event venue is not yet announced." width={map.width} height={map.height} sizes="(max-width: 1440px) 100vw, 1344px" />
          <div className="delhi-event-map__heading" aria-hidden="true"><span>THE MEETING POINT</span><strong>Delhi.</strong></div>
          <span className="delhi-event-map__north" aria-hidden="true">N ↑</span>
          {landmarkPoints.map(({ name, x, y }) => (
            <span key={name} className="delhi-event-map__landmark" aria-hidden="true" style={{ left: `${roundPct(x)}%`, top: `${roundPct(y)}%` }}><span />{name}</span>
          ))}
          <div className="delhi-event-map__event" style={{ left: `${roundPct(eventPoint.x)}%`, top: `${roundPct(eventPoint.y)}%` }}>
            <span className="delhi-event-map__pin" aria-hidden="true"><span /></span>
            <div className="delhi-event-map__event-label"><span className="signal-eyebrow">THE EVENT / NEW DELHI</span><strong>{map.event.name}</strong><span>{map.event.venue}</span></div>
          </div>
          <span className="delhi-event-map__city-note" aria-hidden="true">NEW DELHI / NATIONAL CAPITAL REGION</span>
        </div>
        <figcaption className="delhi-event-map__caption">
          <p id="delhi-map-note">{map.event.note} Dates and exact venue await organiser confirmation.</p>
          <a href={map.source} target="_blank" rel="noopener noreferrer">Map data © OpenStreetMap contributors</a>
        </figcaption>
      </figure>
      </MetroJourney>
      <p className="metro-journey__disclaimer">An illustrative journey through Delhi&apos;s metro—not a confirmed event route, station or venue. <a href={map.source} target="_blank" rel="noopener noreferrer">Map data © OpenStreetMap contributors</a>.</p>
      <div id="delhi-announcement" tabIndex={-1} className="delhi-event-map__details"><p><span className="signal-eyebrow">BSIDES DELHI / COMING SOON</span>New Delhi / NCR<span className="delhi-event-map__status">Date and venue to be announced</span></p><a className="signal-text-link" href={content.event.website} target="_blank" rel="noopener noreferrer">Official event updates <span aria-hidden="true">↗</span></a></div>
    </section>
  );
}
