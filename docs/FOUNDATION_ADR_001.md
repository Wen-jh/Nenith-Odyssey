# ADR-001: A Golden Reference Scene BEFORE mass production

**Status:** Accepted as a development-process decision; proposed projection values are **NOT accepted**.

**Context:** v1.20-v1.26 repeatedly implemented gameplay before harmonizing camera, character scale, NPC assets and building metrics. Ad-hoc per-scene Canvas drawing and the separate `whaleHUD()` implementation produced visual regressions. Existing Tide Isle and Whale Island coordinates are not defined in physical metres. Prior `60` degree angles and `32` world-unit tiles must not be interpreted as validated production targets.

**Decision:** Introduce V2 metric candidates isolated from v1.x saves. Build one generic test lot from data, force all objects through a single orthographic projector and ground anchor, evaluate at 35/45/55/60 degrees, and require recorded visual acceptance before freezing parameters. Treat existing art and runtime paths as prototypes. Preserve working gameplay but stop creating official map areas until preproduction assets pass approval.

**Consequences:** Less immediate world expansion but smaller rework risk. No silent pixel/world conversion. Additional source files and an asset acceptance gate. The legacy runtime continues to work unchanged, including old save formats. No claim of commercial authorization or official geographic accuracy.

**Alternatives rejected:** (a) globally rescale the hero until the door looks right (hides inconsistent physical units); (b) create full-island maps in temporary shapes and call them finished (repeats art debt); (c) immediately switch to real-time WebGL 3D without character/scene art validation (does not solve the production process issue).
