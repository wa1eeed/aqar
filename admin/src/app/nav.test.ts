import { describe, expect, it } from 'vitest';
import { NAV, visibleNav } from './nav';

describe('admin navigation (docs/07 §1)', () => {
  it('keeps the documented order and labels', () => {
    expect(NAV.map((n) => n.label)).toEqual([
      'الرئيسية',
      'العقارات',
      'الطلبات',
      'المعاينات',
      'الحجوزات',
      'المدفوعات',
      'العملاء',
      'المزادات',
      'التقارير',
      'تحسين الظهور (SEO)',
      'الإشعارات',
      'التكاملات',
      'الإعدادات',
      'الفريق والصلاحيات',
      'سجل العمليات',
    ]);
  });

  it('filters by permission and plan entitlement', () => {
    const agent = visibleNav(['dashboard.view', 'properties.view', 'leads.view', 'viewings.manage', 'bookings.view'], {});
    expect(agent.map((n) => n.to)).toEqual(['/', '/properties', '/leads', '/viewings', '/bookings', '/notifications']);
    // auctions.manage permission but the plan does NOT include the auctions feature → hidden.
    const editor = visibleNav(['settings.branding', 'auctions.manage'], {});
    expect(editor.map((n) => n.to)).toEqual(['/notifications', '/settings']);
    // Same permission, but a plan that enables the auctions entitlement → visible.
    expect(visibleNav(['auctions.manage'], { 'auctions.enabled': true }).map((n) => n.to)).toContain('/auctions');
    // Permission present but entitlement explicitly off → still hidden.
    expect(visibleNav(['auctions.manage'], { 'auctions.enabled': false }).map((n) => n.to)).not.toContain('/auctions');
  });
});
