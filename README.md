# KK Global Trade: website + admin

Run locally:  npm install && npm start   (site: http://localhost:3000, admin: http://localhost:3000/admin/)

Admin login: email (ADMIN_EMAIL, default kkglobaltrade1@gmail.com) + password. The password is the ADMIN_PASSWORD setting. If you do not set one, it is ChangeMe123: change it in Admin > Settings straight away.

Data is stored in data/db.json (set DATA_DIR to move it, e.g. to a Render disk at /var/data).
Free hosting wipes files on restart/redeploy: use Admin > Settings > Download backup regularly.

Deploy on Render: see DEPLOY.md
