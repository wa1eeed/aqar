import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useSession } from '../../app/session';

/**
 * Built settings sections (docs/07 §10), in the order of the design.
 * `feature` = an entitlement key (FEATURE_CATALOG); the tab shows only when the plan includes it.
 */
export const SETTINGS_TABS: Array<{ path: string; label: string; permission: string; feature?: string }> = [
  { path: 'branding', label: 'الهوية والعلامة', permission: 'settings.branding' },
  { path: 'licensing', label: 'الترخيص والامتثال', permission: 'settings.licensing' },
  { path: 'seo', label: 'تحسين الظهور (SEO)', permission: 'seo.manage' },
  { path: 'booking', label: 'الحجز وطرق الدفع', permission: 'settings.booking' },
  { path: 'bank-transfer', label: 'التحويل البنكي', permission: 'settings.payments', feature: 'bankTransfer.enabled' },
  { path: 'locations', label: 'المدن والأحياء', permission: 'settings.locations' },
];

/** Page frame shared by every settings section: title, actions and the section tabs. */
export function SettingsLayout({
  subtitle,
  actions,
  children,
}: {
  subtitle: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { can, hasFeature } = useSession();
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>الإعدادات</h1>
          <p>{subtitle}</p>
        </div>
        {actions ? <div className="acts">{actions}</div> : null}
      </div>
      <nav className="tabs2 panel2" aria-label="أقسام الإعدادات" style={{ marginBottom: 18 }}>
        {SETTINGS_TABS.filter((t) => can(t.permission) && (!t.feature || hasFeature(t.feature))).map((t) => (
          <NavLink key={t.path} to={`/settings/${t.path}`} className={({ isActive }) => (isActive ? 'on' : '')}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      {children}
    </>
  );
}

/** لوحة بديلة تُعرض بدل ميزة لا تشملها باقة المشترك (طبقة Entitlements) مع دعوة للترقية. */
export function UpgradeNotice({ title, note }: { title: string; note?: string }) {
  return (
    <section className="panel2">
      <div
        className="pb"
        style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}
      >
        <span
          style={{
            fontSize: '.76rem',
            fontWeight: 700,
            padding: '4px 11px',
            borderRadius: 999,
            background: 'var(--amber-50, #fef3e2)',
            color: 'var(--amber, #b45309)',
            whiteSpace: 'nowrap',
          }}
        >
          ميزة في باقة أعلى
        </span>
        <div style={{ minWidth: 220, flex: 1 }}>
          <b style={{ display: 'block' }}>{title}</b>
          <p className="muted" style={{ margin: '2px 0 0', fontSize: '.85rem' }}>
            {note ?? 'هذه الميزة غير مشمولة في باقتك الحالية. تواصل مع إدارة المنصة لترقية الاشتراك وتفعيلها.'}
          </p>
        </div>
      </div>
    </section>
  );
}

/** Accessible switch styled like the prototype (`.switch`). */
export function Switch({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={`switch${on ? ' on' : ''}`}
      onClick={() => onChange(!on)}
    />
  );
}
