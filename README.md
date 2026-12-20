# Ollie Leech Super Repo

Monorepo for Ollie Leech (`DegenTears`). It combines a new Character & Unicode Inspector, the original project repositories, and a tracked-fork index.

Open the web hub from the repo root after starting a static server.

## Structure

```
.
├── index.html                      # Root web hub
├── hub.css
├── apps/
│   └── character-inspector/        # Static Unicode inspector
├── projects/
│   ├── Ollie/                      # NFT Conception — Legacy Limited
│   ├── MyCryptoProfile.md/         # Litentry/Substrate profile + Monte Carlo simulator
│   ├── Ollie-Lee/                  # Civic Node
│   ├── legacy-limited/             # Audio library manifest PowerShell runner
│   └── strait-guard/               # Vesper Strait pixel-art tanker game
└── scripts/                        # Data and browse-page generators
```

## Run the hub and inspector

No build step is required for the hub or the inspector.

```bash
python3 -m http.server 8000
```

- Hub: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- Character & Unicode Inspector: [http://127.0.0.1:8000/apps/character-inspector/](http://127.0.0.1:8000/apps/character-inspector/)
- Strait Guard: [http://127.0.0.1:8000/projects/strait-guard/](http://127.0.0.1:8000/projects/strait-guard/)

## Run each incorporated project

### Character & Unicode Inspector

Static files in `apps/character-inspector/`. Search by character, name, category, or hex code point. Paste any character to inspect it. Click inspector values to copy them.

### Ollie

```bash
cd projects/Ollie
npm install
npm run dev
```

### MyCryptoProfile.md

```bash
cd projects/MyCryptoProfile.md
python3 -m pip install -r requirements.txt
python3 main.py
python3 -m pytest
```

### Ollie-Lee

```bash
cd projects/Ollie-Lee
npm install
npm run dev
```

### legacy-limited

Windows PowerShell runner. See `projects/legacy-limited/README.md`.

```powershell
.\Invoke-AudioManifest.ps1 -LibraryRoot "D:\AudioLibrary"
```

### strait-guard

```bash
cd projects/strait-guard
python3 -m http.server 8741
```

Or open `projects/strait-guard/vesper-strait.html` directly. Tests: `npm test`.

## Import status

| Project | Source | Status |
| --- | --- | --- |
| Ollie | https://github.com/DegenTears/Ollie | Imported |
| MyCryptoProfile.md | https://github.com/DegenTears/MyCryptoProfile.md | Imported |
| Ollie-Lee | https://github.com/DegenTears/Ollie-Lee | Imported |
| legacy-limited | https://github.com/DegenTears/legacy-limited | Imported |
| strait-guard | https://cursor.com/codebase/ollie-leech/strait-guard | Imported |

Nested `.git` directories were stripped so these trees live in this single monorepo.

To refresh a project later:

```bash
git clone https://github.com/DegenTears/Ollie.git /tmp/Ollie
rm -rf /tmp/Ollie/.git
rsync -a --delete /tmp/Ollie/ projects/Ollie/
```

The same copy pattern works for the other imported repositories. `git subtree add --prefix=projects/<repo-name> <url> <branch>` is the alternative if you want to keep upstream history.

## Tracked Forks

These third-party forks are tracked here and are not vendored, to keep the Super Repo small.

| Fork | GitHub |
| --- | --- |
| last30days-skill | https://github.com/DegenTears/last30days-skill |
| bandit-robotics | https://github.com/DegenTears/bandit-robotics |
| echo | https://github.com/DegenTears/echo |
| plugin-marketplace | https://github.com/DegenTears/plugin-marketplace |
| polkadot-spec | https://github.com/DegenTears/polkadot-spec |
| rapier | https://github.com/DegenTears/rapier |
| stagehand | https://github.com/DegenTears/stagehand |
| stitch-skills | https://github.com/DegenTears/stitch-skills |
| xai-cookbook | https://github.com/DegenTears/xai-cookbook |
| xai-sdk-python | https://github.com/DegenTears/xai-sdk-python |
