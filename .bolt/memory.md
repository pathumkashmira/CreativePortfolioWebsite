# Project memory

## Product intent & audience

- Personal portfolio site (Vite + React) being rebuilt and redesigned; owner wants a simpler, more creative, more interactive site.
- Current site is bloated: 30+ nav items including 3D Creative Lab, node editors, product studio, virtual exhibition, collections, asset library, presentation mode, client portal, blog, commercial pages.
- Agreed direction: remove experimental/unnecessary public sections (3D lab, playground, node editors, virtual exhibition, asset library, presentation mode, etc.); fold archive/films into one "Work" page.
- Keep functioning in background: admin area (content management) and project inquiry form — hidden from visitors, not deleted.
- Audience: prospective clients viewing work and starting projects.

## Brand personality & voice

- Creative, bold, punchy; short story-driven about section rather than long copy.
- Professional but expressive — creative-practitioner tone, not corporate.

## Visual design & UX direction

- Header reduced to 4–5 items max: Work, About, Services, Contact + "Let's talk" CTA button; no dropdown groups; footer decluttered similarly.
- Hero: oversized name treatment with lightweight interactive mouse-reactive animated background (replacing heavier 3D scene for fast loads).
- Featured work as large cinematic gallery with hover previews (image zoom, title reveal) instead of small tiles.
- Services as scannable cards with clear "start a project" actions.
- Interactions: scroll-in fade/slide animations, interactive skills/keyword marquee; keep existing custom cursor, quick search, back-to-top.
- Current aesthetic noted as dark theme with acid-green accent — new direction pending user answer.
- Accessibility/perf: lighter-weight animations, faster load via route/file cleanup.

## Decisions, constraints & rationale

- Rebuild is a simplification-first redesign: cut clutter before adding creativity.
- All content (projects, services, about text) stored in Supabase so admin editing continues to work.
- Clean up dead routes, unused files, and leftover references to deleted pages; update sitemap/SEO for the smaller structure.
- Build order: simplify nav → rebuild homepage → remove leftover pages.

## Open questions & assumptions

- Keep blog/articles or portfolio-only?
- Keep client portal (private client file approvals) or remove?
- Color/style direction: keep dark + acid-green accent or go new? (awaiting answer)
- Assumption: user approved the plan (pending build-mode switch).