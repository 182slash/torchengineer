'use client'

import { useEffect, useState } from 'react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { Crossword } from '@/components/games/Crossword'
import { TicTacToe } from '@/components/games/TicTacToe'
import { ConnectFour } from '@/components/games/ConnectFour'
import { TruthOrDare } from '@/components/games/TruthOrDare'

// add a game: one line here
const GAMES = [
  { id: 'crossword', en: 'Crossword', idn: 'Teka Teki Silang', Game: Crossword },
  { id: 'tic-tac-toe', en: 'Tic Tac Toe', idn: 'Tic Tac Toe', Game: TicTacToe },
  { id: 'connect-four', en: 'Block & Connect 4', idn: 'Blokir & Connect 4', Game: ConnectFour },
  { id: 'truth-or-dare', en: 'Truth or Dare', idn: 'Jujur atau Tantangan', Game: TruthOrDare },
]

export function GamesView() {
  const { locale, t } = useLanguage()
  const [open, setOpen] = useState(GAMES[0].id)

  // /games/#connect-four opens that game directly
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); if (GAMES.some(g => g.id === h)) setOpen(h) }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  return (
    <PageShell donate eyebrow={t.nav.games} title={locale === 'en' ? 'Mini games' : 'Mini game'} compact>
      <div className="mb-8 flex flex-wrap gap-3">
        {GAMES.map(g => (
          <button key={g.id} type="button" className={`btn ${open === g.id ? 'btn-solid' : ''}`} aria-pressed={open === g.id}
            onClick={() => { setOpen(g.id); history.replaceState(null, '', `#${g.id}`) }}>
            {locale === 'en' ? g.en : g.idn}
          </button>
        ))}
      </div>
      {/* hidden, not unmounted, so switching tabs keeps each game's progress */}
      {GAMES.map(({ id, Game }) => <div key={id} hidden={open !== id}><Game /></div>)}
    </PageShell>
  )
}
