# CCMC website update notes

This is the updated static HTML/CSS/JavaScript website. There is no npm build step in this project; the hosting service serves the HTML files directly.

## What changed

- **Homepage hero:** replaced the old remote background with `images/hero-campus.webp` (the supplied Chittagong College photo), kept the existing navy/gold visual theme, made the hero wide/landscape on phone screens, and added slowly floating mathematical symbols. The animation respects the user's reduced-motion preference.
- **Notices admin:** the dashboard now loads the full notice history and allows staff to edit or delete notices. When editing, an existing attachment is retained unless a new file is selected.
- **Gallery admin:** publishers can create an event album with multiple photographs, edit its title/description/date, add more photographs while editing, or delete the complete album.
- **Public gallery:** photo rows are grouped into event cards by matching event title (case-insensitive) and event date. Cards display as stacked photographs and fan out on hover. On touch screens, tap once to fan out and tap again to open the album. An album opens in a popup; selecting a photograph opens the full-screen lightbox with previous/next buttons and left/right/Escape keyboard controls.

## How event albums are grouped

The existing `gallery_items` table is reused; no new gallery table or column is required. Photos are grouped when their `title` and `event_date` match. Use the same event title and date for all photographs of an event. Existing gallery rows are grouped automatically by the public and admin pages.

For older records with no event date, photographs with the same title are grouped together as an undated album. When editing an existing album, the form updates all photo rows in that album. Choosing additional files adds them to the same album.

## Supabase permission update

The project ZIP supplied for this update did not contain the original Supabase setup SQL, so this package includes a separate, additive migration:

1. Open the Supabase project used by the website.
2. Open **SQL Editor** and create a new query.
3. Copy and run `supabase/management-policies.sql` once.
4. Sign in to the website as an administrator or publisher and test editing/deleting one notice and one event album.

The migration grants the existing `admin` and `publisher` dashboard roles update/delete access to `notices` and `gallery_items`. It also allows staff to remove files only from the `notices` and `gallery` folders in the `ccmc-public` bucket. It does not change public read policies or membership file permissions. If your Supabase schema uses different table/column names or role values, adapt the SQL to that schema before running it.

## Uploading the update to GitHub

1. Download and extract `ccmc-main-updated.zip`.
2. Open the extracted `ccmc-main` folder.
3. Open your existing GitHub repository. Upload the **contents** of this folder to the same repository location where `index.html` currently lives. Keep the `images/` and `supabase/` folders and all existing site files in their corresponding paths. Do not create an extra nested `ccmc-main/ccmc-main/` folder.
4. Review the changed files and commit them with a message such as `Update CCMC hero, gallery and admin management`.
5. After GitHub Pages or your existing static host finishes deploying, open the website and test the homepage, public gallery, admin notices, and admin gallery.

If using Git locally, copy the contents of the extracted `ccmc-main` directory into your cloned repository, then run:

```bash
git add .
git commit -m "Update CCMC hero, gallery and admin management"
git push
```

Keep your existing `app-config.js` Supabase project URL and publishable key unchanged unless you intentionally want to point the site at a different Supabase project.

## How to resume this work later

Keep this ZIP as the working baseline. To continue in ChatGPT, return to this conversation and attach the latest project ZIP (especially if you have made changes on GitHub since this package was created). Say which feature you want to continue changing and mention whether the latest GitHub version should replace this package as the source of truth. That avoids overwriting newer site changes with an older copy.
