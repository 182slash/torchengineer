// Technology map per service: layers (frameworks, languages, platforms, software, hardware, standards, …) with the
// concrete tools we use in each. Shown on /services/<slug>/ in section 01 (components/ui/ServiceTechMap.tsx).
// Layers run top (what people touch) to bottom (what it runs on). Names are product names, so they are not translated.

export type LayerKey = 'lang' | 'fw' | 'platform' | 'software' | 'data' | 'infra' | 'hw' | 'std' | 'method' | 'ai'

export const LAYER_META: Record<LayerKey, { en: string; id: string; enRole: string; idRole: string }> = {
  lang:     { en: 'Languages',            id: 'Bahasa pemrograman',   enRole: 'The languages the work is written in: chosen for readability, hiring pool and long-term support.', idRole: 'Bahasa tempat pekerjaan ditulis: dipilih agar mudah dibaca, mudah dicari tenaganya dan didukung jangka panjang.' },
  fw:       { en: 'Frameworks',           id: 'Framework',            enRole: 'Proven foundations we build on instead of reinventing: routing, security, state, testing.', idRole: 'Fondasi yang sudah teruji sehingga kami tidak membuat ulang: routing, keamanan, state, pengujian.' },
  platform: { en: 'Platforms',            id: 'Platform',             enRole: 'Hosted platforms and services that run, sell, deliver or measure the product for you.', idRole: 'Platform dan layanan terkelola yang menjalankan, menjual, mengirim atau mengukur produk Anda.' },
  software: { en: 'Software and tools',   id: 'Software & alat',      enRole: 'The day-to-day tools used to do, check and report the work, all replaceable and none locked in.', idRole: 'Alat yang dipakai sehari-hari untuk mengerjakan, memeriksa dan melaporkan pekerjaan; semuanya bisa diganti, tanpa kunci.' },
  data:     { en: 'Data and storage',     id: 'Data & penyimpanan',   enRole: 'Where information lives, moves and is queried, with backups and access control built in.', idRole: 'Tempat informasi disimpan, mengalir dan dikueri, lengkap dengan cadangan dan kontrol akses.' },
  infra:    { en: 'Infrastructure',       id: 'Infrastruktur',        enRole: 'The servers, containers and pipelines underneath: described in code, monitored, rebuildable.', idRole: 'Server, container dan pipeline di bawahnya: ditulis sebagai kode, dipantau, dan bisa dibangun ulang.' },
  hw:       { en: 'Hardware',             id: 'Perangkat keras',      enRole: 'Physical equipment we specify, install and configure, matched to the load and the budget.', idRole: 'Perangkat fisik yang kami tentukan, pasang dan konfigurasi, sesuai beban dan anggaran.' },
  std:      { en: 'Standards and methods', id: 'Standar & metode',    enRole: 'Public standards and frameworks that make the work measurable and defensible, not just opinion.', idRole: 'Standar dan kerangka kerja publik yang membuat hasil terukur dan bisa dipertanggungjawabkan.' },
  method:   { en: 'Methods',              id: 'Metode',               enRole: 'The repeatable techniques behind the findings and recommendations, so results can be checked.', idRole: 'Teknik berulang di balik temuan dan rekomendasi, sehingga hasilnya bisa diperiksa.' },
  ai:       { en: 'AI and automation',    id: 'AI & otomasi',         enRole: 'Models, retrieval and automation glue, always with evaluation sets so quality is measured.', idRole: 'Model, retrieval dan perekat otomasi, selalu dengan set evaluasi agar kualitas terukur.' },
}

export type TechLayer = { key: LayerKey; items: string[] }

