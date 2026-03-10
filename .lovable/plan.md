

## Plan: Unify Payments & Profile Pages to Token-Only Flow

The user wants both the "Lipia" (Payments) page and the "Profile" page to use the same token-based manual payment flow, matching the screenshot reference design.

### Changes

#### 1. Rewrite `src/pages/Payments.tsx` — Replace with Token + Instructions Flow
Remove all the old automatic payment logic (halopesa-push, phone number input, polling, payment methods radio). Replace with:
- **Package selection** — user picks a package (cards similar to current but simplified)
- **Step 1: Payment instructions** — show number `0626941821` with "Nakili" (copy) button, name `Tumaini Joseph`, hint to use M-Pesa/Tigo Pesa/Halopesa/Airtel Money
- **Step 2: WhatsApp button** — "Tuma WhatsApp" green button linking to `wa.me/255626941821` with pre-filled message including package name and user ID
- **Step 3: Token input** — text field + activate button using existing `activate-token` edge function
- Design follows the screenshot reference (numbered steps with green circles, card layout)

#### 2. Simplify `src/pages/Profile.tsx` — Same Token Flow
The Profile page already has the token activation + payment instructions. Simplify it to match the same consistent design as the new Payments page:
- Keep profile header, subscription status, logout
- Payment instructions section uses the same numbered-steps design
- Token activation section stays

#### 3. No changes needed to:
- `BottomNav.tsx` — already has correct routes
- `App.tsx` — routes already correct
- Backend/edge functions — `activate-token` already handles everything
- Database — no schema changes needed

### Technical Details
- Remove all imports/references to `RadioGroup`, `paymentMethods` array, `halopesa-push`, `confirm-payment`, polling logic from Payments.tsx
- Both pages will use `supabase.functions.invoke("activate-token")` for token activation
- Copy-to-clipboard for phone number using `navigator.clipboard.writeText`
- WhatsApp link: `https://wa.me/255626941821?text=...` with user ID and package info

