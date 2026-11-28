import { motion } from 'motion/react'
import { BarChart3, BellRing, Package, ShieldCheck, CalendarCheck, Clock, IndianRupee, Plus, Users, Wallet } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useSession } from '@/auth/AuthGate'
import { ArchCard } from '@/components/ui/card'
import { Elephant, Paisley, PeacockFeather } from '@/design/motifs'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'
import { formatINR } from '@/lib/format'
import { haptic } from '@/lib/haptics'
import { backupDue } from '@/data/backupActions'
import { useFeatures } from '@/app/features'
import { isLow, type Material } from '@/features/extras/schemas'
import { useCollection } from '@/data/hooks'
import type { Stored } from '@/data/types'
import { itemsSummary, StatusChip } from '@/features/orders/components'
import { byUrgency, isDueToday, isOverdue } from '@/features/orders/logic'
import type { Order } from '@/features/orders/schema'
import { useLedger } from '@/features/bills/useLedger'
import { allOldestDueDates, daysBetween } from '@/features/bills/ledger'
import { toISODate } from '@/lib/dates'

function BigTile({ to, label, icon, className, delay, tour }: { to: string; label: string; icon: ReactNode; className: string; delay: number; tour?: string }) {
  return (
    <motion.div data-tour={tour} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 26, delay }}>
      <Link
        to={to}
        onClick={() => haptic('tap')}
        className={cn(
          'relative flex min-h-28 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[var(--radius-card)] p-3 text-center shadow-lg transition active:scale-[0.97] [&_svg]:size-9',
          className,
        )}
      >
        <span className="pointer-events-none absolute -right-6 -bottom-6 size-24 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -top-4 -left-4 size-16 rounded-full bg-white/10" />
        {icon}
        <span className="text-lg font-bold leading-tight">{label}</span>
      </Link>
    </motion.div>
  )
}

function Empty({ art, text }: { art: ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-4 py-2 text-base text-ink-muted">
      <span className="shrink-0">{art}</span>
      {text}
    </div>
  )
}

/** Up to 5 orders as tappable rows, then "+N more" to the orders list. */
function OrderMiniList({ orders }: { orders: Stored<Order>[] }) {
  const { t } = useI18n()
  return (
    <ul className="flex flex-col gap-2">
      {orders.slice(0, 5).map((o) => (
        <li key={o.id}>
          <Link to={`/orders/${o.id}`} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 active:bg-line">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-semibold">
                {o.urgent && '🔥 '}
                {o.customerName}
              </span>
              <span className="block truncate text-ink-muted">{itemsSummary(o, 2)}</span>
            </span>
            <StatusChip status={o.status} />
          </Link>
        </li>
      ))}
      {orders.length > 5 && (
        <Link to="/orders" className="min-h-11 px-1 font-semibold text-indigo-royal underline">
          {t('ord_more', { n: orders.length - 5 })}
        </Link>
      )}
    </ul>
  )
}

