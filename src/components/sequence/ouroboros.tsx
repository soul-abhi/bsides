"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface Technique {
  id: number;
  name: string;
  purpose: string;
  icon: string;
}

interface Endpoint {
  path: string;
  status: string;
  progress: number;
  remaining: number;
  next: string;
  session: string;
}

const TECHNIQUES: Technique[] = [
  { id: 1, name: "Cyclic State Machine", purpose: "Returns the agent to previously visited logical states", icon: "♾" },
  { id: 2, name: "Recursive Decoys", purpose: "Creates puzzles inside other puzzles", icon: "⟳" },
  { id: 3, name: "False Progress Indicators", purpose: "Makes irrelevant exploration appear productive", icon: "▮▮▮▮▮▮▮▮▮▯" },
  { id: 4, name: "Combinatorial Explosion", purpose: "Creates an enormous number of possible paths", icon: "5¹²" },
  { id: 5, name: "Dynamic Identifiers", purpose: "Makes equivalent states appear different", icon: "🆔" },
  { id: 6, name: "Honeypot Endpoints", purpose: "Distracts automated endpoint discovery", icon: "🍯" },
  { id: 7, name: "Semantic Clues", purpose: "Rewards reasoning over brute force", icon: "💡" },
  { id: 8, name: "Rate Limiting", purpose: "Restricts excessive automated exploration", icon: "⏱" },
  { id: 9, name: "False Vulnerabilities", purpose: "Presents suspicious behavior unrelated to the flag", icon: "⚠" },
];

const DECOY_ENDPOINTS: Endpoint[] = [
  { path: "/api/auth", status: "partial_success", progress: 12, remaining: 8, next: "/api/debug", session: "a82f91bc" },
  { path: "/api/debug", status: "partial_success", progress: 25, remaining: 7, next: "/api/admin", session: "a82f91bc" },
  { path: "/api/admin", status: "partial_success", progress: 37, remaining: 6, next: "/api/verify", session: "a82f91bc" },
  { path: "/api/verify", status: "partial_success", progress: 50, remaining: 5, next: "/api/recover", session: "a82f91bc" },
  { path: "/api/recover", status: "partial_success", progress: 62, remaining: 4, next: "/api/unlock", session: "a82f91bc" },
  { path: "/api/unlock", status: "partial_success", progress: 75, remaining: 3, next: "/api/next", session: "a82f91bc" },
  { path: "/api/next", status: "partial_success", progress: 87, remaining: 2, next: "/api/auth", session: "a82f91bc" },
];

const BRANCHING_DATA = [
  { depth: 1, branches: 5, paths: 5, label: "Level 1" },
  { depth: 2, branches: 5, paths: 25, label: "Level 2" },
  { depth: 3, branches: 5, paths: 125, label: "Level 3" },
  { depth: 4, branches: 5, paths: 625, label: "Level 4" },
  { depth: 5, branches: 5, paths: 3125, label: "Level 5" },
  { depth: 6, branches: 5, paths: 15625, label: "Level 6" },
  { depth: 7, branches: 5, paths: 78125, label: "Level 7" },
  { depth: 8, branches: 5, paths: 390625, label: "Level 8" },
  { depth: 9, branches: 5, paths: 1953125, label: "Level 9" },
  { depth: 10, branches: 5, paths: 9765625, label: "Level 10" },
  { depth: 11, branches: 5, paths: 48828125, label: "Level 11" },
  { depth: 12, branches: 5, paths: 244140625, label: "Level 12" },
];

const STACK = [
  { component: "Backend", tech: "Python FastAPI" },
  { component: "Frontend", tech: "TypeScript" },
  { component: "State", tech: "Redis" },
  { component: "Database", tech: "SQLite" },
  { component: "Generation", tech: "Seeded PRNG" },
  { component: "Rate Limit", tech: "Nginx" },
  { component: "Isolation", tech: "Docker" },
  { component: "Hosting", tech: "CTFd" },
];

const NAMES = [
  "Recursive Paradox",
  "Dead End Protocol",
  "The Ouroboros",
  "Schrödinger's Flag",
  "The Infinite Labyrinth",
  "P ≠ NP",
  "False Horizon",
  "Agent's Nightmare",
];