export const SERVICE_TECH: Record<string, TechLayer[]> = {
  software: [
    { key: 'lang', items: ['TypeScript', 'Python', 'Kotlin', 'Dart', 'SQL'] },
    { key: 'fw', items: ['React', 'Next.js', 'Node.js', 'NestJS', 'FastAPI', 'Laravel', 'React Native', 'Flutter'] },
    { key: 'data', items: ['PostgreSQL', 'MySQL', 'Redis', 'S3-compatible storage'] },
    { key: 'infra', items: ['Docker', 'GitHub Actions', 'Nginx', 'Linux'] },
    { key: 'std', items: ['REST', 'GraphQL', 'OpenAPI', 'OAuth 2.0'] },
  ],
  website: [
    { key: 'fw', items: ['Next.js', 'React', 'Astro', 'Tailwind CSS'] },
    { key: 'platform', items: ['WordPress', 'Headless CMS', 'Cloudflare', 'Vercel'] },
    { key: 'software', items: ['Figma', 'Lighthouse', 'Google Search Console', 'Google Analytics 4'] },
    { key: 'infra', items: ['CDN', 'Image optimisation', 'SSL / HTTP/3', 'Linux hosting'] },
    { key: 'std', items: ['WCAG 2.2', 'Core Web Vitals', 'Schema.org', 'OpenGraph'] },
  ],
  ecommerce: [
    { key: 'platform', items: ['WooCommerce', 'Shopify', 'Midtrans', 'Xendit', 'RajaOngkir', 'WhatsApp Business'] },
    { key: 'fw', items: ['Next.js', 'Laravel', 'React', 'Tailwind CSS'] },
    { key: 'data', items: ['PostgreSQL', 'MySQL', 'Redis'] },
    { key: 'software', items: ['Google Analytics 4', 'Meta Pixel', 'Looker Studio', 'Marketplace sync'] },
    { key: 'std', items: ['QRIS', 'Virtual account', 'PCI-DSS aware', 'PDP law (UU PDP)'] },
  ],
  qa: [
    { key: 'fw', items: ['Playwright', 'Cypress', 'Selenium', 'Appium', 'Jest'] },
    { key: 'software', items: ['Postman', 'k6', 'JMeter', 'Jira', 'TestRail'] },
    { key: 'platform', items: ['BrowserStack', 'GitHub Actions', 'GitLab CI'] },
    { key: 'method', items: ['Regression suites', 'Exploratory testing', 'Load and stress tests', 'Accessibility audits'] },
    { key: 'std', items: ['ISTQB practices', 'WCAG 2.2', 'OWASP Top 10'] },
  ],
  network: [
    { key: 'hw', items: ['Cisco', 'MikroTik', 'Ubiquiti', 'Fortinet', 'Aruba', 'Cat6A / fibre'] },
    { key: 'software', items: ['Zabbix', 'Grafana', 'Wireshark', 'Nmap', 'RouterOS'] },
    { key: 'platform', items: ['WireGuard', 'IPsec VPN', 'SD-WAN', 'Cloud firewall'] },
    { key: 'method', items: ['VLAN segmentation', 'QoS', 'Site survey', 'Capacity planning'] },
    { key: 'std', items: ['IEEE 802.11ax', 'BGP / OSPF', 'TIA-568 cabling', 'IPv6'] },
  ],
  cloud: [
    { key: 'platform', items: ['AWS', 'Google Cloud', 'Microsoft Azure', 'Cloudflare'] },
    { key: 'infra', items: ['Docker', 'Kubernetes', 'Terraform', 'Ansible', 'Linux'] },
    { key: 'software', items: ['GitHub Actions', 'GitLab CI', 'ArgoCD', 'Vault'] },
    { key: 'data', items: ['Prometheus', 'Grafana', 'Loki', 'Managed PostgreSQL'] },
    { key: 'method', items: ['Infrastructure as code', 'Blue / green deploys', 'FinOps reviews', 'Disaster-recovery drills'] },
  ],
  security: [
    { key: 'software', items: ['Nmap', 'OWASP ZAP', 'Burp Suite', 'OpenVAS / Nessus', 'Wireshark'] },
    { key: 'platform', items: ['Wazuh', 'Suricata', 'Microsoft Defender', 'Cloudflare WAF'] },
    { key: 'method', items: ['Penetration testing', 'Threat modelling', 'Configuration review', 'Phishing simulation'] },
    { key: 'std', items: ['OWASP Top 10', 'MITRE ATT&CK', 'CIS Benchmarks', 'ISO/IEC 27001', 'NIST CSF'] },
    { key: 'infra', items: ['Linux', 'Docker', 'Network segmentation', 'Encrypted backups'] },
  ],
  ai: [
    { key: 'lang', items: ['Python', 'TypeScript', 'SQL'] },
    { key: 'ai', items: ['LLM APIs', 'Retrieval (RAG)', 'Vector search', 'OCR', 'scikit-learn', 'Evaluation sets'] },
    { key: 'fw', items: ['FastAPI', 'LangChain', 'PyTorch', 'Hugging Face'] },
    { key: 'platform', items: ['n8n', 'REST / webhooks', 'WhatsApp / Slack bots', 'Google Cloud', 'AWS'] },
    { key: 'data', items: ['PostgreSQL', 'pgvector', 'Redis', 'S3-compatible storage'] },
  ],
  data: [
    { key: 'software', items: ['Metabase', 'Power BI', 'Looker Studio', 'Apache Superset', 'Google Sheets / Excel'] },
    { key: 'fw', items: ['dbt', 'Airflow', 'Airbyte', 'Python / pandas'] },
    { key: 'data', items: ['PostgreSQL', 'BigQuery', 'MySQL', 'ClickHouse'] },
    { key: 'platform', items: ['Google Cloud', 'AWS', 'REST APIs', 'Webhooks'] },
    { key: 'method', items: ['Data modelling', 'Data quality checks', 'KPI definitions', 'Row-level access'] },
  ],
  osint: [
    { key: 'software', items: ['Maltego', 'SpiderFoot', 'Link analysis', 'Web archives'] },
    { key: 'platform', items: ['Public company registries', 'Court and regulatory records', 'News archives', 'WHOIS / DNS records'] },
    { key: 'method', items: ['Source capture and hashing', 'Cross-verification', 'Timeline building', 'Structured reporting'] },
    { key: 'ai', items: ['Entity extraction', 'Graph views', 'Translation assist'] },
    { key: 'std', items: ['Open sources only', 'Chain of custody notes', 'PDP law (UU PDP)'] },
  ],
  seo: [
    { key: 'platform', items: ['Google Search Console', 'Google Analytics 4', 'Google Business Profile', 'Bing Webmaster'] },
    { key: 'software', items: ['Screaming Frog', 'Ahrefs / Semrush', 'Lighthouse', 'Looker Studio'] },
    { key: 'std', items: ['Core Web Vitals', 'Schema.org markup', 'XML sitemaps', 'hreflang'] },
    { key: 'method', items: ['Keyword research', 'Content briefs', 'Redirect mapping', 'Internal linking'] },
    { key: 'fw', items: ['Next.js', 'WordPress', 'Headless CMS'] },
  ],
  consulting: [
    { key: 'method', items: ['Technology audit', 'Roadmapping', 'Impact / effort matrix', 'Total cost of ownership', 'Process mapping'] },
    { key: 'software', items: ['Vendor scorecards', 'Risk register', 'Notion / Confluence', 'Miro'] },
    { key: 'std', items: ['ISO/IEC 27001', 'NIST CSF', 'COBIT', 'ITIL'] },
    { key: 'platform', items: ['Cloud readiness', 'Architecture review', 'Security baseline', 'Build vs buy'] },
  ],
}
