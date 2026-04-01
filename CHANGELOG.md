# Changelog

All notable changes to this repository should be documented in this file.

## [Unreleased]

### Added
- Frontend onboarding flow with username check, email OTP request, OTP verification, and profile bootstrap into the home lobby.
- Frontend auth session provider with local profile bootstrap and guarded routes for authenticated screens.

### Changed
- Hardened nodeserver auth flow with email normalization, OTP resend throttling, clearer HTTP error handling, and stricter profile route validation.
- Frontend routing now starts at the auth screen, restores stored profiles on reload, and redirects signed-out users away from protected routes.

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
