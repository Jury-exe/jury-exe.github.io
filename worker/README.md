# Worker Secrets

Local development secrets go in `worker/.dev.vars`. This file is ignored by git.

```ini
API_KEY=your_real_gemini_api_key_here
# GEMINI_MODEL=models/gemini-2.5-flash
```

`API_KEY` is still accepted so existing local and Cloudflare secrets keep working.
`GEMINI_API_KEY` is also supported if you prefer the more explicit name. The Worker
tries Gemini 2.5 Flash first, then falls back to another Flash-family model if Google
rejects that model for the current key.

For the deployed Cloudflare Worker, set the secret with:

```sh
npm run worker:secret
```

Commits pushed to `main` redeploy the worker through GitHub Actions when these paths change:

- `worker/**`
- `package.json`
- `package-lock.json`
- `.github/workflows/deploy-worker.yml`

Add these repository secrets in GitHub before relying on automatic deploys:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The frontend should call the worker through `src/lib/workerClient.ts`; do not put private API keys in Vite `VITE_` variables because those are exposed to the browser.

GitHub Pages deploys through `.github/workflows/deploy-pages.yml`. Set the repository variable `VITE_WORKER_URL` to the deployed worker URL so production Pages builds call the worker.
