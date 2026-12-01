FROM node:20-bookworm-slim
# LibreOffice Writer + fonts that are metric-compatible with Word's defaults, so line and page breaks match:
#   Calibri -> Carlito, Cambria -> Caladea, Arial -> Liberation Sans, Times New Roman -> Liberation Serif, Courier New -> Liberation Mono
RUN apt-get update && apt-get install -y --no-install-recommends libreoffice-writer fonts-crosextra-carlito fonts-crosextra-caladea \
    fonts-liberation2 fonts-dejavu-core fonts-noto-core fonts-noto-cjk fonts-noto-color-emoji fontconfig \
 && fc-cache -f && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server.mjs .
ENV PORT=8080 HOME=/tmp
EXPOSE 8080
USER node
CMD ["node", "server.mjs"]
