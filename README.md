# Chittagong College Math Club (CCMC) Website

This project extends the supplied static CCMC website with a managed team directory, role-based dashboard, live notices and gallery, and an online membership application that generates a two-page PDF.

## Features included

- **Team directory:** Advisors, executive committee members, general members and former members are separated into tabs. Each profile opens a detailed view with photo, role, session, biography, education, personal/professional details, club viewpoint, email and WhatsApp link (only where supplied).
- **Admin role:** Create, edit, publish/unpublish and delete team profiles; upload profile pictures; review membership applications and open their privately stored PDFs/photos; publish notices and gallery posts.
- **Publisher role:** A separate login that can publish notices and gallery posts only. It cannot edit team profiles or access membership applications.
- **Public notices and gallery:** Data is loaded from Supabase and shared across all visitors, rather than stored in one visitor's browser.
- **Membership application:** Fields follow the supplied `Math_Club_Membership_Form V3.pdf`, including personal and academic details, skills, motivation, declaration, applicant signature and a 45 × 55 mm passport photo. A two-page PDF is generated for preview/download after submission.
- **Private applications:** Applicant rows, uploaded photographs and generated PDFs are private to admin users. They are not shown on public pages.

## Important: one-time backend setup is required

The supplied project did not include a database, authentication provider or storage service. The frontend is ready to connect to Supabase, but **it is not possible to activate real logins, shared uploads or persistent membership submissions until you create a Supabase project and add its public connection values**. No demo password is built into the site.

### 1. Create a Supabase project

