# Put the site + admin online with Render (free)

1. Create a free account at https://github.com and make a new repository (e.g. kk-global-trade).
   Upload ALL the files from this folder (not the zip itself) with "Add file > Upload files".
   Do not upload node_modules or data.
2. Create a free account at https://render.com (sign in with GitHub).
3. New + > Web Service > pick your repository.
   - Runtime: Node
   - Build command: npm install
   - Start command: npm start
   - Instance type: Free
4. Under Environment add:  ADMIN_PASSWORD = (a strong password you choose)
   (optional) ADMIN_EMAIL = the email you will log in with (default kkglobaltrade1@gmail.com)
5. Click Deploy. In a few minutes you get a link like https://kkglobaltrade.onrender.com
   - Website: that link
   - Admin:   that link + /admin/   (login page; after signing in you land on the dashboard)

Notes
- Free Render sleeps after ~15 min without visitors (first visit takes ~30 s) and erases saved data on restart.
  Fix: add a Render Disk (paid, ~$1/month, mount path /var/data) and add the environment variable DATA_DIR=/var/data.
  Until then, download a backup from Admin > Settings after every change session and restore it if data disappears.
- Your own domain: Render > Settings > Custom Domains.
