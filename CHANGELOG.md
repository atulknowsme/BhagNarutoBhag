# Changelog

All notable changes to this repository should be documented in this file.

## [Unreleased]

### Added
- Frontend onboarding flow with username check, email OTP request, OTP verification, and profile bootstrap into the home lobby.
- Frontend auth session provider with local profile bootstrap and guarded routes for authenticated screens.
- Multiplayer lobby shell with queue-focused dashboard cards, profile rail, and quick actions.
- Redis-backed matchmaking queue scaffolding with join, leave, status, and room listing endpoints in nodeserver.
- Frontend lobby wired to matchmaking APIs with queue status polling and join/leave actions.
- Dedicated waiting-room flow with protected route, shared matchmaking context, and room-ready status panels.
- Socket.IO queue subscription flow between nodeserver and frontend matchmaking context.
- Pre-match room screen with socket-synced room membership and ready toggles.
- Countdown-based room launch handoff into the gameplay route with shared match metadata.
- Minimal realtime arena with socket-synced player movement inside room-backed gameplay sessions.
- Explicit sign-in and sign-up auth modes for the email OTP flow.

### Changed
- Hardened nodeserver auth flow with email normalization, OTP resend throttling, clearer HTTP error handling, and stricter profile route validation.
- Frontend routing now starts at the auth screen, restores stored profiles on reload, and redirects signed-out users away from protected routes.
- Home screen now acts as a post-login arena lobby instead of a plain navigation list.
- Lobby actions now talk to the queue API and surface live queue feedback in the UI.
- Queue state is now shared across the app so players can move between lobby and waiting-room without losing status.
- Realtime queue and room-ready updates now arrive over sockets instead of client polling.
- Matched players now hand off into a shared room state instead of stopping at a waiting-room placeholder.
- When all players are ready, the room now transitions through a live countdown and opens the gameplay route as a room-backed session.
- Multiplayer room sessions now carry live player positions, and the gameplay route renders a synced arena instead of only showing room metadata.
- Auth now separates existing-account sign-in from new-account sign-up in both backend validation and frontend UX.
- Nodeserver health now reports Redis readiness and startup now connects Redis before serving requests.

## [2026-03-28]

### Added
- Nodeserver auth backbone with Postgres-backed `users`, `otp_codes`, `profiles`, and `wallets`.
- Email OTP flow scaffolding in nodeserver services.
- Daily file logging support for nodeserver.

### Changed
- Repo reorganized into separate `frontend/` and `nodeserver/` workspaces.
- Backend framework direction updated to Express-based nodeserver bootstrap.

## [2026-03-27]

### Added
- `AGENTS.md` contributor guide for the repository.
- V2 planning documents for multiplayer architecture and folder structure.
