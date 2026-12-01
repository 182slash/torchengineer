# Torch payment lock (reusable kit)

A full-screen "This website is locked" page with the hanging padlock, a password box and the Torch contact details.
Use it on a client site that is still unpaid or unfinished. It runs on Vercel and needs no change to the client's own pages.

Live preview (no password check): `/lock-template/` on the Torch site. Download: Site tools > Reusable templates.

## What is in the kit
| File | What it does |
|---|---|
| `middleware.js` | Runs on Vercel before any file is served. Shows the lock page to everyone without the access cookie, and checks the password. |
| `package.json` | Only adds `@vercel/functions` (needed by the middleware). Merge it into the client's `package.json` if one already exists. |
| `__torch-lock/index.html` | The lock page itself (EN / ID, one screen, no scroll). |
| `__torch-lock/favicon.svg`, `torch-logo.png` | Its icon and logo. |

## Use it on a client project
1. Copy `middleware.js` and the `__torch-lock/` folder into the **root** of the client project (next to its `index.html`). Add `package.json`, or merge the `dependencies` line into the existing one.
2. Vercel > Project > Settings > Environment Variables: add `LOCK_PASSWORD` (the password you will give the client), for Production.
3. Deploy.
4. The client's `vercel.json` should have `"cleanUrls": true` (the middleware rewrites to the folder URL `/__torch-lock/`).

Without `LOCK_PASSWORD` nobody can get in, including you, so always set it first.

## After full payment
Delete `middleware.js`, the `__torch-lock/` folder and (if it was added only for this) `package.json`, then redeploy.

## Change the contact details or texts
Edit `__torch-lock/index.html`: the texts are in the `T` object (EN / ID) near the top of the script; the WhatsApp number, e-mail and website are in the `.contact` block.

## Keep the copies in sync
This folder is the source. The downloadable ZIP and the preview page in `public/lock-template/` are copies of it
(the preview only swaps the logo / favicon paths to the Torch site's own files). After changing this folder, rebuild them:
```bash
cd templates/torch-lock && zip -r ../../public/lock-template/torch-lock-kit.zip middleware.js package.json README.md __torch-lock
sed -e 's#/__torch-lock/torch-logo.png#/torch-logo.png#; s#/__torch-lock/favicon.svg#/favicon.svg#' __torch-lock/index.html > ../../public/lock-template/index.html
```
