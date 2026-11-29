# India Port Watch

Static maritime port dashboard foundation for GitHub Pages, with a separate Supabase project.

## Publish
The repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`. Upload the contents of this folder to the repository root, select **GitHub Actions** under **Settings → Pages**, and the workflow will deploy on pushes to `main`.

## Supabase
The site uses a browser-safe publishable key. Set the Supabase Auth Site URL to `https://weirdofactory.github.io/india-port-watch/` and add `https://weirdofactory.github.io/india-port-watch/**` as an allowed redirect URL.

Never commit a service-role key or database password.

## Data limitations
The port directory is a starter register, not a complete official list. Vessel positions, ETAs, metrics and activity are simulated; no live AIS provider is connected. Verify port records against official sources before operational use.
