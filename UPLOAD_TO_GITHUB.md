**Current full-project handoff:** V2.0 Pre9 includes the working M2/M4 Whale Island traversal scene and all Git history. This ZIP contains an actual `.git` directory. The GitHub remote may still need a credential/connection from the recipient computer; a local commit is NOT proof of a remote push.

# Nenith Odyssey · one-ZIP GitHub delivery

This delivery ZIP contains the **entire checked-in source AND `.git/` history**. Unlike a plain source ZIP or Git bundle, the extracted directory is already a real Git working tree.

## Upload from a computer with Git and access to GitHub

1. Extract the ZIP. Open a terminal **inside the `Nenith-Odyssey` folder** (the folder that contains `.git`, `README.md` and `package.json`).
2. Use a new GitHub token (do not re-use any token previously shared in chat), or your SSH key. Never paste credentials into the repository.
3. Run:

```sh
git status
git log -1 --oneline
git remote set-url origin https://github.com/Wen-jh/Nenith-Odyssey.git
bash tools/push_github.sh
```

The supplied push helper first checks GitHub's current `main`. It does **not** force-push: if histories conflict, it pushes a separate `import/` branch instead of replacing `main`. The helper prompts invisibly for a *new* token when running interactively with HTTPS. On Windows, use Git Bash.

Do not upload the ZIP as a single file to a GitHub repository page: that would store an archive, not populate the repository. The correct action is to **extract, then Git push**.

## Local verification

```sh
npm run test:preproduction
npm run test:camera
node tools/generate_camera_matrix.cjs --check
node tools/generate_hud_occlusion.cjs --check
python3 test/browser_hud_occlusion.py
```

The current stage is M2 (V2.0 pre8), pending human review. New HUD composition preview: `tools/hud-occlusion.html`. No production camera or official game art is claimed to be approved.

V2.0 pre6 also includes `character/metric_trials/` **reversible fixed-scale candidate GLBs**, real weighted-foot contact audits, the offline skinned-mesh review `tools/metric-rig-review.html`, and a local Blender import bridge. These are not formally approved production assets. Original playable game, original GLB models and atlases remain unchanged.

If you need the full real-mesh diagnostic validation locally: `python3 -m pip install numpy pillow`, then `npm run test:metric:visual`. The regular preproduction test already checks metric GLB integrity and snapshot consistency.

V2.0 pre8 includes experimental contact-foot IK GLBs and an offline before/after review (`tools/contact-motion-review.html`). **Do not replace the original game assets**; these clips require non-looping root-motion extraction and Blender inspection. All historical Git commits and `.git` directory are included in the full single-ZIP delivery.

V2.0 pre8 adds the **independent**, offline `tools/root-motion-player.html` continuous Root-motion experiment and its tests. No existing game runtime or save is modified; the M2/M3 quality gates remain closed. See `docs/ROOT_MOTION_PLAYBACK_V2.md`.
