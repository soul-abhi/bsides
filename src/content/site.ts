export type SequenceContent = typeof content;

export const contactEmail = "poc@bsidesdelhi.com";

export const delhiLocations = [
  { name: "Connaught Place", code: "CP", area: "Central Delhi", latitude: 28.6315, longitude: 77.2167, description: "The circles of Connaught Place sit at the centre of New Delhi. Start here, then trace the city north towards Old Delhi or south towards the ridge." },
  { name: "Old Delhi", code: "OLD", area: "Shahjahanabad", latitude: 28.6562, longitude: 77.2410, description: "The Red Fort and Chandni Chowk anchor Delhi's historic walled city. On the satellite image, its dense street pattern contrasts with the broad avenues of New Delhi." },
  { name: "North Campus", code: "DU", area: "North Delhi", latitude: 28.6880, longitude: 77.2100, description: "Delhi University's North Campus sits beside the northern ridge. A familiar part of the city for students beginning their journey into research and security." },
  { name: "Dwarka", code: "DWK", area: "South-west Delhi", latitude: 28.5921, longitude: 77.0460, description: "Dwarka's planned sectors spread across south-west Delhi, near the airport. Its geometric blocks are easy to pick out against the older neighbourhoods to the east." },
  { name: "Mehrauli", code: "MEH", area: "South Delhi", latitude: 28.5244, longitude: 77.1855, description: "Around the Qutb complex, Mehrauli meets the rocky landscape of the southern ridge. The satellite view reveals a different Delhi: historic settlements, tree cover and open ground." },
  { name: "Okhla", code: "OKH", area: "South-east Delhi", latitude: 28.5494, longitude: 77.2773, description: "Okhla lies in south-east Delhi, west of the Yamuna. Follow the river through the image to see how it separates Delhi from the neighbourhoods across its eastern bank." },
] as const;

export const missionStages = [
  {
    name: "Mission Briefing",
    short: "Briefing",
    area: "Operations",
    objective: "Understand the objective before entering the range.",
    description: "Your unit has one assignment: stop the simulated centrifuges before enrichment reaches its critical level. Read the scope, assemble your team and plan the route.",
    systems: ["Mission objective", "Range scope", "Team coordination"],
  },
  {
    name: "External Perimeter",
    short: "Perimeter",
    area: "External network",
    objective: "Find your first entry point.",
    description: "The mission begins outside the facility. Explore the designated external network and identify the exposed services that lead into the range.",
    systems: ["External services", "Network edge", "Entry points"],
  },
  {
    name: "DMZ Breach",
    short: "DMZ",
    area: "Demilitarised zone",
    objective: "Cross the first network boundary.",
    description: "The DMZ stands between the outside world and the internal networks. Work through its services and establish a path further into the facility.",
    systems: ["Public-facing services", "DMZ servers", "Boundary firewall"],
  },
  {
    name: "Government Network",
    short: "Government",
    area: "Government services",
    objective: "Trace the facility's administrative connections.",
    description: "This fictional government segment connects the operation to its administrative services. Follow the relationships between its servers, identities and protected network areas.",
    systems: ["Administrative services", "Internal servers", "Protected segments"],
  },
  {
    name: "Corporate Network",
    short: "Corporate",
    area: "Enterprise IT",
    objective: "Move through the organisation behind the facility.",
    description: "Windows and Linux servers, corporate services and internal networks form the facility's IT environment. Each connection brings your team closer to the industrial systems.",
    systems: ["Windows and Linux", "Corporate services", "Internal VLANs"],
  },
  {
    name: "Identity Core",
    short: "Identity",
    area: "Identity infrastructure",
    objective: "Reach the identities that connect the network.",
    description: "Accounts and access relationships hold the internal environment together. Navigate the identity systems while defending your team's services from rival units.",
    systems: ["Directory services", "Accounts and access", "Service identities"],
  },
  {
    name: "Security Gateway",
    short: "Gateway",
    area: "IT / OT boundary",
    objective: "Pass the boundary to industrial control.",
    description: "Firewalls, monitoring systems and segmented networks protect the industrial side of the range. Your next route must cross this boundary without leaving the authorised environment.",
    systems: ["Firewalls", "Monitoring systems", "Network segmentation"],
  },
  {
    name: "Industrial Network",
    short: "Industrial",
    area: "SCADA / OT",
    objective: "Reach the systems that control the process.",
    description: "The industrial network contains simulated devices and SCADA services connected to the enrichment scenario. The objective is now within reach, but the control room is still ahead.",
    systems: ["SCADA services", "Simulated devices", "Industrial control"],
  },
  {
    name: "Final Control Room",
    short: "Control room",
    area: "Final objective",
    objective: "Stop the centrifuges. Complete the mission.",
    description: "Reach the final control objective and halt the simulated enrichment process before it crosses the critical threshold. All industrial actions remain inside the isolated cyber-range.",
    systems: ["Process control", "Simulated centrifuges", "Final objective"],
  },
] as const;

