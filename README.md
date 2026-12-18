# Deljan CRM

تطبيق شخصي لإدارة العملاء والعقود (Mini-CRM). الواجهة كلها بالألماني، ويعمل على الهاتف والكمبيوتر، ويمكن تثبيته كتطبيق (PWA).

- **الواجهة:** React + TypeScript + Vite + Tailwind، تُرفع على Netlify كموقع ثابت.
- **الخادم:** Supabase في فرانكفورت، مشروع `deljan-crm` (المعرّف `myputlavrajeiqffalqs`).
  - قاعدة البيانات وتسجيل الدخول مع 2FA.
  - تخزين الملفات بشكل خاص.
  - دالة `cron-jobs` تشغّل إشعارات المتابعة كل 5 دقائق، والنسخ الاحتياطي كل يوم.

## التشغيل محلياً

```bash
npm install
npm run dev          # http://localhost:5180
npm test             # اختبارات المنطق (الهاتف، المبالغ، الفلاتر، الإحصائيات، التصدير، تشفير Push)
npm run build        # نسخة الإنتاج في dist/
npm run serve:dist   # يعرض dist/ مثل Netlify تماماً (نفس رؤوس الأمان) على http://localhost:5181
```

## الرفع على Netlify

الإعدادات جاهزة في الملفات التالية، فلا حاجة لضبط أي شيء يدوياً:

- `netlify.toml`
- `public/_headers`
- `public/_redirects`

**الطريقة 1 – من GitHub (موصى بها، أي تعديل لاحق يُرفع تلقائياً):**
1. ارفع المشروع إلى GitHub.
2. في Netlify اختر **Add new site** ثم **Import an existing project** ثم **GitHub**، واختر المستودع `deljan-cmr`.
3. Netlify يقرأ الإعدادات وحده (`npm run build` ثم `dist`). اضغط **Deploy**.

**الطريقة 2 – من سطر الأوامر:**

```bash
npx netlify-cli login
```

```bash
npm run build && npx netlify-cli deploy --create-site deljan-crm --prod --dir dist
```

**الطريقة 3 – سحب وإفلات:** شغّل `npm run build`، ثم اسحب مجلد `dist` إلى https://app.netlify.com/drop

### بعد أول رفع (مرة واحدة)

1. في Supabase افتح Authentication ثم URL Configuration:
   https://supabase.com/dashboard/project/myputlavrajeiqffalqs/auth/url-configuration
2. ضع رابط Netlify في **Site URL**، مثلاً `https://deljan-crm.netlify.app`.
3. أضف هذين الرابطين في **Redirect URLs**:
   - `https://deljan-crm.netlify.app/**`
   - `http://localhost:5180/**`

هذه الخطوة ضرورية لرابط «Passwort vergessen» وتأكيد البريد.

## الأمان وحماية البيانات (DSGVO)

- **حساب واحد فقط:** بعد إنشاء أول حساب، ترفض قاعدة البيانات أي تسجيل جديد.
- **عزل البيانات:** كل جدول محمي بـ RLS، فكل سجل يراه صاحبه فقط. وعند تفعيل 2FA تُرفض كل طلبات البيانات بدون رمز 2FA.
- **الملفات:** في مساحات خاصة (`documents` و`backups`)، وتُفتح فقط عبر روابط مؤقتة.
- **الأسرار:** مفتاح الإشعارات (VAPID) وسر المهام المجدولة محفوظان في Supabase Vault، ولا يظهران في الكود.
- **الموقع مخفي عن محركات البحث** عبر `noindex` و`robots.txt`.
- **الخطوط محلية**، فلا يُرسل أي طلب إلى Google.

## هيكل المشروع

```
src/lib/        المنطق (مختبَر): الهاتف، المبالغ، الفلاتر، المتابعات، الإحصائيات، التصدير، ics
src/data/       جلب البيانات من Supabase (مع تقسيم الصفحات بعد 1000 سجل)
src/auth/       الدخول، إنشاء الحساب، 2FA، قفل البصمة
src/pages/      الشاشات
src/sw.ts       Service Worker (عمل بدون اتصال + الإشعارات)
supabase/migrations/          الجداول والأمان والمهام المجدولة
supabase/functions/cron-jobs/ الإشعارات والنسخ الاحتياطي
```