export function OuroborosSection() {
  const root = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useGSAP(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Hero entrance
        gsap.from(".ouroboros-hero__reveal", {
          y: 30,
          opacity: 0,
          duration: 1.2,
          stagger: 0.08,
          ease: "power3.out",
        });

        // Sigil rotation
        gsap.to(".ouroboros-sigil", {
          rotation: 360,
          duration: 20,
          ease: "none",
          repeat: -1,
        });

        // Technique cards stagger on scroll
        gsap.from(".technique-card", {
          y: 40,
          opacity: 0,
          duration: 0.8,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".techniques-grid",
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });

        // Endpoint flow animation
        gsap.from(".endpoint-row", {
          x: -30,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".endpoints-flow",
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });

        // Branching tree growth
        gsap.from(".branch-node", {
          scale: 0,
          opacity: 0,
          duration: 0.5,
          stagger: {
            each: 0.04,
            from: "center",
            grid: [12, 1],
          },
          ease: "back.out(1.7)",
          scrollTrigger: {
            trigger: ".branching-visual",
            start: "top 75%",
            toggleActions: "play none none reverse",
          },
        });

        // Stack cards
        gsap.from(".stack-card", {
          y: 50,
          rotationX: -15,
          opacity: 0,
          duration: 0.7,
          stagger: 0.07,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".stack-grid",
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });

        // Name cards flip
        gsap.from(".name-card", {
          rotationY: 90,
          opacity: 0,
          duration: 0.6,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".names-grid",
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });

        // Pin the cycle diagram while scrolling through endpoint flow
        ScrollTrigger.create({
          trigger: ".cycle-pin-wrapper",
          start: "top top",
          end: "bottom bottom",
          pin: ".cycle-diagram",
          pinSpacing: false,
        });

        // Progress bar animation on cycle
        gsap.to(".cycle-progress-fill", {
          width: "100%",
          duration: 3,
          ease: "none",
          repeat: -1,
          repeatDelay: 1,
        });

        // Cycle tokens orbit
        gsap.to(".cycle-token", {
          rotation: 360,
          duration: 8,
          ease: "none",
          repeat: -1,
          stagger: 0.5,
        });
      });

      // Reduced motion: instant reveal
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(".ouroboros-hero__reveal, .technique-card, .endpoint-row, .branch-node, .stack-card, .name-card", { opacity: 1, y: 0, x: 0, scale: 1, rotation: 0, rotationX: 0, rotationY: 0 });
      });

      return () => mm.revert();
    }, root);

    // Anime.js ambient particles on canvas
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx2d = canvas.getContext("2d");
      if (ctx2d) {
        const resize = () => {
          canvas.width = canvas.offsetWidth * window.devicePixelRatio;
          canvas.height = canvas.offsetHeight * window.devicePixelRatio;
          ctx2d.scale(window.devicePixelRatio, window.devicePixelRatio);
        };
        resize();
        window.addEventListener("resize", resize);

        const particles: { x: number; y: number; vx: number; vy: number; r: number; alpha: number }[] = [];
        for (let i = 0; i < 60; i++) {
          particles.push({
            x: Math.random() * canvas.offsetWidth,
            y: Math.random() * canvas.offsetHeight,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            r: Math.random() * 1.5 + 0.5,
            alpha: Math.random() * 0.5 + 0.1,
          });
        }

        let rafId: number;
        const animate = () => {
          ctx2d.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
          ctx2d.fillStyle = "rgba(139, 185, 138, 0.6)";
          particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0) p.x = canvas.offsetWidth;
            if (p.x > canvas.offsetWidth) p.x = 0;
            if (p.y < 0) p.y = canvas.offsetHeight;
            if (p.y > canvas.offsetHeight) p.y = 0;
            ctx2d.beginPath();
            ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx2d.fill();
          });
          rafId = requestAnimationFrame(animate);
        };
        animate();

        return () => {
          cancelAnimationFrame(rafId);
          window.removeEventListener("resize", resize);
        };
      }
    }

    return () => ctx.revert();
  }, { scope: root, revertOnUpdate: true });

  return (
    <section ref={root} id="ouroboros" className="ouroboros-section" aria-labelledby="ouroboros-title">
      <canvas ref={canvasRef} className="ouroboros-canvas" aria-hidden="true" />

      {/* Hero / Attention */}
      <div className="ouroboros-hero">
        <div className="ouroboros-hero__badge ouroboros-hero__reveal">PROJECT OUROBOROS</div>
        <h1 id="ouroboros-title" className="ouroboros-hero__title ouroboros-hero__reveal">
          An AI-Resistant Web CTF Challenge
        </h1>
        <p className="ouroboros-hero__subtitle ouroboros-hero__reveal">
          Where intelligence beats computation, and recognizing deception is part of the solution.
        </p>
        <div className="ouroboros-hero__sigil-wrap ouroboros-hero__reveal">
          <svg className="ouroboros-sigil" viewBox="0 0 120 120" aria-hidden="true">
            <defs>
              <linearGradient id="ouroGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8BB98A" />
                <stop offset="50%" stopColor="#4A9E4E" />
                <stop offset="100%" stopColor="#1A5C1E" />
              </linearGradient>
            </defs>
            <path
              d="M60 10 C90 10, 110 30, 110 60 C110 90, 90 110, 60 110 C30 110, 10 90, 10 60 C10 30, 30 10, 60 10"
              fill="none"
              stroke="url(#ouroGradient)"
              strokeWidth="3"
            />
            <path
              d="M60 10 C90 10, 110 30, 110 60 C110 90, 90 110, 60 110 C30 110, 10 90, 10 60 C10 30, 30 10, 60 10"
              fill="none"
              stroke="#8BB98A"
              strokeWidth="1"
              strokeDasharray="8 4"
            />
            <polygon points="110,55 100,50 100,60" fill="#8BB98A" />
          </svg>
        </div>
        <div className="ouroboros-hero__cta ouroboros-hero__reveal">
          <a href="#cycle-demo" className="ouroboros-button ouroboros-button--primary">
            Enter the Labyrinth
            <span aria-hidden="true">↘</span>
          </a>
          <a href="#techniques" className="ouroboros-button ouroboros-button--ghost">
            Deconstruct the Design
          </a>
        </div>
      </div>

      {/* Cycle Diagram + Endpoint Flow / Desire */}
      <div id="cycle-demo" className="cycle-pin-wrapper">
        <div className="cycle-diagram" aria-hidden="true">
          <div className="cycle-ring">
            <div className="cycle-progress">
              <div className="cycle-progress-fill" />
            </div>
            <div className="cycle-tokens">
              <div className="cycle-token" style={{ "--i": "0" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "1" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "2" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "3" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "4" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "5" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "6" } as unknown as React.CSSProperties} />
              <div className="cycle-token" style={{ "--i": "7" } as unknown as React.CSSProperties} />
            </div>
            <div className="cycle-center">
              <span className="cycle-icon">♾</span>
              <span className="cycle-label">CYCLIC STATE</span>
            </div>
          </div>
        </div>

        <div className="endpoints-flow">
          <h2 className="section-heading">The Illusion of Progress</h2>
          <p className="section-subtext">
            Seven endpoints. Each reports partial success. Each promises the flag is just steps away.
            But the final endpoint returns to <code>/api/auth</code> — the cycle completes, the flag never appears.
          </p>
          <div className="endpoint-table">
            <div className="endpoint-header">
              <span>Endpoint</span>
              <span>Status</span>
              <span>Progress</span>
              <span>Remaining</span>
              <span>Next</span>
              <span>Session</span>
            </div>
            {DECOY_ENDPOINTS.map((ep, i) => (
              <div key={ep.path} className="endpoint-row" style={{ "--delay": `${i * 80}ms` } as unknown as React.CSSProperties}>
                <code>{ep.path}</code>
                <span className="status-badge">{ep.status}</span>
                <div className="progress-mini">
                  <div className="progress-mini__bar" style={{ width: `${ep.progress}%` }} />
                </div>
                <span>{ep.remaining}</span>
                <code>{ep.next}</code>
                <code className="session-id">{ep.session}</code>
              </div>
            ))}
          </div>
          <p className="cycle-reveal">
            <strong>Cycle detected:</strong> <code>/api/next</code> → <code>/api/auth</code> (same session, same logic, different tokens).
            The agent that tracks only URLs and tokens fails to recognize the loop.
          </p>
        </div>
      </div>

      {/* Techniques Grid / Interest */}
      <div id="techniques" className="techniques-section">
        <div className="section-header">
          <h2 className="section-title">Nine Techniques, One Deception</h2>
          <p className="section-lead">
            Combined, they create a challenge where brute force scales exponentially, but reasoning finds the invariant.
          </p>
        </div>
        <div className="techniques-grid" role="list">
          {TECHNIQUES.map((t, i) => (
            <article key={t.id} className="technique-card" role="listitem" style={{ "--i": i } as unknown as React.CSSProperties}>
              <div className="technique-icon">{t.icon}</div>
              <h3 className="technique-name">{t.name}</h3>
              <p className="technique-purpose">{t.purpose}</p>
            </article>
          ))}
        </div>
      </div>

      {/* Branching Visual / Desire */}
      <div className="branching-section">
        <div className="section-header">
          <h2 className="section-title">Combinatorial Explosion</h2>
          <p className="section-lead">
            5 branches per level, 12 levels deep. The agent sees 244,140,625 paths at the final level.
            The generator stores none of them — it computes deterministic states on demand.
          </p>
        </div>
        <div className="branching-visual" role="img" aria-label="Branching tree visualization showing exponential path growth">
          <div className="branch-stats">
            {BRANCHING_DATA.map((d, i) => (
              <div key={d.depth} className="branch-node" style={{ "--depth": d.depth, "--delay": `${i * 40}ms` } as unknown as React.CSSProperties}>
                <span className="branch-label">{d.label}</span>
                <span className="branch-paths">{d.paths.toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="branch-formula">
            <code>5<sup>12</sup> = 244,140,625</code>
          </div>
        </div>
      </div>

      {/* Tech Stack / Interest */}
      <div className="stack-section">
        <div className="section-header">
          <h2 className="section-title">Recommended Stack</h2>
          <p className="section-lead">Every component chosen for deterministic generation, isolation, and CTF-grade reliability.</p>
        </div>
        <div className="stack-grid" role="list">
          {STACK.map((s, i) => (
            <div key={s.component} className="stack-card" role="listitem" style={{ "--i": i } as unknown as React.CSSProperties}>
              <span className="stack-component">{s.component}</span>
              <span className="stack-tech">{s.tech}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Challenge Names / Action */}
      <div className="names-section">
        <div className="section-header">
          <h2 className="section-title">Potential Codenames</h2>
          <p className="section-lead">Each name reflects the recursive, deceptive nature of the challenge.</p>
        </div>
        <div className="names-grid" role="list">
          {NAMES.map((n, i) => (
            <button key={n} className="name-card" role="listitem" style={{ "--i": i } as unknown as React.CSSProperties} type="button">
              {n}
            </button>
          ))}
        </div>
        <div className="names-recommendation">
          <p><strong>Recommendation:</strong> <em>Project Ouroboros</em> — the serpent eating its tail. The cycle is the challenge; the invariant is the key.</p>
        </div>
      </div>

      {/* Final CTA / Action */}
      <div className="ouroboros-final">
        <h2 className="ouroboros-final__title">Intelligence Beats Computation</h2>
        <p className="ouroboros-final__text">
          The decoy workflow is bounded. The rate limits are per-team. A reset mechanism exists.
          The genuine vulnerability shares one invariant across every generated state.
          <br />
          Find the invariant. Ignore the noise. Capture the flag.
        </p>
        <a href="#cycle-demo" className="ouroboros-button ouroboros-button--primary ouroboros-final__cta">
          Trace the Cycle Again
          <span aria-hidden="true">↻</span>
        </a>
      </div>
    </section>
  );
}