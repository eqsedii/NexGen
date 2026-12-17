# NexGen website + Admin Management System: Cloudflare setup

Everything (website, admin, database, emails) runs from this one GitHub repo on Cloudflare.
Upload the files to GitHub and Cloudflare publishes them automatically.

## Files
- `wrangler.jsonc` : Cloudflare settings (Worker name `nexgen`, database, emails)
- `worker/` : the admin backend (`index.js`) and the starting product list (`seed.json`)
- `admin/` : the Admin Management System pages (open /admin on your site)
- `media/` : photos, logos and videos
- everything else is the public website

## 1. Put the files on GitHub
Upload all files and folders to the root of the `NexGen` repo (replace the old ones).

## 2. Put the domain on Cloudflare
1. Create a free account at cloudflare.com.
2. Add a domain: `nexgenmedicalsuppliesltd.co.ke`, choose the Free plan.
3. Cloudflare shows two nameservers. At the place where you bought the domain, replace the current nameservers with these two.
4. Wait until Cloudflare says the domain is Active (minutes to a few hours).

## 3. Create the Worker from GitHub
1. Cloudflare > Workers & Pages > Create > Import a repository (GitHub). Allow access to the `NexGen` repo.
2. Project name: `nexgen` (exactly).
3. Build command: leave empty. Deploy command: `npx wrangler deploy`. Save and deploy.
4. The first deploy creates the database automatically. Open the `nexgen.<your-name>.workers.dev` address it shows to test.

## 4. Connect your domain
Worker `nexgen` > Settings > Domains & Routes > Add > Custom domain. Add `nexgenmedicalsuppliesltd.co.ke`, then add `www.nexgenmedicalsuppliesltd.co.ke` too.

## 5. Create the admin account
Open `https://nexgenmedicalsuppliesltd.co.ke/admin` > Create account. Use an email listed in `ADMIN_EMAILS` in `wrangler.jsonc` (currently business@nexgenmedicalsuppliesltd.co.ke and nexgenmedicalsupplies@gmail.com). Only the first sign-up is open; after that, add more admins in Settings.

## 6. Turn on emails (Resend)
1. resend.com > Domains > Add domain `nexgenmedicalsuppliesltd.co.ke`. Add the DNS records Resend shows in Cloudflare > DNS (set them to "DNS only"), or use Resend's automatic Cloudflare option. Wait for Verified.
2. Resend > API Keys > Create (sending access). Copy the key.
3. Cloudflare > Worker `nexgen` > Settings > Variables and Secrets > Add > type Secret, name `RESEND_API_KEY`, value = the key. Deploy.
4. Check Admin > Settings: it should say "Resend is connected".
5. Test: use Forgot password, then mark a test quotation as paid.
Sender is set in `wrangler.jsonc` (`MAIL_FROM`).

## 7. Updating later
Edit or upload a file in GitHub. Cloudflare redeploys within a minute or two. Products, photos, quotations and invoices live in the database, not in GitHub, so uploads never overwrite them.

## If a change does not appear on the live site
Open Cloudflare > Workers & Pages > `nexgen` > Deployments (and Builds). A failed build leaves the old version live. Check that the latest commit is listed and its build is green. The repo has a `package.json` so Cloudflare always builds with a current Wrangler. After a deploy, hard-refresh the page (Ctrl+Shift+R, or clear the site data on a phone).

## Backups
Cloudflare > Storage & Databases > D1 > your database > Export.

## Troubleshooting
- "Database is not connected": Worker > Settings > Bindings > Add > D1 database, variable name `DB`.
- Build fails on the name: the Worker must be called `nexgen`.
- No emails: key missing, domain not Verified, or a wrong sender in `MAIL_FROM`.
