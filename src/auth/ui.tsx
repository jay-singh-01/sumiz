import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import logoUrl from '@/assets/logo.svg'
import { Button } from '@/components/ui/button'
import { LeheriyaDivider } from '@/design/motifs'
import { useI18n } from '@/i18n'

export { inputClass } from '@/components/ui/field'

// Layout for the pre-login screens (sign-in, setup, PIN).

export function Screen({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  const { t, lang, setLang } = useI18n()
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col px-4 py-6">
      <header className="mb-4 flex items-center gap-3">
        <img src={logoUrl} alt="" className="size-12" />
        <span className="flex-1 font-display text-xl text-rani">{t('appName')}</span>
        <Button variant="secondary" size="md" className="border-gold" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>
          {lang === 'hi' ? 'English' : 'हिंदी'}
        </Button>
      </header>
      <LeheriyaDivider className="mb-6" />
      <h1 className="text-2xl">{title}</h1>
      {help && <p className="mt-2 text-base text-ink-muted">{help}</p>}
      <div className="mt-6 flex flex-1 flex-col gap-4">{children}</div>
    </main>
  )
}

export function BigButton({
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  return <Button variant={variant} block {...props} />
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-base font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="text-base text-ink-muted">{hint}</span>}
      {error && (
        <span role="alert" className="text-base font-semibold text-danger">
          ⚠️ {error}
        </span>
      )}
    </label>
  )
}

export function FullScreenMessage({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center text-lg text-indigo-royal">
      <img src={logoUrl} alt="" className="size-20 animate-pulse" />
      {children}
    </main>
  )
}

/**
 * "Opening…" that never spins forever: after a short wait (or at once when
 * something failed) it says what it is stuck on and offers a way out.
 */
export function LoadingScreen({ step, problem, onSignOut, onResetCopy }: { step: string; problem: string | null; onSignOut: () => void; onResetCopy?: () => void }) {
  const { t } = useI18n()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 15_000)
    return () => clearTimeout(id)
  }, [])
  const stuck = slow || !!problem
  return (
    <FullScreenMessage>
      {t('loading')}
      {stuck && (
        <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border-2 border-marigold bg-surface p-4 text-left text-base text-ink">
          <p className="font-semibold">{problem === 'no-member' ? t('stuck_noMember') : t('stuck_title')}</p>
          {problem !== 'no-member' && <p className="text-ink-muted">{t('stuck_help')}</p>}
          {problem === 'no-member' && onResetCopy && (
            <Button block onClick={onResetCopy}>
              {t('stuck_resetCopy')}
            </Button>
          )}
          <Button block variant={problem === 'no-member' ? 'secondary' : 'primary'} onClick={() => window.location.reload()}>
            {t('stuck_retry')}
          </Button>
          <Button variant="secondary" block onClick={() => void refreshApp()}>
            {t('stuck_refresh')}
          </Button>
          <Button variant="ghost" block onClick={onSignOut}>
            {t('stuck_signOut')}
          </Button>
          {/* Shown so a screenshot tells us exactly where it stopped. */}
          <p className="text-xs break-all text-ink-muted">
            {step}
            {problem ? ` · ${problem}` : ''}
          </p>
        </div>
      )}
    </FullScreenMessage>
  )
}

/**
 * Drops the cached app files (service worker + its caches) and reloads, so a
 * stale copy of the app can't keep failing. Saved shop data is in IndexedDB
 * and is not touched, so unsent work stays safe.
 */
async function refreshApp(): Promise<void> {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? []
    await Promise.all(regs.map((r) => r.unregister()))
    const keys = (await caches?.keys()) ?? []
    await Promise.all(keys.map((k) => caches.delete(k)))
  } finally {
    window.location.reload()
  }
}

/** Large on-screen keypad: easier than the phone keyboard for a 4-digit PIN. */
export function PinPad({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const { t } = useI18n()
  const press = (d: string) => {
    if (disabled || value.length >= 4) return
    navigator.vibrate?.(15)
    onChange(value + d)
  }
  const key = 'h-16 rounded-2xl bg-surface text-2xl font-semibold shadow money active:bg-marigold/30 disabled:opacity-50'
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex gap-4" aria-label={`${value.length}/4`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`size-5 rounded-full border-2 border-rani ${i < value.length ? 'bg-rani' : 'bg-transparent'}`} />
        ))}
      </div>
      <div className="grid w-full max-w-xs grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
          <button key={k} type="button" disabled={disabled} onClick={() => press(k)} className={key}>
            {k}
          </button>
        ))}
        <span />
        <button type="button" disabled={disabled} onClick={() => press('0')} className={key}>
          0
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(value.slice(0, -1))}
          className="h-16 rounded-2xl text-base font-semibold text-indigo-royal"
        >
          ⌫ {t('delete')}
        </button>
      </div>
    </div>
  )
}
