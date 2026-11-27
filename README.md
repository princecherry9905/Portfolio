# Prince Kumar’s portfolio

From this folder run `python3 serve.py`, then visit http://localhost:8767/. The home page opens the animated code wall with source excerpts from Prince’s projects and a portrait generated from his photo. Select **enter ↩** to open the terminal. The terminal lets visitors explore projects, open-source contributions, skills and themes.

The site has no runtime API keys or build dependencies. Serve the folder at the root of a static host.

## Editing

The intro and terminal use the identity and project details in `portfolio.config.json`. Run `node scripts/build-data.mjs` to update its pages. To refresh GitHub statistics and source excerpts, sign in with GitHub CLI and run `node scripts/build-data.mjs --fetch-github`. The repository snapshot is bundled for offline viewing.

The original template license is included in LICENSE.
