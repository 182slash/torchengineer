// All text of the About page (/about/), EN + ID. Everything here is either copy about how Torch works or taken from the site's
// own content (services, project archive). No invented statistics, clients or testimonials: add real ones here when available.
// Project / service names and counts are read from src/content at build time (app/about/page.tsx), not typed here.

export type Loc = 'en' | 'id'

/** Which of the site's service pages sit under each expertise area (slugs from src/content/services). */
export const EXPERTISE_MAP: { key: string; services: string[] }[] = [
  { key: 'network', services: ['network'] },
  { key: 'security', services: ['security', 'cloud', 'osint'] },
  { key: 'software', services: ['software', 'qa'] },
  { key: 'web', services: ['website', 'ecommerce', 'seo'] },
  { key: 'integration', services: ['data', 'ai'] },
  { key: 'consulting', services: ['consulting'] },
]

/** Technologies the site's own service and project pages already name, grouped. */
export const STACK: { key: string; items: string[] }[] = [
  { key: 'languages', items: ['TypeScript', 'Python', 'Node.js', 'React', 'Next.js', 'FastAPI'] },
  { key: 'data', items: ['PostgreSQL', 'Time-series data', 'REST APIs', 'Webhooks', 'Grafana'] },
  { key: 'cloud', items: ['Linux', 'Docker', 'Kubernetes', 'Terraform', 'AWS', 'Azure', 'Google Cloud', 'GitHub Actions', 'Prometheus'] },
  { key: 'network', items: ['Cisco', 'MikroTik', 'Ubiquiti', 'Fortinet', 'WireGuard', 'Zabbix'] },
  { key: 'security', items: ['OWASP', 'Nmap', 'Burp Suite'] },
  { key: 'testing', items: ['Playwright', 'Cypress', 'Selenium'] },
  { key: 'ai', items: ['LLM agents', 'Computer vision', 'Deep learning', 'Retrieval'] },
]

