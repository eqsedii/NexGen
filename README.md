# NexGen Medical Supplies Ltd website
Upload everything (the media folder too) to the root of the repo, then GitHub > Settings > Pages > Deploy from branch (main, root).
Edit products in products.js. Empty image list = "Photo coming soon" placeholder. Photos and videos live in media/.

## Look and feel (v2)
Styled after the EduTech site: Poppins, soft cards, light hero, animated loader.
- media/hero-logo.png is a transparent cut-out of the logo so the hero video shows through it.
- media/hero-poster.jpg is the still shown while the hero video loads (and on phones that block autoplay).
- Loader messages are in app.js (MSG). The first visit in a session shows the full 3 second loader, later pages show a short one.
