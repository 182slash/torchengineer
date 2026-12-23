'use client'

import { useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

type Kind = 'truth' | 'dare'
const CARDS: Record<Kind, [en: string, id: string][]> = {
  truth: [
    ['What is the most embarrassing thing you have done in public?', 'Apa hal paling memalukan yang pernah kamu lakukan di tempat umum?'],
    ['What is a secret talent nobody here knows about?', 'Apa bakat terpendam yang belum diketahui siapa pun di sini?'],
    ['What was your last white lie?', 'Apa bohong kecil terakhirmu?'],
    ['Who here would you call first in an emergency, and why?', 'Siapa di sini yang akan kamu telepon pertama saat darurat, dan kenapa?'],
    ['What food do you pretend to like?', 'Makanan apa yang kamu pura-pura suka?'],
    ['What was your childhood nickname?', 'Apa panggilan masa kecilmu?'],
    ['What is the strangest dream you remember?', 'Apa mimpi teraneh yang kamu ingat?'],
    ['What habit would you like to quit?', 'Kebiasaan apa yang ingin kamu hentikan?'],
    ['What is the last thing you searched on your phone?', 'Apa hal terakhir yang kamu cari di HP?'],
    ['What is something you are really proud of?', 'Apa hal yang paling kamu banggakan?'],
    ['Have you ever pretended to be busy to avoid someone?', 'Pernah pura-pura sibuk untuk menghindari seseorang?'],
    ['What song do you secretly enjoy?', 'Lagu apa yang diam-diam kamu suka?'],
  ],
  dare: [
    ['Sing the chorus of any song.', 'Nyanyikan reff lagu apa saja.'],
    ['Talk like a news anchor until your next turn.', 'Bicara seperti pembawa berita sampai giliranmu berikutnya.'],
    ['Do your best impression of someone here (kindly).', 'Tirukan salah satu orang di sini (yang sopan).'],
    ['Show the last photo of food in your gallery.', 'Tunjukkan foto makanan terakhir di galerimu.'],
    ['Make up a four-line pantun on the spot.', 'Buat pantun empat baris sekarang juga.'],
    ['Do 10 jumping jacks.', 'Lakukan 10 jumping jack.'],
    ['Say the alphabet backwards as far as you can.', 'Sebutkan alfabet terbalik sejauh yang kamu bisa.'],
    ['Give a sincere compliment to everyone.', 'Beri pujian tulus ke semua orang.'],
    ['Draw a cat with your eyes closed.', 'Gambar kucing dengan mata tertutup.'],
    ['Dance for 15 seconds with no music.', 'Joget 15 detik tanpa musik.'],
    ['Speak without using the letter "a" for one minute.', 'Bicara tanpa huruf "a" selama satu menit.'],
    ['Balance on one leg until the next card.', 'Berdiri satu kaki sampai kartu berikutnya.'],
  ],
}

export function TruthOrDare() {
  const { locale } = useLanguage()
  const L = (en: string, id: string) => (locale === 'en' ? en : id)
  const [names, setNames] = useState('')
  const [turn, setTurn] = useState(0)
  const [card, setCard] = useState<{ kind: Kind; i: number; player: string } | null>(null)
  const [used, setUsed] = useState<Record<Kind, number[]>>({ truth: [], dare: [] })
  const players = names.split(',').map(n => n.trim()).filter(Boolean)
  const current = players.length ? players[turn % players.length] : ''

  const draw = (kind: Kind) => {
    // no repeats until the whole pile has been used
    const seen = used[kind].length >= CARDS[kind].length ? [] : used[kind]
    const pool = CARDS[kind].map((_, i) => i).filter(i => !seen.includes(i) && !(card?.kind === kind && card.i === i))
    const i = pool[Math.floor(Math.random() * pool.length)]
    setUsed({ ...used, [kind]: [...seen, i] })
    setCard({ kind, i, player: current })
    setTurn(turn + 1)
  }

  return (
    <div className="mx-auto max-w-md text-center">
      <label className="t-eyebrow block" htmlFor="tod-players">{L('Players (optional, comma separated)', 'Pemain (opsional, pisahkan dengan koma)')}</label>
      <input id="tod-players" value={names} onChange={e => { setNames(e.target.value); setTurn(0) }} placeholder="Budi, Sari, Andi"
        className="mt-3 w-full rounded-full border bg-transparent px-5 py-3 text-center" style={{ borderColor: 'var(--line-strong)', fontSize: 16 }} />
      {current && <p className="mt-5">{L('Next', 'Berikutnya')}: <b>{current}</b></p>}
      <div className="mt-5 flex justify-center gap-3">
        <button type="button" className="btn" onClick={() => draw('truth')}>{L('Truth', 'Jujur')}</button>
        <button type="button" className="btn btn-solid" onClick={() => draw('dare')}>{L('Dare', 'Tantangan')}</button>
      </div>
      <div className="mt-6 flex min-h-44 flex-col items-center justify-center rounded-2xl border p-6" style={{ borderColor: 'var(--line)' }} aria-live="polite">
        {card ? (
          <>
            <p className="t-eyebrow">{card.kind === 'truth' ? L('Truth', 'Jujur') : L('Dare', 'Tantangan')}{card.player && ` · ${card.player}`}</p>
            <p className="mt-3 text-xl">{CARDS[card.kind][card.i][locale === 'en' ? 0 : 1]}</p>
          </>
        ) : <p style={{ color: 'var(--muted)' }}>{L('Pick truth or dare.', 'Pilih jujur atau tantangan.')}</p>}
      </div>
    </div>
  )
}
