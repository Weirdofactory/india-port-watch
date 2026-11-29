# India Port Watch

Static maritime port dashboard foundation. Hosted with GitHub Pages and connected to a separate Supabase project.

## Deploy

The GitHub Actions workflow in `.github/workflows/pages.yml` deploys the repository root to GitHub Pages whenever changes are pushed to `main`.

In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. Then upload the contents of the `india-port-watch` website folder to the repository root (so `index.html`, `app.js`, `styles.css`, `config.js`, and `data/` are at the top level). Do not upload the parent folder itself.

## Data status

The current foundation includes a starter port register. Vessel positions and vessel activity are simulated and are not live AIS. Verify port master records against official sources before operational use.

## Security

Only a Supabase publishable key belongs in browser code. Never commit a Supabase service-role key or database password.
