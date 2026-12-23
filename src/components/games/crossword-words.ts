// Word bank for the crossword: ANSWER|clue, grouped by category. Add lines to get more variety.
// Answers are A-Z only (no spaces), 3 to 12 letters. English and Indonesian are separate puzzles.
export type Word = { answer: string; clue: string; category: string }

const bank = (groups: Record<string, string>): Word[] =>
  Object.entries(groups).flatMap(([category, lines]) =>
    lines.trim().split('\n').map(l => { const [answer, clue] = l.trim().split('|'); return { answer, clue, category } }))

export const WORDS: Record<'en' | 'id', Word[]> = {
  en: bank({
    Geography: `
TOKYO|Capital of Japan
PARIS|City of the Eiffel Tower
CAIRO|Capital of Egypt
CANBERRA|Capital of Australia
OTTAWA|Capital of Canada
NILE|River that flows through Egypt
AMAZON|Great river of South America
EVEREST|Highest mountain above sea level
SAHARA|Large hot desert in northern Africa
PACIFIC|Largest ocean
ASIA|Largest continent
BALI|Indonesian island known as the Island of the Gods
ICELAND|North Atlantic island nation famous for geysers
BRAZIL|Largest country in South America
ANDES|Long mountain range of South America
VENICE|Italian city of canals`,
    Science: `
OXYGEN|Gas we need to breathe
HYDROGEN|Lightest chemical element
GOLD|Metal with the symbol Au
IRON|Metal with the symbol Fe
CARBON|Element that diamonds are made of
ATOM|Smallest unit of a chemical element
GRAVITY|Force that pulls objects toward Earth
MERCURY|Planet closest to the Sun
JUPITER|Largest planet in our solar system
MARS|The Red Planet
SATURN|Planet famous for its rings
NEURON|Nerve cell
HEART|Organ that pumps blood
LIVER|Largest internal organ
CELL|Basic unit of life
COMET|Icy body that grows a tail near the Sun`,
    Technology: `
ROUTER|Device that forwards packets between networks
SERVER|Computer that provides services to clients
FIREWALL|It filters network traffic
BROWSER|Program used to view websites
PIXEL|Smallest dot of a digital image
PYTHON|Programming language named after a comedy group
LINUX|Kernel created by Linus Torvalds
BINARY|Number system of zeros and ones
KEYBOARD|You type on it
ROBOT|Machine that carries out tasks automatically
CLOUD|Where online storage is said to live`,
    History: `
ROME|Ancient city ruled by Julius Caesar
PYRAMID|Ancient royal tomb of Egypt
EINSTEIN|Physicist behind the theory of relativity
NEWTON|Scientist who described the laws of motion
EDISON|Inventor linked with the practical light bulb
GANDHI|Leader of nonviolent resistance in India
VIKING|Norse seafarer
SAMURAI|Warrior of feudal Japan`,
    Nature: `
ELEPHANT|Largest living land animal
GIRAFFE|Tallest living animal
CHEETAH|Fastest land animal
WHALE|The blue one is the largest animal
PENGUIN|Flightless bird that swims in cold seas
KOMODO|Giant lizard of eastern Indonesia
BAMBOO|Fast-growing grass eaten by pandas
RAINBOW|Arc of colours after rain
VOLCANO|Mountain that erupts
HONEY|Sweet food made by bees`,
    Culture: `
PIANO|Instrument with black and white keys
VIOLIN|Small bowed string instrument
BATIK|Wax-resist dyed cloth from Indonesia
ORIGAMI|Japanese art of folding paper
CHESS|Board game with kings and queens
TENNIS|Sport played at Wimbledon
SUSHI|Japanese dish of vinegared rice
HAIKU|Short Japanese poem form
OPERA|Sung drama
MUSEUM|Place where historic objects are displayed`,
  }),
  id: bank({
    Geografi: `
JAKARTA|Kota tempat Monumen Nasional berdiri
TOKYO|Ibu kota Jepang
CANBERRA|Ibu kota Australia
KAIRO|Ibu kota Mesir
TOBA|Danau vulkanik besar di Sumatra Utara
KAPUAS|Sungai terpanjang di Indonesia
BROMO|Gunung wisata dengan lautan pasir di Jawa Timur
RINJANI|Gunung berapi tinggi di Lombok
PASIFIK|Samudra terluas
ASIA|Benua terbesar
BALI|Pulau Dewata
KALIMANTAN|Pulau yang dibagi tiga negara
SAHARA|Gurun panas luas di Afrika Utara
PADANG|Ibu kota Sumatra Barat
AMBON|Ibu kota Provinsi Maluku
MEDAN|Kota terbesar di Sumatra`,
    Sains: `
OKSIGEN|Gas yang kita hirup untuk bernapas
HIDROGEN|Unsur paling ringan
EMAS|Logam dengan lambang Au
BESI|Logam dengan lambang Fe
KARBON|Unsur penyusun intan
ATOM|Satuan terkecil suatu unsur
GRAVITASI|Gaya yang menarik benda ke bumi
MERKURIUS|Planet terdekat dengan Matahari
YUPITER|Planet terbesar di tata surya
MARS|Planet Merah
SATURNUS|Planet yang terkenal dengan cincinnya
JANTUNG|Organ pemompa darah
PARU|Organ pernapasan di dalam dada
SEL|Unit dasar kehidupan`,
    Teknologi: `
ROUTER|Perangkat penghubung antar jaringan
SERVER|Komputer penyedia layanan
FIREWALL|Penyaring lalu lintas jaringan
PERAMBAN|Program untuk membuka situs web
PIKSEL|Titik terkecil gambar digital
BINER|Sistem bilangan nol dan satu
ROBOT|Mesin yang bekerja otomatis
SATELIT|Benda yang mengorbit planet
SANDI|Kata rahasia untuk masuk akun`,
    Sejarah: `
SOEKARNO|Presiden pertama Indonesia
HATTA|Wakil presiden pertama Indonesia
KARTINI|Pelopor emansipasi perempuan Indonesia
DIPONEGORO|Pangeran pemimpin Perang Jawa
MAJAPAHIT|Kerajaan tempat Gajah Mada mengabdi
SRIWIJAYA|Kerajaan maritim besar di Sumatra
BOROBUDUR|Candi Buddha besar di Magelang
PRAMBANAN|Kompleks candi Hindu dekat Yogyakarta
PROKLAMASI|Pernyataan kemerdekaan 17 Agustus 1945`,
    Alam: `
GAJAH|Hewan darat terbesar
JERAPAH|Hewan tertinggi
KOMODO|Kadal raksasa dari Nusa Tenggara Timur
PAUS|Jenis birunya adalah hewan terbesar
BAMBU|Makanan utama panda
PELANGI|Lengkung warna setelah hujan
MADU|Cairan manis buatan lebah
CENDERAWASIH|Burung surga dari Papua
RAFFLESIA|Bunga raksasa dari Sumatra`,
    Budaya: `
BATIK|Kain bermotif yang dibuat dengan malam
ANGKLUNG|Alat musik bambu yang digoyangkan
GAMELAN|Ansambel musik tradisional Jawa dan Bali
WAYANG|Seni pertunjukan boneka kulit
KERIS|Senjata tradisional berlekuk
SAMAN|Tari dari Aceh dengan tepukan serempak
KECAK|Tari Bali dengan seruan cak
CATUR|Permainan dengan raja dan ratu`,
    Makanan: `
RENDANG|Daging berbumbu khas Minang yang dimasak lama
PEMPEK|Makanan khas Palembang berkuah cuko
PAPEDA|Bubur sagu khas Papua
DODOL|Panganan manis kenyal dari Garut
GUDEG|Masakan nangka muda khas Yogyakarta
SERABI|Kue bersantan khas Notosuman, Solo
TEMPE|Olahan kedelai yang difermentasi
KERUPUK|Camilan renyah teman makan`,
  }),
}
