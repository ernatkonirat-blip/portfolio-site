# Portfolio site — interactive 3-language resume

My personal portfolio at **[portfolio.mindrelay.tech](https://portfolio.mindrelay.tech)**: a resume that works as a website, a page for every project and award, and an admin panel where I edit everything myself.

![Resume](docs/resume.jpg)

## Features

- **Interactive resume** in Kazakh, Russian and English, switched on the fly
- **One-click PDF**: a clean two-page A4 resume is generated in the browser and downloaded
- **Project pages** (`/p/<id>`): problem, solution, timeline, result, gallery, video, architecture diagrams
- **Award pages** (`/a/<id>`): certificates, ceremony photos and video, Instagram posts
- **Admin panel** with login + password + a one-time code sent to Telegram / WhatsApp
  - edit every text in three languages, reorder projects, upload photos
  - import a ready project package (`.zip` with `manifest.json`)
  - version history with one-click restore
- **Visitors without sign-up**: a personal link or QR code for each employer (`/?r=company`), so I can see who opened the resume, what they looked at and whether they downloaded the PDF; my own visits and bots are not counted, IP addresses are not stored

| Project page | Award page | Visitors |
|---|---|---|
| ![](docs/project.jpg) | ![](docs/award.jpg) | ![](docs/admin-visitors.jpg) |

## Tech

Python · Flask · Waitress · SQLite · vanilla JavaScript · CSS · html2canvas + jsPDF · nginx · systemd · Linux VPS

## Run locally

```bash
python -m venv venv
source venv/bin/activate            # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp config.example.json config.json  # then set secret_key and admin_user
python tools/make_hash.py           # paste the result into admin_hash
cp data/resume.example.json data/resume.json

python app.py                       # http://127.0.0.1:8096  ·  admin: /admin
```

`config.json`, the live `data/` folder and the visitors database are listed in `.gitignore` and never go to GitHub.

## Structure

```
app.py            Flask server: public pages, API, admin API, visitors
static/           resume, project and award pages (HTML, CSS, JS)
admin/            admin panel
tools/            helper scripts
data/             resume.json and uploaded media (not in git)
```

## Author

**Yernat Maratuly** — robotics student at Almaty Technological University, Almaty, Kazakhstan.  
Portfolio: [portfolio.mindrelay.tech](https://portfolio.mindrelay.tech)

Licensed under the MIT License.
