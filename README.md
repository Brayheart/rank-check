# Google Search SERP Review (No-Code)

A single-page web app that lets non-technical teammates upload the Google Search Console "Top queries" CSV, instantly build Google-result links, and auto-flag which queries already average in the top results—no scripts, no API keys, no paid services. Host it on GitHub Pages (or any static host) so reviewers just open a URL, drop in the CSV, and get straight to work.

## Features
- Drag-and-drop (or select) the GSC CSV and preserve clicks, impressions, CTR, and average position.
- Auto-build Google Search links per query so reviewers can open SERPs in one click.
- Automatically mark queries as “Likely ranking” vs. “Needs review” based on the average position column (threshold is adjustable, default ≤10).
- Filter down to only the “Needs review” rows so humans focus on true outliers.
- Export the processed report to CSV or JSON for handoff back to the team.
- Everything runs client-side—CSV contents never leave the reviewer’s browser.

## Quick start
1. Clone this repo and push it to GitHub (or any static hosting provider).
2. In GitHub, open **Settings → Pages** and point Pages to the `main` branch (root). GitHub will give you a public URL like `https://your-org.github.io/google_search_automation/`.
3. Share that URL with the review team. They can now:
   - Open the link in any modern browser
   - Upload the latest `*-Queries.csv`
   - Enter the client domain
   - (Optional) add a location hint to match the client’s market
   - Adjust the “Top result threshold” if they only care about top 3 / top 5, etc.
   - Toggle “Show only queries that still need manual review” and work down the short list
   - Download the link-ready report once ready

## Local preview
Just open `index.html` in your browser, or run a tiny static server if you prefer:
```bash
python3 -m http.server 8000
open http://localhost:8000
```

---
Questions or enhancement ideas? Drop an issue or PR—this setup is intentionally lightweight so you can tweak it for other clients or SERP providers quickly.
