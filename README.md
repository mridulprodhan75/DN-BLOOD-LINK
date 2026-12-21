# DN Blood Link

Voluntary blood donor connection platform for **Dohar** and **Nawabganj** (Dhaka, Bangladesh).
Free for donors and patients. Blood is never sold. Bangla by default, English option.

Stack: Vite + React 18 + React Router, Supabase (Auth, Postgres, RLS), deployed on Vercel.

## Demo Mode

If `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are missing, the site runs in **Demo Mode**: a banner is shown,
statistics and donors are clearly labelled demo values, and **no form ever reports a successful save**.

## 1. Local setup

```bash
npm install
cp .env.example .env.local     # fill in values (step 2)
npm run dev
```

## 2. Supabase setup

1. Create a project at supabase.com.
2. **SQL Editor** → paste all of `supabase/schema.sql` → Run.
3. **Project Settings → API**: copy the *Project URL* and the **anon public** key into `.env.local`.
   Never use the `service_role` key anywhere in this project.
4. **Authentication → Providers → Email**: keep enabled. Choose whether to require email confirmation
   (recommended for production; the registration page works either way).
5. **Authentication → URL Configuration**: set Site URL to your Vercel domain (and `http://localhost:5173` for dev).
6. Add unions in the admin dashboard (**Areas** tab) after step 7, or by SQL:
   `insert into public.areas(upazila, name) values ('Dohar', 'Your union');`
   Until unions exist, the registration form shows a free-text union field.

### 3. Create the first administrator (there is intentionally no admin sign-up page)

1. Supabase → **Authentication → Users → Add user** (email + password, tick *Auto confirm*).
2. In the SQL Editor run (use the email you just created):

```sql
insert into public.admins (user_id, email)
select id, email from auth.users where email = 'you@example.com';
```

3. Log in at `/admin/login`. Non-admin accounts are refused, and the database enforces this independently via RLS.

### Optional: admin notifications for new requests

The schema stores every request. To be notified, add a **Database Webhook** (Supabase → Database → Webhooks) on
`INSERT` into `public.blood_requests` that calls an Edge Function / Zapier / Slack webhook of your choice.
No notification is sent until you configure this.

## 4. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Vercel → **Add New → Project** → import the repo. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. Environment Variables (Production + Preview):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optionally `VITE_CONTACT_PHONE`, `VITE_CONTACT_EMAIL`.
4. Deploy. `vercel.json` already rewrites all routes to `index.html` and adds basic security headers.
5. Add your Vercel domain to Supabase **Auth → URL Configuration**.

## How privacy is enforced

| Concern | Mechanism |
|---|---|
| Phone numbers never public | Search reads the `public_donors` view, which has no phone/DOB. The `donors` table is readable only by the owner and admins (RLS). |
| Contact only with consent | `send_contact_request` stores a request; the donor sees the requester's number only after they accept (`my_contact_requests`). |
| Donors can't self-approve or self-verify | Column-level grants + `donors_protect` trigger lock `status` and `is_verified`; only `admin_update_donor` changes them. |
| "Verified" is never automatic | `is_verified` defaults to false and is set only by an admin action. |
| No fake "saved" messages | Success screens appear only after Supabase returns success (sign-up OK / request code returned). |
| Spam / abuse | Honeypot fields, client throttle, server-side rate limits per phone/donor/hour, strict CHECK constraints, input sanitising. |
| Admin access | `admins` table + `is_admin()`; every admin RPC re-checks it; no public admin registration. |
| Secrets | Only the public anon key is used in the browser. |
| Account control | Donors can pause, deactivate, and request deletion (admins process deletions). |

Account deletion requests hide the profile immediately and are flagged for admins; an admin then deletes the user in
Supabase → Authentication → Users (this cascades to the donor row).

## Project structure

```
src/
  components/  Layout, Logo, UI (Field, Alert, Modal…)
  pages/       Home, About, FindDonors, Register, BloodRequest, HowItWorks, Contact, Legal, DonorDashboard, AdminLogin, AdminDashboard
  lib/         supabase.js (Demo Mode), api.js (all DB calls), auth.jsx, validation.js
  i18n/        bn.js, en.js
supabase/schema.sql   tables, RLS, views, RPCs
```

## Testing checklist

**Demo Mode (no env vars)**
- [ ] Yellow Demo banner on every page; home stats labelled "Demo".
- [ ] Submitting registration / request / contact form shows "NOT saved" (never a success screen).
- [ ] Admin login button disabled; admin dashboard shows demo notice.

**Registration**
- [ ] Every required field shows an error when empty; under-18 DOB rejected; bad phone rejected.
- [ ] Valid submit → success screen; donor row exists with `status = pending`, `is_verified = false`.
- [ ] Same phone or email again → "already registered".
- [ ] Donor does **not** appear in `/find` until approved.

**Search & contact**
- [ ] After admin approval the donor appears; filters (blood group, upazila, union, village, available only) work.
- [ ] Network tab / API responses never contain `phone` for `public_donors`.
- [ ] Contact request saves; second request to same donor within 24 h is blocked.
- [ ] Donor dashboard shows request; requester phone hidden until **Accept**.

**Emergency request**
- [ ] Past date and units 0 or 21 rejected. Success shows a unique `DNB-…` ID; row saved as `pending`.
- [ ] Not on home page until an admin sets it **Active**; rejected requests never appear.
- [ ] Disclaimer visible on form, confirmation, footer.

**Donor dashboard**
- [ ] Login works; pause/resume, deactivate (disappears from search), profile update, deletion request.
- [ ] Browser console attempt to set `status`/`is_verified` via `supabase.from('donors').update(...)` is denied.

**Admin**
- [ ] Non-admin user is refused at `/admin`; logged-out user is redirected to login.
- [ ] Approve/reject/disable donors, mark verified, toggle availability; requests approve/reject/fulfil; resolve reports; add/delete areas; logs record actions.
- [ ] Stats cards match table counts.

**General**
- [ ] Bangla ⇄ English toggle persists after reload.
- [ ] Mobile (≈375 px): menu, forms and tables usable.
- [ ] `npm run build` succeeds; deep links (e.g. `/find`) work on Vercel.
