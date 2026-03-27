# BhagNarutoBhag V2 Upgraded Folder Structure

## 1. Goal
The V2 structure should support four major concerns:
- React app shell
- Phaser gameplay client
- real-time multiplayer backend
- Postgres-backed persistence

This project should no longer be organized only for a small frontend game. It should be structured to support PvP, survival mode, matchmaking, progression, and cosmetics cleanly.

## 2. Recommended Project Structure
```text
root/
  client/
  server/
  shared/
```

## 3. Folder Overview

### `client/`
This should contain the React + Phaser frontend.

Suggested structure:
```text
client/
  src/
    app/
    pages/
    components/
    game/
    data/
    services/
    hooks/
    utils/
    assets/
    styles/
```

### `server/`
This should contain the Node multiplayer backend and Postgres persistence layer.

Suggested structure:
```text
server/
  src/
    config/
    db/
    repositories/
    rooms/
    matchmaking/
    game/
    systems/
    services/
    utils/
```

### `shared/`
This should contain code shared by client and server.

Suggested structure:
```text
shared/
  constants/
  types/
  gameData/
  utils/
```

## 4. Client Structure in Brief

### `client/src/app/`
Application setup.
- router
- global providers
- shell layout
- app bootstrap

### `client/src/pages/`
Screen-level React pages.
- Home
- ModeSelect
- CharacterSelect
- Lobby
- Matchmaking
- Results
- Store
- Settings

### `client/src/components/`
Reusable React UI parts.
- buttons
- cards
- dialogs
- HUD wrappers
- shop panels
- lobby widgets

### `client/src/game/`
All Phaser gameplay code.

Suggested structure:
```text
client/src/game/
  core/
  scenes/
  entities/
  systems/
  ui/
  net/
```

#### `client/src/game/core/`
- phaser config
- game bootstrap
- scale setup

#### `client/src/game/scenes/`
- BootScene
- PreloadScene
- PvPScene
- SurvivalScene

#### `client/src/game/entities/`
- player
- projectile
- arena objects
- survival enemies

#### `client/src/game/systems/`
- combat system
- input system
- ability system
- cooldown system
- survival spawn system

#### `client/src/game/ui/`
- in-game HUD
- health bars
- timers
- cooldown display
- score panels

#### `client/src/game/net/`
- socket client
- state sync helpers
- client prediction helpers
- room event handlers

### `client/src/data/`
Static frontend-accessible config.
- characters
- skills
- arenas
- cosmetics
- store items

### `client/src/services/`
App services for:
- auth or profile client
- matchmaking requests
- inventory
- local save handling
- API communication

### `client/src/hooks/`
- responsive hooks
- local storage hooks
- input hooks
- profile hooks

### `client/src/utils/`
- math helpers
- formatting helpers
- UI helpers

### `client/src/assets/`
Suggested structure:
```text
client/src/assets/
  sprites/
  arenas/
  audio/
  effects/
  icons/
  ui/
```

### `client/src/styles/`
- global styles
- theme variables
- shared component styles

## 5. Server Structure in Brief

### `server/src/config/`
- env config
- game tuning config
- matchmaking config
- database config

### `server/src/db/`
- Postgres client setup
- connection helpers
- migration runner
- schema bootstrap

Postgres should store durable game data such as:
- accounts
- verified email or mobile
- usernames
- currencies
- unlocks
- cosmetics
- match history

### `server/src/repositories/`
- users repository
- profiles repository
- currencies repository
- unlocks repository
- cosmetics repository
- match history repository

This folder should contain all direct Postgres query logic.

### `server/src/rooms/`
- room creation
- room lifecycle
- room state management

### `server/src/matchmaking/`
- queue logic
- room assignment
- player matching

### `server/src/game/`
- authoritative match loop
- state updates
- round or match rules

Live match state should stay here or in related room memory, not in Postgres.

### `server/src/systems/`
- damage validation
- cooldown validation
- collision or hit resolution
- reward calculation

### `server/src/services/`
- OTP service
- auth service
- profile loading
- currency updates
- unlock handling
- reward settlement
- store or purchase handling

### `server/src/utils/`
- timers
- ids
- logging helpers

## 6. Shared Structure in Brief

### `shared/constants/`
- match constants
- balance defaults
- event names
- economy defaults
- username rules
- unlock costs

### `shared/types/`
- player state
- room state
- match result
- inventory or currency shapes
- user
- profile
- wallet
- unlock state

### `shared/gameData/`
- character definitions
- skill definitions
- arena metadata
- economy constants

### `shared/utils/`
- serialization helpers
- shared math helpers

## 7. Step-by-Step Build Order for Structure
1. Split the project conceptually into `client`, `server`, and `shared`.
2. Build `client/src/app`, `pages`, and `components` for the React shell.
3. Build `client/src/game/core`, `scenes`, `entities`, and `systems` for local gameplay.
4. Add `client/src/game/net` for realtime communication.
5. Add `server/src/db` for Postgres connection, migrations, and schema setup.
6. Add `server/src/repositories` for users, profiles, currencies, unlocks, cosmetics, and match results.
7. Add `server/src/rooms`, `matchmaking`, and `game` for multiplayer flow.
8. Add `shared/constants`, `types`, and `gameData` so client and server stay aligned.
9. Add `client/src/data` and `client/src/assets` for characters, arenas, and cosmetics.
10. Add auth, OTP, economy, progression, and store-related services on the server.
11. Add Survival Mode systems inside `client/src/game` while reusing shared combat rules.

## 8. Final Idea
This upgraded structure supports a real multiplayer game instead of a simple frontend-only project. It keeps UI, gameplay, networking, and Postgres-backed persistence separate, which will make future additions like 3v3, ranked mode, more arenas, more characters, and richer progression much easier.