1. Create a project at [Supabase](https://supabase.com/).
2. Open **Project Settings → API** (or the API keys area in the dashboard).
3. Copy the **Project URL** and the **anon/public key** (sometimes labelled publishable key).
4. Open `app-config.js` and replace the two placeholders:

```js
window.CCMC_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT-REF.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY"
};
```

Only the anon/public key belongs in browser code. **Never paste a `service_role` or secret key into `app-config.js`, HTML, GitHub, or any public repository.** The database policies in the SQL file enforce permissions.

### 2. Create database tables and storage policies

1. In Supabase, open **SQL Editor → New query**.
2. Copy the complete contents of `supabase/setup.sql` into the editor.
3. Run the script. It creates the tables, access policies, three storage buckets and seeds the existing advisor/executive names and portraits from the website.
4. The seed does not invent personal biographies, education, WhatsApp numbers or club quotations. Those can be added later from the dashboard when verified and approved for publication.

### 3. Create the two login accounts

Public account registration should remain disabled.

1. Open **Authentication → Users** in Supabase.
2. Use **Add user** to create an administrator account and a publisher account with email/password credentials.
3. Copy the UUID of each newly created user.
4. In **SQL Editor**, run the following after replacing the example UUIDs:

```sql
insert into public.profiles (id, role)
values
  ('ADMIN-USER-UUID-HERE', 'admin'),
  ('PUBLISHER-USER-UUID-HERE', 'publisher')
on conflict (id) do update set role = excluded.role;
```

The `admin` role gets all dashboard tools. The `publisher` role gets only the Notices and Gallery tabs. You can create additional users in Authentication and assign one of these roles by inserting their UUID in `public.profiles`.

### 4. Configure Supabase Auth URLs

In **Authentication → URL Configuration**, set the Site URL to your deployed website address. For a GitHub Pages project site it normally resembles:

`https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/`

Add the same address to the allowed redirect URLs if prompted. Serve the website over HTTPS.

### 5. Upload the project to GitHub

1. Extract the project ZIP. The ZIP already contains the website files at its top level.
2. Commit all extracted files and folders directly to the root of your GitHub repository (so `index.html` is at the repository root).
3. In GitHub, open **Settings → Pages**, choose the branch and `/ (root)` folder, and save.
4. Open the published website and test the team page, dashboard login, gallery, and membership form.

The site is plain HTML/CSS/JavaScript; it does not require a Node build step. The Supabase and jsPDF libraries are loaded from their public CDNs.

## How to use the dashboard

Visit `admin.html` on the deployed website.

### Administrator

- **Team profiles:** choose Advisors, Executive Committee, Members or Former Members; edit names and designations; upload a portrait; add a short bio; add education entries (one per line); add personal/professional facts in `Label: value` format (one per line); add a member's own view about CCMC; and optionally add email/WhatsApp.
- **Notices:** enter a title, description and optional PDF/image attachment.
- **Gallery:** upload a JPG/PNG/WebP photo with its title, story/caption and optional event date.
- **Applications:** expand each applicant record to review details and access the uploaded passport photograph and generated PDF. The signed links shown in the dashboard expire after one hour; reopen the record to generate new links.

### Publisher

The publisher account sees only **Notices** and **Gallery**. It can add new posts but cannot edit/delete existing records, manage profiles, or view membership applications.

## Membership application details

The form follows the supplied two-page application:

1. Personal information: form number/date (generated automatically), full name, parents' names, date of birth, gender, religion, blood group, email, WhatsApp number and passport photo.
2. Academic information: Chittagong College, department, academic session, class, class roll and optional registration number.
3. Skills.
4. Why the applicant wants to join CCMC.
5. The declaration from the supplied PDF, typed applicant signature and date.

Photo upload accepts JPG, PNG or WebP up to 2 MB. The PDF places the photo in a 45 × 55 mm frame. The generated document is shown in an in-page preview and can be downloaded. Bengali headings from the supplied design are not embedded in the generated PDF because a Bengali-capable font file was not supplied; the form's English field labels, section structure and declaration are retained.

If Supabase is not configured, the form can still generate a **local preview PDF**, but the page explicitly warns that the application has **not** been sent or saved. Real submission is enabled only after backend setup.

## Privacy and deployment notes

- A member's WhatsApp number and email become visible on the public team page when entered. Add them only with that person's permission. The biography, education and viewpoint fields are also public profile content.
- Membership application information (including date of birth, parents' names, religion, student identifiers, photo and PDF) is stored in private tables/buckets and is readable only by the admin role. Do not make the application buckets public.
- Notices and gallery images/attachments are public website content.
- The public membership form currently uses Supabase's anonymous insert/storage policies plus client-side validation. Before promoting it widely, add CAPTCHA and server-side rate limiting (for example, a Supabase Edge Function with Turnstile verification) to reduce spam and automated submissions. Also decide how long the club should retain unsuccessful or old applications.
- Use strong unique passwords for both accounts and enable multi-factor authentication for admin users where available.
- No credentials, service-role secret, real personal details, or user accounts are included in this ZIP.

## Project map

- `index.html`, `about.html`, `team.html`, `gallery.html`, `events.html`, `contact.html`, `join.html` — public pages
- `admin.html` — role-based management dashboard
- `app-config.js` — your Supabase URL/public key placeholders
- `app-core.js` — shared client and helper methods
- `team.js`, `home-team.js`, `public-notices.js`, `gallery.js`, `admin.js`, `join.js` — feature logic
- `ccmc-features.css` — additional responsive layouts
- `members-seed.json` — local fallback list used before connecting the backend
- `supabase/setup.sql` — database, RLS, storage and existing-team seed setup
- `images/` — original CCMC logo and portraits

## Troubleshooting

- **Dashboard says setup required:** confirm `app-config.js` contains the project URL and anon/public key, then rerun `supabase/setup.sql`.
- **Login says no CCMC dashboard role:** confirm the Auth user's UUID has a row in `public.profiles` with `admin` or `publisher` as its role.
- **Images fail after publishing to GitHub Pages:** ensure the entire `images/` directory was committed and the repository root contains `index.html`.
- **The team page still shows seeded data:** check the browser console and Supabase `members` table. The seeded list is used when Supabase is not configured or the team query fails. If Supabase returns an empty result successfully, the site respects that result and shows no published profiles.
- **Membership PDF preview is blank:** check that the jsPDF CDN can load and that the browser is not blocking third-party scripts.
