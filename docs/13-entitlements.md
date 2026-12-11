# 13 — محرّك الاستحقاقات (Entitlements) والباقات

المبدأ: **Build once, package dynamically, enforce centrally** — نبني الميزة مرّة، نوزّعها على أي عدد
من الباقات ديناميكياً من قاعدة البيانات، ونفرض حدودها مركزياً على الخادم. قاعدة برمجية واحدة لكل
الباقات؛ لا نسخ مختلفة ولا `if (plan === 'pro')`.

## 1. الطبقات الثلاث (منفصلة تماماً)

| الطبقة | السؤال | المكان في الكود |
|---|---|---|
| **Capabilities** (القدرات) | ما الذي يستطيع النظام فعله؟ | `FEATURE_CATALOG` (كود) → جدول `Feature` |
| **Entitlements** (الاستحقاقات) | ما الذي تستحقّه باقة المشترك وحدوده؟ | `PlanEntitlement` + `TenantEntitlement` → `EntitlementsService` |
| **Permissions** (الصلاحيات، RBAC) | ما الذي يُسمح للمستخدم بتنفيذه داخل مكتبه؟ | `Role.permissions` + `PermissionsGuard` (docs/03) |

قد يكون المشترك على باقة Enterprise ومع ذلك لا يصل موظف عادي إلى إعداد ما إن لم يمنحه مديره الصلاحية.
لذلك **لا نخلط Entitlements بـ RBAC**. والفوترة (Billing) طبقة رابعة منفصلة.

## 2. نموذج البيانات (docs/01)

- `Feature` — سجلّ الميزات (من الكود). النوع: `boolean | limit | metered`.
- `Plan` + `PlanEntitlement(planId, featureKey, value)` — قيمة الميزة لكل باقة.
- `Subscription(tenantId → plan)` — باقة المشترك وحالته.
- `TenantEntitlement(tenantId, featureKey, value, expiresAt)` — استثناءات/إضافات (add-ons) تَغلب الباقة.
- `UsageCounter(tenantId, key, value, period)` — قياس الاستهلاك (للحدود المقيسة والاستهلاك المدفوع).
- قيمة `value`: `true/false` (boolean)، عدد أو `null`=بلا حدّ (limit)، حصّة عددية (metered).

## 3. الفرض المركزي

```ts
// ميزة تشغيل/إيقاف
@RequireFeature('auctions.enabled')
@Post('auctions') createAuction() { … }   // EntitlementGuard يرفض بـ 403 FEATURE_NOT_INCLUDED

// حدّ عددي (قبل الإنشاء)
await entitlements.assertWithinLimit(tenantId, 'staff.max', currentStaffCount); // يرمي LIMIT_REACHED
```

- `EntitlementsService.resolve(tenantId)` = دمج استحقاقات الباقة ثم تجاوزات المشترك (الأخيرة تَغلب).
- شكل الخطأ: `{ error: { code: 'FEATURE_NOT_INCLUDED'|'LIMIT_REACHED', message, details: { upgradeRequired:true, feature, limit? } } }`.
- حتى الاستدعاء المباشر لـ API من باقة أدنى يُرفض (الفرض على الخادم لا في الواجهة فقط).

## 4. لوحة السوبر-أدمن

`/api/v1/super`: `GET /features` (السجل)، `GET/POST /plans`، `PUT /plans/:id/entitlements`،
`GET/PUT /tenants/:id/entitlements`. تُدار الباقات والحدود من اللوحة دون تعديل كود أو إعادة نشر —
لكن تُفعَّل **ميزات مبنية برمجياً فقط** (موجودة في `FEATURE_CATALOG`)؛ لا تُخترع ميزة من اللوحة.

## 5. إضافة ميزة جديدة (الوصفة)

1. ابنِ الميزة في الكود.
2. سجّلها في `FEATURE_CATALOG` (key, nameAr, type, category) — تُبذر إلى `Feature`.
3. احمِ نقاطها بـ `@RequireFeature('key')` أو `assertWithinLimit` للحدود (**تعطيل** على الباقات الأدنى).
4. اضبط قيمتها لكل باقة من لوحة السوبر-أدمن → مصفوفة الباقات×الميزات (أو في البذر الافتراضي):
   فعّلها لباقة محدّدة واتركها `false`/غير مضبوطة على الباقات الأخرى.
5. لـ**إخفاء** الميزة في لوحة المكتب: أضِف `feature: 'key'` إلى عنصر القائمة في `admin/src/app/nav.ts`
   (أو استخدم `hasFeature('key')` من `useSession()` لإخفاء أي زر/قسم). العنصر يظهر فقط عندما تشمل
   باقة المشترك الميزة.

لا تربط الميزة برقم الباقة؛ اربطها بمفتاح قدرة (capability key) مثل `seo.advanced`.

## 6. كشف الاستحقاقات للواجهة (إخفاء الميزات)

`GET /api/v1/auth/me` (طاقم المكتب) يُعيد الآن `entitlements` = الخريطة المحلولة
(`EntitlementsService.resolve`). تستهلكها لوحة المكتب:
- `useSession().hasFeature(key)` → `true` عندما تكون القيمة `true` أو حدّاً عددياً > 0.
- `nav.ts`: `feature?: string` على عنصر القائمة + `visibleNav(perms, entitlements)` يُخفي ما لا تشمله الباقة.
- مثال قائم: «المزادات» مربوطة بـ`auctions.enabled`؛ تظهر فقط لباقة تُفعّلها، والخادم يرفض نقاطها لغيرها.

هكذا تكتمل الطبقات الثلاث: **القدرة** (FEATURE_CATALOG) تُبنى مرّة، **الاستحقاق** يُضبط لكل باقة من
اللوحة، والواجهة **تُخفي** والخادم **يُعطّل** تلقائياً حسب باقة الاشتراك.

### الأسطح المربوطة حالياً بالاستحقاقات

| الميزة | الإخفاء (واجهة) | التعطيل (خادم) |
|---|---|---|
| `auctions.enabled` | عنصر قائمة «المزادات» (`nav.ts` → `feature`) | `@RequireFeature` على نقاط المزادات |
| `bankTransfer.enabled` | تبويب «التحويل البنكي» (`SETTINGS_TABS.feature`) | `SECTION_FEATURE` في `SettingsService.update` يرفض الحفظ |
| `seo.advanced` | قسم «محركات الذكاء الاصطناعي (GEO/AEO)» في صفحة SEO (`UpgradeNotice`) | — (الحقول ضمن مفتاح `seo` العام) |
| `properties.max` / `staff.max` | — | `assertWithinLimit` عند الإنشاء |

- أدوات عامة: `useSession().hasFeature(key)`، `nav.ts` (`feature?`)، `SETTINGS_TABS` (`feature?`)،
  و`UpgradeNotice` (لوحة بديلة بدعوة ترقية) في `settings/SettingsLayout.tsx`.
- مرشّحون تالون بلا سطح واجهة بعد: `onlinePayments.enabled` (طرق الدفع في الحجز)،
  `customDomain.enabled`، `api.enabled`/`api.calls`.
- ملاحظة: المشترك التجريبي على باقة `trial` (seo.advanced=false)، لذا يظهر قسم SEO المتقدّم كلوحة
  ترقية — وترقيته إلى `pro` من المصفوفة تُظهره فوراً (برهان حيّ على التحكّم حسب الباقة).
