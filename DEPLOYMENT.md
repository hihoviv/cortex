# Deploying a Prototype Link (optional)

ConstructEd suggests a publicly accessible prototype link "if possible". CORTEX is a static site: no server, database, environment variables or API keys. Any free static host works. **Live now:** https://hihoviv.github.io/cortex/, via Option C below (GitHub Pages). Every push to `main` re-runs the tests and redeploys. Options A and B are alternatives.

Build locally first, to confirm it works:

```bash
npm install
npm run build        # output goes to dist/
npm run preview      # check http://localhost:4173
```

The build uses relative paths and hash URLs (`#/map`), so it works from any folder or subpath with no extra server settings.

## Option A: Netlify Drop (easiest, no Git needed)

1. Run `npm run build`.
2. Go to app.netlify.com/drop (a free account is required).
3. Drag the `dist` folder onto the page. You get a public URL in seconds.

## Option B: Vercel or Netlify from GitHub (auto-updates on every push)

1. Push the repository to GitHub (see SUBMISSION_CHECKLIST.md).
2. In Vercel ("Add New → Project") or Netlify ("Add new site → Import from Git"), pick the repository.
3. Settings: framework **Vite**, build command `npm run build`, output directory `dist`.
4. Deploy. Both have free tiers that easily cover this project.

## Option C: GitHub Pages

1. Push the repository to GitHub.
2. The workflow is already in this repo at `.github/workflows/deploy.yml`: checkout → `actions/setup-node` (Node 20+) → `npm ci` → `npm run build` → `actions/upload-pages-artifact` with `path: dist` → `actions/deploy-pages`.
3. In the repository's **Settings → Pages**, set *Source* to **GitHub Actions**.
4. The site appears at `https://<your-username>.github.io/<repo-name>/`. No `base` change is needed, because the build already uses relative paths.

## After deploying

- Open the link in a private window, click **Skip — explore the demo**, and run the **Guided demo** once to confirm it works.
- Each visitor's data stays in their own browser. Nothing is shared between visitors, and nothing is sent to the host.
- Add the link to the Devpost "Try it out" field and to README.md.
