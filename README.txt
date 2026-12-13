SECRET SANTA 2026 — 14 participants

Included participants:
Ajith
At Mohan
Jaya
Sheeba
Praveen
Hari
Harini
Jaichu
Raj maaa
Pattu
Yuvanesh
Yuva
Karthi
Sai

WHAT THIS APP DOES
- Creates a random assignment with no self-assignment.
- Generates one private reveal URL per participant.
- The organizer page returns names + links only; it does not show the matches.
- Each reveal URL shows only that participant's assigned person.
- Uses Node.js built-in modules; no npm packages required.

IMPORTANT PRIVACY NOTES
- This is a small self-hosted app, not a third-party audited service.
- The server stores the assignments in data.json. The organizer interface does not expose the mapping, but whoever has server/file access could inspect it.
- Use HTTPS hosting. Do not share the organizer password.
- Anyone who receives a participant's private URL can view that participant's assignment.
- Create the draw once. Creating it again replaces the previous draw and invalidates all previous links.
- Back up data.json securely if your host does not persist files.
- If the app restarts on a host with ephemeral storage, data.json may be lost.

RUN LOCALLY
1. Install Node.js 18 or newer.
2. Open a terminal in this folder.
3. Set an organizer password:
   macOS/Linux: ADMIN_PASSWORD='choose-a-long-secret-password' node server.js
   Windows PowerShell: $env:ADMIN_PASSWORD='choose-a-long-secret-password'; node server.js
4. Open http://localhost:3000

TO SHARE LINKS WITH EVERYONE
Deploy this folder to a Node.js host that supports persistent disk/storage and HTTPS.
Set the environment variable ADMIN_PASSWORD on the host.
After deployment, open the app URL, enter the password, and click Create private draw.
Copy each participant's link and send it privately (WhatsApp is fine).

The app cannot be publicly accessible until it is deployed to a hosting provider.