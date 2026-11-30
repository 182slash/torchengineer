import { ink, tx, type SceneProps } from '../mechanism/shared'

/*
 * E-commerce — sketch the order flow, build a storefront, drop items in a cart, check out with local
 * payment + courier options, then follow the order down the rail while stock syncs across channels.
 * Stage 0 plan · 1 build · 2 cart · 3 checkout · 4 fulfil.
 */
const CX = [42, 112, 182]
const CY = [66, 130]
const RAIL_X = [60, 124, 188, 252, 316]
const RAIL_Y = 290
const LIT = [0, 0, 1, 2, 5]          // rail nodes lit at each stage
const PROGRESS = [1, 1, 1, 0.75, 0]  // dashoffset of the solid rail
const FLY = 'M72 90 C120 40 200 34 232 46'

export function EcommerceArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const built = stage >= 1
  const checkout = stage === 3
  const fulfil = stage === 4

  const rail = [L('ORDER', 'PESANAN'), L('PAID', 'LUNAS'), L('PACKED', 'DIKEMAS'), L('SHIPPED', 'DIKIRIM'), L('DONE', 'SELESAI')]
  const pay = ['QRIS', 'E-WALLET', 'VA', L('TRANSFER', 'TRANSFER')]
  const ship = [L('REGULAR', 'REGULER'), L('EXPRESS', 'EKSPRES'), L('SAME-DAY', 'HARI INI')]
  const captions = [
    L('PLAN: PRODUCTS · CHANNELS · ORDER FLOW', 'RENCANA: PRODUK · KANAL · ALUR PESANAN'),
    L('MOBILE-FIRST PAGES, FAST IMAGES', 'HALAMAN MOBILE-FIRST, GAMBAR CEPAT'),
    L('STOCK CHECKED AT EVERY ADD', 'STOK DICEK SAAT DITAMBAHKAN'),
    L('PAYMENT CONFIRMS AUTOMATICALLY', 'PEMBAYARAN TERKONFIRMASI OTOMATIS'),
    '',
  ]
  const channels = [[L('STORE', 'TOKO'), 70], [L('MARKETPLACE A', 'MARKETPLACE A'), 70], [L('MARKETPLACE B', 'MARKETPLACE B'), 70]] as [string, number][]

  const panels = [
    [L('PLAN', 'RENCANA'), L('▸ Products + variants listed', '▸ Produk + varian didata'), L('▸ Customers + devices studied', '▸ Pelanggan + perangkat dipelajari'), L('▸ Marketplaces + stock mapped', '▸ Marketplace + stok dipetakan'), L('▸ Order flow drawn end to end', '▸ Alur pesanan digambar lengkap')],
    [L('BUILD THE STORE', 'BANGUN TOKO'), L('▸ Mobile-first pages', '▸ Halaman mobile-first'), L('▸ Search, filters, categories', '▸ Pencarian, filter, kategori'), L('▸ Fast-loading images', '▸ Gambar dimuat cepat'), L('▸ Easy admin for your team', '▸ Admin mudah untuk tim Anda')],
    [L('ADD TO CART', 'MASUK KERANJANG'), L('▸ Variants and options', '▸ Varian dan opsi'), L('▸ Live stock check', '▸ Cek stok langsung'), L('▸ Promo + voucher rules', '▸ Aturan promo + voucher'), L('▸ Same on every device', '▸ Sama di setiap perangkat')],
    [L('CHECKOUT', 'CHECKOUT'), L('▸ QRIS, e-wallet, VA, transfer', '▸ QRIS, e-wallet, VA, transfer'), L('▸ Courier rates at checkout', '▸ Ongkir kurir saat checkout'), L('▸ Payment confirms itself', '▸ Bayar terkonfirmasi otomatis'), L('▸ Card data stays at gateway', '▸ Data kartu tetap di gateway')],
    [L('FULFIL', 'PENUHI PESANAN'), L('▸ Order sent to the warehouse', '▸ Pesanan dikirim ke gudang'), L('▸ Tracking shared with buyer', '▸ Pelacakan dibagikan ke pembeli'), L('▸ Stock synced across channels', '▸ Stok sinkron di semua kanal'), L('▸ Daily sales report ready', '▸ Laporan penjualan harian siap')],
  ]
  const trace = [L('PLAN', 'RENCANA'), L('BUILD THE STORE', 'BANGUN TOKO'), L('ADD TO CART', 'KERANJANG'), L('CHECKOUT', 'CHECKOUT'), L('FULFIL', 'PENUHI')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* browser frame */}
      <rect x="32" y="36" width="220" height="176" rx="8" className="mx-fill" style={{ fill: ink(0.03), stroke: built ? 'var(--fg)' : ink(0.45) }} strokeWidth="1" strokeDasharray={built ? undefined : '4 4'} />
      <path d="M32 56H252" style={{ stroke: ink(0.3) }} strokeWidth="1" />
      {[42, 50, 58].map(x => <circle key={x} cx={x} cy="46" r="2" style={{ fill: ink(0.5) }} />)}
      <rect x="72" y="41" width="110" height="10" rx="5" fill="none" style={{ stroke: ink(0.35) }} strokeWidth="1" />
      {/* cart icon + badge */}
      <g className="mx-fade" style={{ opacity: stage >= 2 ? 1 : 0.35 }}>
        <path d="M222 42H227L230 51H242L244 45H228" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="231" cy="54" r="1.4" style={{ fill: 'var(--fg)' }} /><circle cx="240" cy="54" r="1.4" style={{ fill: 'var(--fg)' }} />
      </g>
      {stage >= 2 && (
        <g>
          <circle cx="246" cy="43" r="5" style={{ fill: 'var(--fg)' }} />
          {[1, 2, 3].map((n, i) => (
            <text key={n} x="246" y="45.5" className="mid sm inv b" style={{ fontSize: 6.5 }} opacity={reduce ? (n === 3 ? 1 : 0) : 0}>
              {n}
              {!reduce && <animate attributeName="opacity" values={['1;0;0;0', '0;1;0;0', '0;0;1;1'][i]} keyTimes="0;.33;.66;1" calcMode="discrete" dur="4.5s" repeatCount="indefinite" />}
            </text>
          ))}
        </g>
      )}

      {/* product grid */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 0.12 : 1 }}>
        {CY.flatMap((y, r) => CX.map((x, c) => {
          const i = r * 3 + c
          const hot = stage === 2 && i === 0
          return (
            <g key={i}>
              <rect x={x} y={y} width="62" height="56" rx="4" className="mx-fill" style={{ fill: ink(built ? 0.04 : 0), stroke: hot ? 'var(--fg)' : built ? ink(0.45) : ink(0.3) }} strokeWidth={hot ? 1.6 : 1} strokeDasharray={built ? undefined : '3 3'} />
              {built && (
                <g className="mx-pop" style={{ animationDelay: `${i * 0.12}s` }}>
                  <rect x={x + 5} y={y + 5} width="52" height="26" rx="2" style={{ fill: ink(0.1) }} />
                  <rect x={x + 5} y={y + 37} width={30 + (i % 3) * 8} height="3" rx="1.5" style={{ fill: ink(0.5) }} />
                  <rect x={x + 5} y={y + 44} width="22" height="4" rx="2" style={{ fill: 'var(--fg)', opacity: 0.8 }} />
                </g>
              )}
            </g>
          )
        }))}
        <text x="73" y="109" className="mid sm mx-fade" style={{ opacity: stage === 2 ? 1 : 0 }}>{L('IN STOCK', 'TERSEDIA')}</text>
      </g>
      {/* browsing pointer */}
      {stage === 1 && !reduce && (
        <circle r="5" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2">
          <animateMotion dur="6s" repeatCount="indefinite" path="M60 96 L130 96 L200 96 L200 160 L130 160 L60 160 Z" />
        </circle>
      )}
      {/* item flying into the cart */}
      {stage === 2 && !reduce && [0, 1.5, 3].map(b => (
        <circle key={b} r="3.2" style={{ fill: 'var(--fg)' }}>
          <animateMotion dur="1.5s" begin={`${b}s`} repeatCount="indefinite" path={FLY} />
        </circle>
      ))}
      {stage === 2 && reduce && <path d={FLY} fill="none" style={{ stroke: ink(0.5) }} strokeWidth="1" strokeDasharray="3 3" />}

      {/* checkout summary */}
      <g className="mx-fade" style={{ opacity: checkout ? 1 : 0 }}>
        <text x="44" y="76" className="b">{L('CART · 3 ITEMS', 'KERANJANG · 3 ITEM')}</text>
        {[0, 1, 2].map(i => (
          <g key={i}>
            <rect x="44" y={86 + i * 18} width="18" height="12" rx="2" style={{ fill: ink(0.12) }} />
            <rect x="70" y={89 + i * 18} width={96 - i * 14} height="3" rx="1.5" style={{ fill: ink(0.5) }} />
            <rect x="206" y={89 + i * 18} width="34" height="3" rx="1.5" style={{ fill: ink(0.5) }} />
          </g>
        ))}
        <line x1="44" y1="144" x2="240" y2="144" style={{ stroke: ink(0.3) }} strokeWidth="1" />
        <text x="44" y="160">{L('TOTAL + SHIPPING', 'TOTAL + ONGKIR')}</text>
        <rect x="150" y="172" width="90" height="24" rx="12" style={{ fill: 'var(--fg)' }} />
        <text x="195" y="187" className="mid sm inv b">{L('PAY NOW', 'BAYAR SEKARANG')}</text>
      </g>
      {/* order card (fulfil) */}
      <g className="mx-fade" style={{ opacity: fulfil ? 1 : 0 }}>
        <rect x="44" y="70" width="196" height="128" rx="6" style={{ fill: ink(0.06), stroke: 'var(--fg)' }} strokeWidth="1" />
        <text x="56" y="90" className="b">{L('ORDER #1024', 'PESANAN #1024')}</text>
        <text x="56" y="112">{L('▸ 3 items · paid', '▸ 3 item · lunas')}</text>
        <text x="56" y="132">{L('▸ Courier: express', '▸ Kurir: ekspres')}</text>
        <text x="56" y="152">{L('▸ Tracking sent to buyer', '▸ Resi dikirim ke pembeli')}</text>
        <rect x="56" y="168" width="172" height="6" rx="3" fill="none" style={{ stroke: ink(0.5) }} strokeWidth="1" />
        <rect x="56" y="168" width={fulfil ? 112 : 0} height="6" rx="3" style={{ fill: 'var(--fg)', transition: 'width 1.2s cubic-bezier(.2,.7,.2,1) .3s' }} />
      </g>

      {/* right column: phone (build/cart) → payment + courier (checkout/fulfil) */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 0 : 1 }}>
        <rect x="282" y="48" width="64" height="130" rx="10" className="mx-fill" style={{ fill: ink(built ? 0.04 : 0), stroke: built ? 'var(--fg)' : ink(0.45) }} strokeWidth="1" strokeDasharray={built ? undefined : '4 4'} />
        <line x1="304" y1="56" x2="324" y2="56" style={{ stroke: ink(0.5) }} strokeWidth="1.5" strokeLinecap="round" />
        {built && [0, 1].map(i => (
          <g key={i} className="mx-pop" style={{ animationDelay: `${0.3 + i * 0.2}s` }}>
            <rect x="290" y={68 + i * 54} width="48" height="46" rx="3" fill="none" style={{ stroke: ink(0.45) }} strokeWidth="1" />
            <rect x="295" y={73 + i * 54} width="38" height="20" rx="2" style={{ fill: ink(0.1) }} />
            <rect x="295" y={99 + i * 54} width="22" height="4" rx="2" style={{ fill: 'var(--fg)', opacity: 0.8 }} />
          </g>
        ))}
        <text x="314" y="196" className="mid sm">{L('MOBILE', 'PONSEL')}</text>
      </g>
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }}>
        <text x="264" y="52" className="sm">{L('PAYMENT', 'PEMBAYARAN')}</text>
        {pay.map((p, i) => (
          <g key={p}>
            <rect x="264" y={58 + i * 22} width="100" height="17" rx="8.5" className="mx-fill" style={{ fill: checkout && i === 0 ? 'var(--fg)' : ink(0.04), stroke: 'var(--fg)' }} strokeWidth="1">
              {checkout && !reduce && <animate attributeName="fill-opacity" values={i === 0 ? '1;.2;1' : '1'} dur="2.4s" repeatCount="indefinite" />}
            </rect>
            <text x="314" y={70 + i * 22} className={`mid sm ${checkout && i === 0 ? 'inv b' : ''}`}>{p}</text>
          </g>
        ))}
        <text x="264" y="162" className="sm">{L('COURIER', 'KURIR')}</text>
        {ship.map((p, i) => (
          <g key={p}>
            <rect x="264" y={168 + i * 22} width="100" height="17" rx="8.5" fill="none" style={{ stroke: ink(i === 1 ? 1 : 0.45) }} strokeWidth="1" strokeDasharray={i === 1 ? undefined : '3 3'} />
            <text x="314" y={180 + i * 22} className="mid sm">{p}</text>
          </g>
        ))}
      </g>
      {/* checkout data flow: pay button → gateway chip → PAID node */}
      <g className="ivss-wire" style={{ opacity: checkout ? 1 : 0 }}>
        <path d="M240 184 C252 184 252 66 264 66" className="flow" />
        <path d="M195 196 V226 H124 V283" className={checkout ? 'flow' : ''} />
      </g>
      {checkout && !reduce && (
        <>
          <circle r="3" style={{ fill: 'var(--fg)' }}><animateMotion dur="1.6s" repeatCount="indefinite" path="M240 184 C252 184 252 66 264 66" /></circle>
          <circle r="3" style={{ fill: 'var(--fg)' }}><animateMotion dur="2s" begin="1.2s" repeatCount="indefinite" path="M195 196 V226 H124 V283" /></circle>
        </>
      )}

      {/* caption / stock sync strip */}
      {captions.map((c, i) => (
        <text key={i} x="198" y="244" className="mid sm mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>{c}</text>
      ))}
      <g className="mx-fade" style={{ opacity: fulfil ? 1 : 0 }}>
        {channels.map(([n, w], i) => (
          <g key={i}>
            <text x={42 + i * 108} y="232" className="sm">{n}</text>
            <rect x={42 + i * 108} y="238" width="92" height="6" rx="3" fill="none" style={{ stroke: ink(0.4) }} strokeWidth="1" />
            <rect x={42 + i * 108} y="238" width={fulfil ? (w * 92) / 100 : 0} height="6" rx="3" style={{ fill: 'var(--fg)', transition: 'width 1s cubic-bezier(.2,.7,.2,1) .4s' }} />
          </g>
        ))}
        <g className="ivss-wire"><path d="M134 241 H150 M242 241 H258" className="flow" /></g>
      </g>

      {/* order rail */}
      <path d={`M${RAIL_X[0]} ${RAIL_Y} H${RAIL_X[4]}`} fill="none" style={{ stroke: ink(0.4) }} strokeWidth="1" strokeDasharray="3 4" className={stage === 0 ? 'mx-drawin' : undefined} pathLength={1} />
      <path d={`M${RAIL_X[0]} ${RAIL_Y} H${RAIL_X[4]}`} pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: PROGRESS[stage], opacity: stage >= 3 ? 1 : 0 }} strokeWidth="1.4" />
      {RAIL_X.map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={RAIL_Y} r="7" className="mx-fill" style={{ fill: i < LIT[stage] ? 'var(--fg)' : ink(0.06), stroke: 'var(--fg)', transitionDelay: `${i * 90}ms` }} strokeWidth="1" />
          {i < LIT[stage] && <text x={x} y={RAIL_Y + 3} className="mid sm inv b">✓</text>}
          <text x={x} y={RAIL_Y + 24} className={`mid sm ${i < LIT[stage] ? 'b' : ''}`}>{rail[i]}</text>
        </g>
      ))}
      {fulfil && !reduce && (
        <rect x="-5" y="-4" width="10" height="8" rx="1.5" style={{ fill: 'var(--fg)', stroke: 'var(--bg)' }} strokeWidth="1.5">
          <animateMotion dur="4s" repeatCount="indefinite" path={`M${RAIL_X[2]} ${RAIL_Y - 14} H${RAIL_X[4]}`} />
        </rect>
      )}

      {/* right: stage detail */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      {panels.map((rows, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>
          <text x="404" y="36" className="b">{rows[0]}</text>
          {rows.slice(1).map((r, j) => <text key={j} x="404" y={68 + j * 26}>{r}</text>)}
        </g>
      ))}
      <line x1="404" y1="46" x2="612" y2="46" style={{ stroke: ink(0.22) }} strokeWidth="1" />

      {/* right: trace */}
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{L('PROJECT TRACE', 'JEJAK PROYEK')}</text>
      {trace.map((row, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}
