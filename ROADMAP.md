# StyleGen AI — Development Roadmap

## Phase 1 — Architecture ✅
Established the modular frontend/backend architecture and provider boundaries.

## Phase 2 — Frontend
Enhance the existing UI with Fabric-to-Dress, Accessory Matcher, Virtual Try-On, and Chat workflows. Convert static report cards into provider-aware image galleries.

## Phase 3 — Backend
Add persistent database models, authentication, validation, and async generation jobs.

## Phase 4 — Upload and Vision
Move browser-to-backend image handling to multipart uploads, validate formats and size, and use Gemini vision analysis for every fashion feature.

## Phase 5 — Fashion Recommendation Engine
Replace the local fallback engine with feature-specific structured Gemini outputs and grounded recommendation schemas.

## Phase 6 — Real Image Generation
Complete image-generation UI and pass fabric/identity/style constraints to the provider. Add regeneration and compare workflows.

## Phase 7 — Fabric-to-Dress
Add source-fabric preservation prompts, garment variations, stitching details, and 3–4 generated looks.

## Phase 8 — Styling and Matching
Add outfit, accessory, footwear, and jewellery multi-image matching and three complete styling combinations.

## Phase 9 — Fashion Chat
Add persistent conversation context, image follow-ups, image requests, and fashion-only guardrails.

## Phase 10 — Accounts and History
Add JWT registration/login, PostgreSQL or cloud database, favorites, saved designs, feedback, and per-user history.

## Phase 11 — Testing
Use API tests, provider mocking, browser tests, image validation, and accessibility checks.

## Phase 12 — Deployment
Deploy FastAPI and frontend behind HTTPS, configure CORS, secret management, object storage, CDN, monitoring, and backups.
