# Kethmi Warnasooriya — Portfolio

*Code with curiosity. Build with purpose.*

React + TypeScript + Vite, served by a Cloudflare Worker.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build into dist/
npm run preview   # preview the production build
```

## Update your content

All text lives in `src/content/`, so you never need to edit the components. Empty fields appear on the site as yellow dashed placeholders until you fill them in.

| What | File |
|---|---|
| Intro, About text, education | `src/content/profile.ts` |
| Projects (screenshots → `public/images/projects/`, videos → `public/videos/`) | `src/content/projects.ts` |
| Skills per category | `src/content/skills.ts` |
| Certifications (images → `public/images/certificates/`, PDFs → `public/certificates/`) | `src/content/certifications.ts` |
| Email, phone, LinkedIn, GitHub, CV file, experience | `src/content/contact.ts` |
| CV PDF | `public/resume.pdf` |

## Contact form

The form posts to `/api/contact`, handled by the Cloudflare Worker in `worker/contact.js`, which emails the message through [Resend](https://resend.com). Set its two secrets once:

```bash
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put CONTACT_TO_EMAIL
```

For local testing, copy `.dev.vars.example` to `.dev.vars` (git-ignored), then run `npm run build` and `npx wrangler dev`.

## Deploy

```bash
npm run deploy    # builds and deploys to Cloudflare Workers
```
