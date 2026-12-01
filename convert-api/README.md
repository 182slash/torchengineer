# convert-api: exact DOCX → PDF

Small Node service that runs LibreOffice headless. The page `/tools/docx-to-pdf/` sends the .docx here when
`NEXT_PUBLIC_CONVERT_URL` is set, and falls back to the in-browser converter when it is empty or the service is down.
The file is converted in a temporary folder and deleted right after; nothing is stored or logged.

## Run
```bash
docker build -t torch-convert convert-api && docker run -p 8080:8080 -e ALLOW_ORIGIN=https://www.torchengineer.com,https://torchengineer.com torch-convert
```
Any container host works (Fly.io, Render, Railway, a VPS). Give it ~1 GB RAM. Then set in the website's environment
`NEXT_PUBLIC_CONVERT_URL=https://convert.yourdomain.com` and rebuild. Test: `curl --data-binary @file.docx https://convert.yourdomain.com/convert -o out.pdf`.

Env: `ALLOW_ORIGIN` (comma list, default `*`), `MAX_MB` (25), `CONCURRENCY` (2), `TIMEOUT_MS` (90000).
Fonts: Word's default fonts are mapped to metric-compatible ones (Carlito, Caladea, Liberation). A document using another
font (e.g. a paid brand font) is only identical if that font is installed in the image: add the .ttf files and `fc-cache -f` in the Dockerfile.