const event = {
  name: "BSides Delhi 2027",
  edition: "’27",
  date: "March 27th, 2027",
  dateISO: "2027-03-27",
  location: "New Delhi / NCR",
  venue: "TBA",
  organiser: { before: "Organised by the best in the", keyword: "HACKER", after: "community" },
  programme: ["Talks", "Workshops", "Trainings", "Villages", "CTFs", "CXO Panel"],
  website: "https://bsidesdelhi.com/",
  directory: "https://bsides.org/chapters/",
  programmeNote: "The CTF below is a proposed programme, not a confirmed BSides Delhi announcement. Dates, team limits and format require organiser confirmation.",
} as const;

export const content = {
  wordmark: { first: "BSides", second: "Delhi" },

  event,

  ingress: {
    transmission: "New Delhi. Independent by design.",
    headline: "Talks. Workshops. Capture the flag.",
    sub: "A community-run security conference in New Delhi / NCR.",
    invitation: "Bring your research, learn hands-on and meet the people behind the tools.",
    cta: { label: "Event updates", href: "https://bsidesdelhi.com/" },
    secondary: { label: "Explore the CTF", href: "#about" },
    organiser: "Local volunteers. Security community.",
  },

  briefing: {
    title: "A fictional war.\nA real cyber-range.",
    paragraphs: [
      "In a fictional Israel-Iran cyber-conflict, your team plays a Mossad cyber-operation unit. The target is a simulated Iranian nuclear-enrichment facility, not a real-world system.",
      "Start at the external network. Cross the DMZ, explore the internal systems and reach industrial control. Your objective: stop the simulated centrifuges before enrichment reaches its critical threshold.",
    ],
    scope: "This is a training scenario, not a live operation. Every target belongs to an isolated cyber-range.",
  },

  format: {
    title: "Two rounds.\nOne final objective.",
    intro: "The online round selects the teams. The offline final puts them inside the network.",
    qualifier: {
      title: "Online Jeopardy",
      date: "Date to be confirmed",
      duration: "24 hours",
      description: "Solve challenges across web exploitation, cryptography, reverse engineering, binary exploitation, forensics and OSINT. The top 15 teams advance to the final.",
    },
    final: {
      title: "Attack-Defence",
      date: "Date to be confirmed",
      duration: "24 hours / in person",
      description: "Attack vulnerable targets, protect your own services and move through the mission. The final runs on an isolated physical network with simulated industrial devices.",
    },
    infrastructure: ["Connected networks and VLANs", "Routers, switches and firewalls", "Windows and Linux servers", "Corporate and identity services", "Monitoring systems", "Simulated SCADA / OT devices"],
  },

  schedule: [
    { title: event.name, when: event.date, description: "Follow the official chapter website for programme announcements." },
    { title: event.location, when: `Venue: ${event.venue}`, description: "The exact venue, travel details and accessibility information will come from the local organising team." },
    { title: "CTF registration", when: "Proposed / not open", description: "Team registration and eligibility will be published once the CTF programme is confirmed." },
    { title: "Online qualifier", when: "Proposed / date pending", description: "The proposed first round is a 24-hour Jeopardy qualifier, with 15 teams advancing." },
    { title: "Attack-Defence final", when: "Proposed / date pending", description: "The proposed final takes place in person on an isolated cyber-range. No public network is in scope." },
  ],

  rules: [
    { title: "Four members. One team.", description: "A team may have a maximum of four members." },
    { title: "Stay inside the range.", description: "Only designated challenge targets are in scope. Public networks, the event platform and organisers' infrastructure are not targets." },
    { title: "Keep your findings within your team.", description: "Do not share flags, credentials or solutions with other teams during the competition." },
    { title: "Respect the people running it.", description: "Follow organiser instructions and treat other participants with respect." },
  ],

  footer: {
    note: "A community-run security conference in New Delhi / NCR.",
    links: [
      { label: "Official site", href: "https://bsidesdelhi.com/" },
      { label: contactEmail, href: `mailto:${contactEmail}` },
      { label: "+91 93549 03996", href: "tel:+919354903996" },
      { label: "Rules", href: "/#rules" },
    ],
    socialLinks: [
      { icon: "instagram", label: "Instagram", href: "https://instagram.com/securitybsidesdelhi" },
      { icon: "github", label: "GitHub", href: "https://github.com/BSides-Delhi", accessibleLabel: "BSides Delhi on GitHub" },
      { icon: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/security-bsides-delhi" },
      { icon: "youtube", label: "YouTube", href: "https://www.youtube.com/@BSidesDelhi" },
    ],
    attribution: "No intelligence-agency affiliation.",
    disclaimer: "Fictional scenario. Isolated cyber-range. CTF details await organiser confirmation.",
  },
} as const;
