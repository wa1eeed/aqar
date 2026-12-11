import { useEffect, useState } from 'react';
import { useToast } from '../../components/Toast';
import { api, ApiError } from '../../lib/api';
import { FormError } from '../LoginPage';
import { SettingsLayout, Switch } from './SettingsLayout';

interface Licensing {
  regaFalLicense: string;
  regaFalExpiry: string | null;
  regaVerifyUrl: string;
  ejarMembership: string;
  crNumber: string;
  vatNumber: string;
  nationalAddress: string;
  showRegaInFooter: boolean;
  showEjarInFooter: boolean;
  showOnPropertyPage: boolean;
  showEjarOnRentOnly: boolean;
}

const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 };
const col2: React.CSSProperties = { gridColumn: '1 / -1' };
const toggleRow: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 };

/** settings.licensing — بيانات ترخيص المكتب (فال، إيجار، السجل التجاري) وأماكن عرض الشارات (docs/08 §12). */
export function LicensingSettingsPage() {
  const show = useToast();
  const [s, setS] = useState<Licensing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void api<Licensing>('/admin/settings/licensing')
      .then(setS)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'تعذّر تحميل الإعدادات'));
  }, []);

  const save = async () => {
    if (!s) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await api<Licensing>('/admin/settings/licensing', { method: 'PATCH', body: s });
      setS(saved);
      show('تم حفظ بيانات الترخيص');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'تعذّر الحفظ');
    } finally {
      setBusy(false);
    }
  };

  const set = <K extends keyof Licensing>(k: K, v: Licensing[K]) => setS((p) => (p ? { ...p, [k]: v } : p));

  return (
    <SettingsLayout
      subtitle="بيانات التراخيص النظامية (الهيئة العامة للعقار، إيجار، السجل التجاري) التي تظهر على موقعك وعقاراتك وفق متطلبات السوق السعودي."
      actions={
        <button type="button" className="btn btn--primary btn--sm" disabled={!s || busy} onClick={() => void save()}>
          حفظ
        </button>
      }
    >
      <FormError error={error} />
      {!s ? (
        <div className="panel2">
          <div className="pb">جارٍ التحميل…</div>
        </div>
      ) : (
        <>
          <section className="panel2">
            <div className="ph">
              <h3>رخصة الهيئة العامة للعقار (فال)</h3>
            </div>
            <div className="pb">
              <div style={grid}>
                <div className="field">
                  <label>رقم رخصة فال للمنشأة</label>
                  <input className="input" dir="ltr" value={s.regaFalLicense} onChange={(e) => set('regaFalLicense', e.target.value)} />
                </div>
                <div className="field">
                  <label>تاريخ انتهاء الرخصة</label>
                  <input
                    className="input"
                    type="date"
                    dir="ltr"
                    value={s.regaFalExpiry ?? ''}
                    onChange={(e) => set('regaFalExpiry', e.target.value || null)}
                  />
                </div>
                <div className="field" style={col2}>
                  <label>رابط التحقق من الرخصة (اختياري)</label>
                  <input
                    className="input"
                    dir="ltr"
                    placeholder="https://eservicesredp.rega.gov.sa/..."
                    value={s.regaVerifyUrl}
                    onChange={(e) => set('regaVerifyUrl', e.target.value)}
                  />
                </div>
              </div>
              <p className="muted" style={{ fontSize: '.82rem', marginTop: 10 }}>
                يظهر رقم الرخصة مع شعار الهيئة العامة للعقار على صفحات العقارات وتذييل الموقع.
              </p>
            </div>
          </section>

          <section className="panel2">
            <div className="ph">
              <h3>منصة إيجار</h3>
            </div>
            <div className="pb">
              <div style={grid}>
                <div className="field">
                  <label>رقم العضوية في إيجار</label>
                  <input className="input" dir="ltr" value={s.ejarMembership} onChange={(e) => set('ejarMembership', e.target.value)} />
                </div>
              </div>
              <p className="muted" style={{ fontSize: '.82rem', marginTop: 10 }}>
                تظهر شارة إيجار على عقارات الإيجار عند تعبئة رقم العضوية.
              </p>
            </div>
          </section>

          <section className="panel2">
            <div className="ph">
              <h3>السجل التجاري والضريبة</h3>
            </div>
            <div className="pb">
              <div style={grid}>
                <div className="field">
                  <label>رقم السجل التجاري</label>
                  <input className="input" dir="ltr" value={s.crNumber} onChange={(e) => set('crNumber', e.target.value)} />
                </div>
                <div className="field">
                  <label>الرقم الضريبي (VAT)</label>
                  <input className="input" dir="ltr" value={s.vatNumber} onChange={(e) => set('vatNumber', e.target.value)} />
                </div>
                <div className="field" style={col2}>
                  <label>العنوان الوطني</label>
                  <input className="input" value={s.nationalAddress} onChange={(e) => set('nationalAddress', e.target.value)} />
                </div>
              </div>
            </div>
          </section>

          <section className="panel2">
            <div className="ph">
              <h3>أماكن عرض شارات الترخيص</h3>
            </div>
            <div className="pb">
              <div style={{ display: 'grid', gap: 14, maxWidth: 560 }}>
                <label style={toggleRow}>
                  <span>إظهار شارة الهيئة العامة للعقار في التذييل</span>
                  <Switch on={s.showRegaInFooter} onChange={(v) => set('showRegaInFooter', v)} label="شارة الهيئة في التذييل" />
                </label>
                <label style={toggleRow}>
                  <span>إظهار شارة إيجار في التذييل</span>
                  <Switch on={s.showEjarInFooter} onChange={(v) => set('showEjarInFooter', v)} label="شارة إيجار في التذييل" />
                </label>
                <label style={toggleRow}>
                  <span>إظهار شارة الترخيص على صفحة العقار</span>
                  <Switch on={s.showOnPropertyPage} onChange={(v) => set('showOnPropertyPage', v)} label="شارة الترخيص على صفحة العقار" />
                </label>
                <label style={toggleRow}>
                  <span>إظهار شارة إيجار على عقارات الإيجار فقط</span>
                  <Switch on={s.showEjarOnRentOnly} onChange={(v) => set('showEjarOnRentOnly', v)} label="إيجار على عقارات الإيجار فقط" />
                </label>
              </div>
            </div>
          </section>
        </>
      )}
    </SettingsLayout>
  );
}
