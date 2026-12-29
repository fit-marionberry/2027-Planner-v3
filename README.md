# Chloe's 2027 Planner · Version 3

Complete static website release, December 2026. It preserves the previous planner's data schema and Supabase synchronization.

## Publish to a new GitHub repository

1. On your existing planner, make a backup via Settings and backup. Click Sync now and wait for Synced.
2. Unzip this package. Create a new repository (e.g. 2027-Planner-v3). For GitHub Pages on GitHub Free, make it public; do not add any private planner JSON, backups or passwords.
3. Upload the CONTENTS of the extracted folder (not the ZIP itself). Ensure index.html, app/, themes/, cloud-config.js and sw.js are at the repository root.
4. In the repository Settings → Pages, select Deploy from a branch, main, / (root), then Save.
5. When Pages publishes, open the given website URL on Mac and iPhone and sign in with the same Supabase email and password as before.
6. Your existing remote planner should load. No additional SQL setup is required if the original cloud project is working. If asked to import a planner, check the account and project configuration before proceeding.
7. In the Career page, paste your career Google Sheet link into the field and save. This keeps the personal URL out of the public source.

The repository contains website code only (including the public Supabase URL and publishable key, not a service-role key). Private entries are in your existing Supabase planner_sync row, subject to its existing login and row-level security policies. Do not upload your private plan or backups to GitHub.

## Changes in v3

- Collapsible desktop sidebar; larger Focus shortcut; Daily navigation ordered Today, Academic, Exercise, Reflections.
- Academic: random two Tripos questions each visit from your private question bank, text and/or image, optional year and question number.
- Respect, Now: three goal images with captions, Nutrition and Articulation notes, three Posture images.
- Reflections: gratitude (three fields initially, add more), brain dump, three dated love-language notes and gratitude archive.
- Exercise: Physio, Calf raises, No exercise (#d9a3a0); strength and calf raise details, sleep retained; historical records retained.
- Career spreadsheet link, previous focus timer/stopwatch/history, learning and library retained.
- Year at a glance, Life wheel and Goals removed from navigation; their old data is untouched.

## Data and versioning

The original and new websites share your Supabase account and planner row. Different repositories preserve different website designs, but do not create separate snapshots of your tracker data. Use v3 for new entries and avoid editing the same records simultaneously on both versions. Back up regularly. Image uploads are reduced to JPEG on-device, limited to about 160 KB per image and 1 MB combined in the existing synchronized state. Download important original images separately; use pasted text for large questions or when the image limit is reached.

The website uses DM Sans from Google Fonts when available; fallback system fonts work offline. The service worker caches the static site, and the app can sync when online. Local data and images are cached by the browser; sign out on shared devices.