export function HomePage() {
  const { t, lang } = useI18n()
  const { member, shopId } = useSession()
  const [now] = useState(() => new Date())
  const [showBackupBanner] = useState(() => backupDue(now.getTime()))
  const today = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  const orders = useCollection<Order>(shopId, 'orders')
  const todayIso = toISODate(now)
  const { dues, debtors, bills, payments, balances } = useLedger()
  const on = useFeatures()
  const materials = useCollection<Material>(shopId, 'materials')
  const lowStock = on('materials') ? (materials ?? []).filter(isLow).length : 0
  // People worth reminding today: dues older than 15 days, or clothes ready for pickup.
  const toRemind = useMemo(() => {
    const ids = new Set<string>()
    const oldest = allOldestDueDates(bills ?? [], payments ?? [])
    for (const [id, bal] of balances) {
      if (bal <= 0) continue
      const since = oldest.get(id)
      if (since && daysBetween(since, todayIso) >= 15) ids.add(id)
    }
    for (const o of orders ?? []) if (o.status === 'ready') ids.add(o.customerId)
    return ids.size
  }, [balances, bills, payments, orders, todayIso])
  const dueToday = useMemo(() => (orders ?? []).filter((o) => isDueToday(o, todayIso)).sort(byUrgency), [orders, todayIso])
  const overdue = useMemo(() => (orders ?? []).filter((o) => isOverdue(o, todayIso)).sort(byUrgency), [orders, todayIso])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl">{t('welcome', { name: member.name })} 🙏</h1>
        <p className="text-base text-ink-muted">{today}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <BigTile tour="tile-order" to="/orders/new" label={t('home_newOrder')} icon={<Plus strokeWidth={2.5} />} className="bg-rani text-on-rani" delay={0} />
        <BigTile tour="tile-customers" to="/customers" label={t('home_customers')} icon={<Users />} className="bg-indigo-royal text-on-indigo" delay={0.05} />
        <BigTile tour="tile-payment" to="/payments/new" label={t('home_payment')} icon={<Wallet />} className="bg-emerald-deep text-on-emerald" delay={0.1} />
        <BigTile tour="tile-summary" to="/summary" label={t('home_summary')} icon={<BarChart3 />} className="bg-marigold text-on-marigold" delay={0.15} />
      </div>

      {showBackupBanner && (
        <Link
          to="/backup"
          className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-marigold bg-marigold/15 px-4 py-3 text-base font-semibold text-ink"
        >
          <ShieldCheck className="size-5 shrink-0 text-gold-deep" /> <span className="flex-1">{t('bk_banner')}</span>
          <span className="rounded-xl bg-marigold px-3 py-1 text-on-marigold">{t('bk_bannerBtn')}</span>
        </Link>
      )}

      {toRemind > 0 && (
        <Link
          to="/reminders"
          className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-emerald-deep bg-emerald-deep/10 px-4 py-3 text-base font-semibold text-emerald-deep"
        >
          <BellRing className="size-5" /> {t('rem_homeCard', { n: toRemind })} →
        </Link>
      )}

      {lowStock > 0 && (
        <Link to="/materials" className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-danger bg-danger/10 px-4 py-3 text-base font-semibold text-danger">
          <Package className="size-5 shrink-0" /> {t('mat_low', { n: lowStock })} →
        </Link>
      )}

      <div className="grid gap-4 md:grid-cols-3" data-tour="home-deliveries">
        <ArchCard title={`${t('home_todayDeliveries')}${dueToday.length ? ` (${dueToday.length})` : ''}`} icon={<CalendarCheck />}>
          {dueToday.length === 0 ? (
            <Empty art={<Elephant className="h-14 w-20 text-indigo-royal/80" />} text={t('empty_deliveries')} />
          ) : (
            <OrderMiniList orders={dueToday} />
          )}
        </ArchCard>
        <ArchCard
          title={`${t('home_overdue')}${overdue.length ? ` (${overdue.length})` : ''}`}
          icon={<Clock />}
          className={overdue.length ? 'border-2 border-danger/60' : ''}
        >
          {overdue.length === 0 ? (
            <Empty art={<Paisley className="h-14 w-11 text-gold" />} text={t('empty_overdue')} />
          ) : (
            <OrderMiniList orders={overdue} />
          )}
        </ArchCard>
        <ArchCard title={t('home_dues')} icon={<IndianRupee />}>
          <div className="flex items-center gap-4">
            <PeacockFeather className="h-16 w-8 shrink-0" />
            <div>
              <div className={`money text-2xl font-bold ${dues > 0 ? 'text-rani' : 'text-emerald-deep'}`}>{formatINR(dues)}</div>
              <div className="text-ink-muted">{dues > 0 ? t('dues_customers', { n: debtors }) : t('empty_dues')}</div>
            </div>
          </div>
        </ArchCard>
      </div>
    </div>
  )
}
