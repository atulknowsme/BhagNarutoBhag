# BhagNarutoBhag V2 Step-by-Step Plan

## 1. Vision
BhagNarutoBhag V2 will become a Naruto-inspired real-time multiplayer action game. The main experience will be a fast 2v2 PvP team battle mode designed for mobile and desktop. Survival Mode will remain as a secondary mode for solo play, practice, and replay value.

For now, sprite sheets can be sourced temporarily from Spriters Resource during development.

## 2. User Onboarding and Account System
Every player should have a verified account before entering online multiplayer.

### Onboarding Flow
The onboarding flow should be:
- user enters a unique username
- user enters mobile number or email
- system sends OTP
- user verifies OTP
- account gets created
- player enters the game lobby

### Account Rules
- every username must be unique
- mobile number or email should be verified before account activation
- one player profile should store progression, currencies, cosmetics, unlocks, and match history
- guest access should not be used for PvP matchmaking

### Account Features
The account system should support:
- sign up
- login with OTP
- profile creation
- username availability check
- account recovery through mobile or email OTP

## 3. Main Game Direction

### Main Mode: 2v2 PvP
The main mode should be real-time 2v2 arena combat.

Core match style:
- team deathmatch
- 3 to 5 minute matches
- short rounds with high action
- mobile-friendly controls
- fair skill-based combat

### Secondary Mode: Survival
Survival Mode should remain in the game as a side mode.

Its purpose:
- practice character controls
- reuse maps and combat systems
- help solo players enjoy the game
- provide extra coins and progression

## 4. Core Gameplay Features
Each player-controlled character should have:
- movement
- basic attack
- dash
- skill 1
- skill 2

Gameplay goals:
- easy to learn
- strong Naruto-style action feel
- deep enough for team play
- responsive on mobile

The current obstacle-based runner gameplay should be removed completely.

## 5. Characters
The first playable version should launch with 4 characters:
- Naruto
- Sasuke
- Kakashi
- Hinata

### Launch Access
- 2 characters free by default
- 2 characters unlockable using coins

### Character Design Direction
- Naruto: balanced fighter with clone-style pressure
- Sasuke: fast burst attacker with lightning-style skill
- Kakashi: tactical fighter with precision attacks
- Hinata: close-range combo fighter with speed and pressure

### Skill Design Rule
New skills unlocked later should be sidegrades only. They should change playstyle, not create stronger pay-to-win characters.

## 6. Match Features
Each PvP match should include:
- two teams of two players
- one arena
- health-based combat
- respawn or round-based rules
- score tracking
- timer
- match result screen

Suggested win condition:
- team with more eliminations at the end of the timer wins
- or first team to hit the target score wins

## 7. Arena Design
The first version should launch with 2 arenas.

Arena goals:
- small enough for fast action
- clear movement space
- visually different themes
- fair layout for both teams

Arena ideas:
- Hidden Leaf training ground style map
- forest battle arena style map

## 8. Multiplayer and Backend
Real-time PvP should use an authoritative Node server.

This backend should handle:
- OTP generation and verification
- username validation
- account creation and login
- profile loading
- room creation
- player joins
- matchmaking
- game state sync
- hit validation
- score updates
- match completion

### Lobby Features
The first version should support:
- private room with code
- casual matchmaking queue

Ranked mode should not be part of the first release.

## 9. Progression and Economy

### Coins
Coins should be earned by:
- playing PvP matches
- winning matches
- completing basic goals
- playing Survival Mode

Coins should be used for:
- unlocking characters
- unlocking sidegrade skills

### Gems
Gems should act like premium currency.

Gems should be used for:
- cosmetics
- optional faster unlocks
- profile or visual customization

### Fairness Rule
Progression should never make PvP unfair. No direct stat boosts should be sold or locked behind premium currency.

## 10. Cosmetics
Cosmetics can improve retention without damaging fairness.

Suggested cosmetic types:
- character skins
- skill effect colors
- profile icons
- banners
- emotes

## 11. Survival Mode Features
Survival Mode should remain single-player for the first version.

It should include:
- endless or timed survival
- enemy waves
- score tracking
- temporary run upgrades
- character practice space

This mode should reuse:
- combat system
- player characters
- some arenas or arena assets

## 12. Mobile and Desktop Support

### Mobile
The game should be built mobile-first.

Required mobile features:
- virtual joystick
- attack button
- dash button
- two skill buttons
- responsive HUD
- support for portrait and landscape if possible

### Desktop
Desktop should support:
- keyboard movement
- attack keys
- dash key
- skill hotkeys

## 13. UI and Screen Flow
The app should include:
- OTP Login / Signup Screen
- Username Setup Screen
- Home Screen
- Mode Selection Screen
- Character Selection Screen
- Lobby Screen
- Matchmaking Screen
- Match HUD
- Results Screen
- Store Screen
- Settings Screen

## 14. Technical Architecture
- React should manage pages, menus, store, and lobby UI
- Phaser should manage the actual gameplay scene
- the backend should manage multiplayer rooms and realtime match state
- the backend should also manage account verification, OTP flow, and player profiles
- game systems should be modular so Survival and PvP can share core combat logic

Important data areas:
- account data
- username registry
- OTP verification state
- characters
- skills
- arenas
- match rules
- progression
- economy
- cosmetics
- save or profile data

## 15. Step-by-Step Build Order
1. Build the account onboarding system with unique username input and mobile number or email OTP verification.
2. Create backend support for OTP generation, verification, username validation, account creation, and login.
3. Set up Phaser inside the existing React project.
4. Build a single local arena scene with movement, camera, attack, dash, and two skills.
5. Replace GIF-based art with temporary sprite sheets.
6. Implement 4 playable characters with unique combat feel.
7. Build the first 2 arenas.
8. Add local PvP combat rules, health, damage, collision, and win logic.
9. Add Survival Mode using the same combat base.
10. Create the Node backend for rooms, matchmaking, profiles, and authoritative game state.
11. Connect the frontend client to the backend for account login, real-time 2v2 matches, and profile loading.
12. Add private rooms and casual matchmaking queue.
13. Add coin, gem, character unlock, and skill unlock systems.
14. Add cosmetics and store flow.
15. Add mobile controls and responsive layouts.
16. Add menu flow, lobby flow, onboarding flow, results, settings, and progression screens.
17. Balance characters, improve performance, and polish VFX, SFX, and responsiveness.

## 16. Testing Goals
- signup should work with unique username validation
- OTP should be sent and verified correctly for mobile or email
- verified users should be able to log in and load the correct profile
- 2v2 matches should connect, run, and finish correctly
- mobile controls should feel responsive
- the 4 launch characters should feel different but balanced
- the 2 arenas should be fair for both teams
- Survival Mode should work independently of multiplayer
- coins, gems, unlocks, and cosmetics should persist correctly
- load time should be much better than the old GIF-heavy version

## 17. Final Goal
BhagNarutoBhag V2 should feel like a fast Naruto-inspired multiplayer action game with fair PvP, strong mobile support, satisfying combat, meaningful unlocks, and a replayable solo survival mode.
