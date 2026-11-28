# Prince Kumar · Full Stack Developer

Run `python3 serve.py` in the repository root and visit http://localhost:8767/. Deploy the directory at the root of a static host. No frontend build or browser API token is required.

The home page includes searchable public repositories, developer analytics, contributions to other owners’ projects, skill evidence and professional links. The original template’s code wall is at `/code-wall.html` and its terminal is at `/site/`.

## GitHub data

The browser requests every page of GitHub’s public repository list and fetches a repository’s full language breakdown when its detail view opens. If GitHub is unavailable or rate limited, the page uses the dated snapshot in `data/github.json`.

The **Refresh public GitHub portfolio data** workflow runs daily and supports manual runs. It uses the repository token to fetch public REST data and the GitHub GraphQL contribution calendar. It replaces the snapshot only after the whole fetch succeeds. For a local refresh, authenticate the GitHub CLI and run `python3 scripts/sync-github.py`.

Language shares use code bytes from original public repositories. PR and issue history uses public items authored by Prince in repositories owned by other accounts. Merges use GitHub’s merge timestamp. Completed issues are those marked completed by GitHub, which does not establish who closed them. Recent activity comes from GitHub’s public events feed.

## Skill levels

Edit `data/skills.json`. Each skill has an evidence URL. Set its `level` to `Beginner`, `Intermediate`, `Advanced` or `Expert` to display a labeled four-step indicator. Leave it `null` to show evidence alone.

Edit curated project descriptions in `portfolio.config.json`. To refresh the legacy terminal content and its code wall, use `node scripts/build-data.mjs --fetch-github`. The original template license is included in LICENSE.
