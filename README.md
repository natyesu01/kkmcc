# Kebena Kidane Meheret parish website with admin panel

## What is in this folder
- public/       The website (index.html, style.css, app.js, translations.js, config.js, review.js). Same design as before.
- admin/        The staff admin panel (index.html, admin.css, admin.js), opens at /admin
- server.js      Small Node.js server: login, saving content, image uploads, review comments
- scripts/create-admin.js   Creates staff accounts
- slots.json     List of places where photos can be placed (used by the admin Images tab)
- data/          Created automatically. Holds content.json, uploads/, users.json, comments.json, audit.log. BACK THIS UP.

## Staff roles (edit the ROLES table at the top of server.js to change them)
| Role | Can change | Also |
|---|---|---|
| admin | everything | creates and manages staff accounts, sees the activity log |
| priest | all content | reads review comments |
| editor | news, events, videos, photos, page text | |
| secretary | Mass times, news, events | |
| media | videos and photos | |
| reviewer | nothing | reads review comments |
Permissions are checked on the server on every save, so hiding a tab is not the only protection. A role change applies immediately.

## Database (recommended, makes edits and photos permanent)
Set DATABASE_URL to a PostgreSQL connection string and all content, staff accounts, comments, the activity log and uploaded photos are stored there instead of local files.
1. Create a free PostgreSQL database at neon.tech (or supabase.com). Copy the connection string (it ends with ?sslmode=require).
2. In Render, Environment, add DATABASE_URL with that value, then redeploy.
3. Tables are created automatically on first start. Sample content loads only when the database is empty.
Without DATABASE_URL the site uses files in data/ (fine on your own computer, lost on free Render).

## Videos
In /admin, Videos tab: paste a YouTube or Vimeo link, a title and a category. Visitors see a Videos page with category filters; the first three also appear on Home. Nothing loads from YouTube until a visitor clicks play. Videos are links, not uploaded files, so they do not use your database or hosting space.

## What staff can do at /admin
- Videos: add YouTube or Vimeo links
- Staff accounts (admin only): create people, change roles, reset passwords, delete
- Mass times: edit rows, order, and which show on the Home page
- News and Events: add, edit, reorder, remove
- Images: upload JPG/PNG/WebP (max 5 MB) into banners and picture boxes
- Page text: replace any sentence or heading, with optional Amharic
- Review comments: read comments left by reviewers

If the server is not running, the website still shows its built-in content.

## Run on your computer (needs Node.js 18 or newer from nodejs.org)
1. Open a terminal in this folder.
2. npm install
3. npm run create-admin -- yourname      (you will be asked for a password of 12+ characters)
4. npm start
5. Open http://localhost:3000 and http://localhost:3000/admin

## Hosts without a shell (Render free): create the admin with environment variables
Set ADMIN_USERNAME and ADMIN_PASSWORD (12+ characters) in the host's Environment settings. The server creates the account every time it starts.
The first start also loads sample content from seed/content.json (Mass times, news, events). Edit that file to change the starting data.
Photos committed to public/photos/ can be used with the admin by keys; photos uploaded in /admin are stored in data/uploads.

## Temporary review site for the authorities (Render.com, free)
1. Put this folder in a new private GitHub repository (node_modules and data are ignored).
2. On render.com choose New, Web Service, connect the repository.
3. Build command: npm install     Start command: npm start
4. Under Environment add:
   NODE_ENV = production
   SESSION_SECRET = (a long random text, 40+ characters)
   REVIEW_MODE = 1                 (shows the "Leave a comment" button)
   REVIEW_PASSWORD = (a password you share with the reviewers; they get a browser password prompt)
5. Also add ADMIN_USERNAME and ADMIN_PASSWORD (no Shell needed on the free plan).
6. Share the https://your-site.onrender.com address and the review password.
7. Read their comments in /admin under Review comments.
Note: the free plan sleeps after inactivity (first load is slow) and its files reset on every redeploy, so uploaded photos and edits can be lost. This is fine for review. For the final live site use a host with a persistent disk (Render paid disk mounted at /var/data with DATA_DIR=/var/data, or any VPS).
Quick alternative from your own computer: run npm start, then use a tunnel such as "npx localtunnel --port 3000" to get a temporary public address. Set REVIEW_PASSWORD first.

## Going live later
Use a Node host with a persistent disk, set NODE_ENV=production, SESSION_SECRET, DATA_DIR, point your domain to it (HTTPS is required for secure login cookies). Remove REVIEW_PASSWORD and REVIEW_MODE.
Contact form email: put a form service address (for example Formspree) in public/config.js.

## Security built in
Passwords stored as bcrypt hashes; login limited to 8 tries per 15 minutes; sessions in HttpOnly SameSite cookies; CSRF token on every change; uploads checked by file signature, random file names, SVG refused; all admin text is escaped before display; strict Content-Security-Policy; every login and change is logged in data/audit.log.
Staff should use strong unique passwords. Sessions are kept in memory, so staff must log in again after a server restart.

## Not included yet
Image resizing, uploaded (non-YouTube/Vimeo) video files, password reset by email (use create-admin to set a new password), and a visual drag-and-drop page editor. ny
