/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'export',        // static site -> ./out (upload to public_html)
  trailingSlash: true,     // /about/ -> about/index.html (works on any host)
  images: { unoptimized: true },
}

module.exports = nextConfig
