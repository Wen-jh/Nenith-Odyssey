# GMZH V2.0.0-pre1 - foundation, not a new map

**Actual scope:** art/space preproduction framework and safe build-system refactor. No new official explorable regions, NPC stories, model remodels or combat mechanics are claimed.

## Changes

- Added a standalone, fully offline Golden Reference Scene (camera trial and 1-metre comparison of adult, adolescent, child, doorway, house, tree, fence, crate and lamp).
- Declared a V2 candidate camera/scale standard with both old coordinate conversions explicitly unknown.
- Moved historical JS bundling order out of Python hardcoded string to a grouped data manifest.
- Added fail-fast bundled resource placeholders and atomic HTML writes; rebuilt v1.26 release HTML remains byte-identical to its baseline before these infrastructure changes.
- Added standard, proxy asset and production asset registers with independent M2 and M3 stage gates.
- Added pure projection library with four-elevation dimensional tests, six negative validator cases, and interactive Chromium regression across desktop, mobile portrait and landscape.
- Audited eight historical 17-bone GLB assets; found missing turn/interact/hurt actions. None was promoted to formal production.
- Preserved original main/Whale/Tide Island gameplay scripts and save keys. No destructive deletion before migration.

## Open gates

- M2 visual acceptance: **BLOCKED**, requires human review and camera freeze.
- M3 production asset approval: **BLOCKED**, original source models and finished required actions not approved.
- New Whale Island production map: **NOT STARTED**, by design. v1.26 remains a fully functional prototype.

## Build and QA

See `docs/FOUNDATION_V2.md`, `docs/QA_V2.md` and `docs/legacy-rig-audit-v2.json`. Use `npm run test:preproduction` for the dependency-light suite and `python3 test/browser_foundation.py` for actual Chromium rendering.