export const ABOUT: Record<Loc, {
  eyebrow: string; title1: string; title2: string
  intro: string; stands: string
  ctaPrimary: string; ctaSecondary: string
  nav: Record<'who' | 'mission' | 'expertise' | 'philosophy' | 'record' | 'stack', string>
  who: { heading: string; paras: string[]; facts: { k: string; v: string }[]; founder: string; founderRole: string }
  layers: { caption: string; items: string[] }
  mission: { missionLabel: string; mission: string; visionLabel: string; vision: string }
  expertise: { heading: string; lead: string; areas: Record<string, { name: string; text: string }>; more: string }
  philosophy: { heading: string; lead: string; items: { name: string; text: string }[] }
  record: { heading: string; lead: string; projectsLabel: string; countLine: (n: number) => string; open: string; allProjects: string; note: string }
  stack: { heading: string; lead: string; groups: Record<string, string> }
  closing: { cta: string; email: string; whatsapp: string }
}> = {
  en: {
    eyebrow: 'About',
    title1: 'Engineering Solutions',
    title2: 'Empowering Business',
    intro: 'We engineer digital infrastructure, intelligent software and technology solutions that help businesses move forward.',
    stands: 'Torch stands for engineering done properly: understood before it is built, secured while it is built, and still running long after it is delivered.',
    ctaPrimary: 'Start a project',
    ctaSecondary: 'See our work',
    nav: { who: 'Who we are', mission: 'Mission & vision', expertise: 'Expertise', philosophy: 'Philosophy', record: 'Track record', stack: 'Technology' },
    who: {
      heading: 'Engineering built around your business.',
      paras: [
        'Torch began as a shared idea between engineers who are closer to family than colleagues. We are based in Jakarta, and we build and look after the technology businesses depend on: networks and infrastructure, security, software and web platforms, data, automation and AI.',
        'That range is deliberate. Real projects span many disciplines, so one team designs your network, secures it, builds the platform on top, connects your data, tests it, ships it and keeps it running. Everything stays joined up, from the first sketch to daily operation.',
        'We start from how your business actually operates, then design the system around it, and we are always straightforward about what will work and what it will take.',
      ],
      facts: [
        { k: 'Based in', v: 'Jakarta, Indonesia' },
        { k: 'Disciplines', v: 'Network to AI, one team' },
        { k: 'Approach', v: 'Design first, then build' },
      ],
      founder: 'Julio Silalahi',
      founderRole: 'Founder',
    },
    layers: {
      caption: 'One team across every layer of the stack',
      items: ['Network & infrastructure', 'Security', 'Cloud & platform', 'Software & data', 'Automation & AI'],
    },
    mission: {
      missionLabel: 'Mission',
      mission: 'To make a real difference for the businesses we serve, with technology that is well designed, secure and dependable, built by a team that genuinely cares about the people who use it.',
      visionLabel: 'Vision',
      vision: 'A future where businesses in Indonesia and beyond run on technology they can trust, and where good engineering is the normal standard rather than the exception.',
    },
    expertise: {
      heading: 'What we do',
      lead: 'Six areas of engineering capability. Each one links to the services behind it.',
      areas: {
        network: { name: 'Network Engineering', text: 'Wired and wireless infrastructure designed around how your people work, documented and monitored.' },
        security: { name: 'Cybersecurity & IT Infrastructure', text: 'Finding weak points before others do, and running the cloud and servers that carry your systems.' },
        software: { name: 'Software Engineering', text: 'Custom applications from mobile apps to enterprise systems, tested before they reach your users.' },
        web: { name: 'Web Development', text: 'Fast, responsive websites and online stores that look like your business and can be found.' },
        integration: { name: 'System Integration', text: 'Connecting your systems and data into one reliable source, with automation and AI where it earns its place.' },
        consulting: { name: 'Technology Consulting', text: 'A practical roadmap and a partner for each step of it.' },
      },
      more: 'View all services',
    },
    philosophy: {
      heading: 'How we work',
      lead: 'Five principles we hold ourselves to on every project.',
      items: [
        { name: 'Engineering before implementation', text: 'We understand the problem and design the system before anything is built. Speed comes from clarity, not from skipping steps.' },
        { name: 'Security by design', text: 'Security is part of the architecture from the first day, not a patch added at the end.' },
        { name: 'Built for long-term reliability', text: 'We build systems that are documented, monitored and easy to run, so they keep working after hand-over.' },
        { name: 'Practical innovation', text: 'New technology, including AI, is used when it solves a real problem for your business, not because it is fashionable.' },
        { name: 'Continuous improvement', text: 'We keep measuring, learning and refining, on our own work and on the systems we look after.' },
      ],
    },
    record: {
      heading: 'Track record',
      lead: 'We would rather show real work than quote impressive numbers. Every project in our archive is documented with its architecture and approach.',
      projectsLabel: 'Documented projects',
      countLine: n => `${n} projects documented across video analytics, logistics, energy, healthcare, legal, recruitment, public-sector IT and more.`,
      open: 'Read case',
      allProjects: 'Open the full archive',
      note: 'Client testimonials will be added here as clients agree to be named.',
    },
    stack: {
      heading: 'Technology we work with',
      lead: 'The languages, platforms and tools that appear in our services and projects.',
      groups: {
        languages: 'Languages & frameworks', data: 'Data & integration', cloud: 'Cloud & DevOps', network: 'Networking',
        security: 'Security testing', testing: 'Quality assurance', ai: 'AI & automation',
      },
    },
    closing: {
      cta: 'Book a consultation',
      email: 'Email us',
      whatsapp: 'WhatsApp',
    },
  },
  id: {
    eyebrow: 'Tentang',
    title1: 'Solusi Rekayasa',
    title2: 'Memberdayakan Bisnis',
    intro: 'Kami merekayasa infrastruktur digital, perangkat lunak cerdas, dan solusi teknologi yang membantu bisnis bergerak maju.',
    stands: 'Torch berdiri untuk rekayasa yang dikerjakan dengan benar: dipahami sebelum dibangun, diamankan selama dibangun, dan tetap berjalan lama setelah diserahkan.',
    ctaPrimary: 'Mulai proyek',
    ctaSecondary: 'Lihat karya kami',
    nav: { who: 'Siapa kami', mission: 'Misi & visi', expertise: 'Keahlian', philosophy: 'Filosofi', record: 'Rekam jejak', stack: 'Teknologi' },
    who: {
      heading: 'Rekayasa yang dibangun di sekeliling bisnis Anda.',
      paras: [
        'Torch berawal dari gagasan bersama sekelompok insinyur yang lebih dekat seperti keluarga daripada rekan kerja. Kami berbasis di Jakarta, dan kami membangun serta merawat teknologi yang menjadi sandaran bisnis: jaringan dan infrastruktur, keamanan, perangkat lunak dan platform web, data, otomasi, serta AI.',
        'Cakupan seluas ini disengaja. Proyek nyata melibatkan banyak disiplin, sehingga satu tim merancang jaringan Anda, mengamankannya, membangun platform di atasnya, menghubungkan data, mengujinya, meluncurkannya, dan menjaganya tetap berjalan. Semuanya tetap terpadu, dari sketsa pertama hingga operasional harian.',
        'Kami mulai dari cara bisnis Anda benar-benar beroperasi, lalu merancang sistem di sekelilingnya, dan selalu terus terang tentang apa yang akan berhasil serta apa yang dibutuhkan.',
      ],
      facts: [
        { k: 'Berbasis di', v: 'Jakarta, Indonesia' },
        { k: 'Disiplin', v: 'Dari jaringan hingga AI, satu tim' },
        { k: 'Pendekatan', v: 'Rancang dulu, baru bangun' },
      ],
      founder: 'Julio Silalahi',
      founderRole: 'Pendiri',
    },
    layers: {
      caption: 'Satu tim di setiap lapisan teknologi',
      items: ['Jaringan & infrastruktur', 'Keamanan', 'Cloud & platform', 'Perangkat lunak & data', 'Otomasi & AI'],
    },
    mission: {
      missionLabel: 'Misi',
      mission: 'Memberi dampak nyata bagi bisnis yang kami layani, dengan teknologi yang dirancang dengan baik, aman, dan dapat diandalkan, dibangun oleh tim yang sungguh peduli pada orang-orang yang menggunakannya.',
      visionLabel: 'Visi',
      vision: 'Masa depan di mana bisnis di Indonesia dan sekitarnya berjalan di atas teknologi yang bisa mereka percaya, dan rekayasa yang baik menjadi standar, bukan pengecualian.',
    },
    expertise: {
      heading: 'Apa yang kami kerjakan',
      lead: 'Enam bidang kemampuan rekayasa. Masing-masing terhubung ke layanan di baliknya.',
      areas: {
        network: { name: 'Rekayasa Jaringan', text: 'Infrastruktur kabel dan nirkabel yang dirancang sesuai cara tim Anda bekerja, terdokumentasi dan terpantau.' },
        security: { name: 'Keamanan Siber & Infrastruktur IT', text: 'Menemukan titik lemah sebelum orang lain, dan mengelola cloud serta server yang menopang sistem Anda.' },
        software: { name: 'Rekayasa Perangkat Lunak', text: 'Aplikasi khusus dari aplikasi seluler hingga sistem enterprise, diuji sebelum sampai ke pengguna Anda.' },
        web: { name: 'Pengembangan Web', text: 'Situs web dan toko online yang cepat, responsif, mencerminkan bisnis Anda, dan mudah ditemukan.' },
        integration: { name: 'Integrasi Sistem', text: 'Menghubungkan sistem dan data Anda menjadi satu sumber yang andal, dengan otomasi dan AI di tempat yang memang berguna.' },
        consulting: { name: 'Konsultasi Teknologi', text: 'Peta jalan yang praktis dan mitra untuk setiap langkahnya.' },
      },
      more: 'Lihat semua layanan',
    },
    philosophy: {
      heading: 'Cara kami bekerja',
      lead: 'Lima prinsip yang kami pegang di setiap proyek.',
      items: [
        { name: 'Rekayasa sebelum implementasi', text: 'Kami memahami masalahnya dan merancang sistemnya sebelum apa pun dibangun. Kecepatan datang dari kejelasan, bukan dari melewati langkah.' },
        { name: 'Keamanan sejak rancangan', text: 'Keamanan adalah bagian dari arsitektur sejak hari pertama, bukan tambalan di akhir.' },
        { name: 'Dibangun untuk keandalan jangka panjang', text: 'Kami membangun sistem yang terdokumentasi, terpantau, dan mudah dijalankan, agar tetap bekerja setelah serah terima.' },
        { name: 'Inovasi yang praktis', text: 'Teknologi baru, termasuk AI, dipakai ketika memecahkan masalah nyata bisnis Anda, bukan karena sedang tren.' },
        { name: 'Perbaikan berkelanjutan', text: 'Kami terus mengukur, belajar, dan menyempurnakan, baik pekerjaan kami sendiri maupun sistem yang kami rawat.' },
      ],
    },
    record: {
      heading: 'Rekam jejak',
      lead: 'Kami lebih suka menunjukkan pekerjaan nyata daripada menyebut angka yang mengesankan. Setiap proyek di arsip kami didokumentasikan lengkap dengan arsitektur dan pendekatannya.',
      projectsLabel: 'Proyek terdokumentasi',
      countLine: n => `${n} proyek terdokumentasi di bidang analitik video, logistik, energi, kesehatan, hukum, rekrutmen, TI sektor publik, dan lainnya.`,
      open: 'Baca studi kasus',
      allProjects: 'Buka seluruh arsip',
      note: 'Testimoni klien akan ditambahkan di sini setelah klien bersedia disebutkan namanya.',
    },
    stack: {
      heading: 'Teknologi yang kami gunakan',
      lead: 'Bahasa, platform, dan alat yang muncul di layanan dan proyek kami.',
      groups: {
        languages: 'Bahasa & framework', data: 'Data & integrasi', cloud: 'Cloud & DevOps', network: 'Jaringan',
        security: 'Pengujian keamanan', testing: 'Penjaminan kualitas', ai: 'AI & otomasi',
      },
    },
    closing: {
      cta: 'Jadwalkan konsultasi',
      email: 'Kirim email',
      whatsapp: 'WhatsApp',
    },
  },
}

/** Rotating closing statements (same in both languages). Shown one at a time with a text-scramble transition. */
export const QUOTES = [
  'Magic Is Merely Mastery in Motion.',
  'Ideas Are Nothing Until They Become Something.',
  'Making Is the Art of Possibility.',
  'We Turn the Impossible Into Implementation.',
  'What Is Made Outlives What Is Imagined.',
  'The World Is Shaped by Those Who Do.',
  'Ideas May Inspire. Creation Defines.',
  'We Give Form to the Unimagined.',
]

/** Home page rotation: the About quotes plus the Torch tagline. */
export const HOME_QUOTES = [...QUOTES, 'Where Technology Meets Fire.']
