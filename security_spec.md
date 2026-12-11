# Security Specification — Arman Chicken Point Cloud Sync

## 1. Data Invariants
1. **Public vs. Private Isolation**: Storefront config (`/restaurant/public`), menu dishes (`/menu_items/*`), and gallery photos (`/gallery_items/*`) are publicly readable (`get` / `list` with shape checks) and contain zero PII or credentials.
2. **Owner-Only Mutations**: Only verified Admin (`request.auth.token.email == 'aadilxyz720@gmail.com' && request.auth.token.email_verified == true`, or a verified UID present in `/admins/{uid}`) may create, update, or delete storefront settings, menu dishes, gallery photos, private admin PINs, or admin records.
3. **PII Isolation on Inquiries**: Customer inquiries (`/inquiries/*`) contain visitor names and phone numbers. Any visitor may submit a new inquiry (`create` with `status == 'New'` and server timestamp `createdAt == request.time`), while `get`, `list`, `update`, and `delete` are strictly restricted to verified Admin.
4. **Secret Isolation**: `/restaurant_private/admin` holds `adminPin` and is readable/writable strictly by verified Admin — never accessible to public visitors.
5. **Anti-Update-Gap & Resource Bounds**: Every `create` and `update` enforces `isValidId()` on document IDs, strict `keys().hasAll` + `keys().hasOnly` on create, `affectedKeys().hasOnly` on update, bounded string/array `.size()` limits (<= 450KB images, <= 30 categories, etc.), and server timestamp checks (`request.time`).
6. **Temporal Immutability**: `createdAt` on `/inquiries` cannot be modified after creation.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Storefront Overwrite**: Anonymous user tries `set` on `/restaurant/public`.
2. **Unverified Admin Email Spoof**: User with `email: 'aadilxyz720@gmail.com'` and `email_verified: false` tries `update` on `/menu_items/item-mutton`.
3. **Non-Admin Authenticated User Dish Write**: Signed-in verified user (`random@gmail.com`) tries `create` on `/menu_items/hacked-dish`.
4. **Shadow Ghost Field Injection**: Admin or visitor injects unexpected field `isVerified: true` into `/menu_items/item-mutton` or `/inquiries/inq-1`.
5. **ID Poisoning**: Attempt to create `/menu_items/invalid$id!with/spaces` or > 128 chars ID.
6. **Public PII Scraping (`get`)**: Non-admin signed-in user attempts `get` on `/inquiries/inq-1`.
7. **Public PII Scraping (`list`)**: Unauthenticated visitor attempts `list` on `/inquiries`.
8. **Private PIN Exfiltration**: Non-admin user attempts `get` on `/restaurant_private/admin`.
9. **Inquiry Status Tampering on Create**: Public visitor creates `/inquiries/inq-fake` with `status: 'Resolved'`.
10. **Inquiry Timestamp Forgery**: Visitor creates `/inquiries/inq-fake` with client-forged `createdAt` instead of `request.time`.
11. **Self-Assigned Admin Escalation**: Non-admin user tries to create `/admins/<their-uid>`.
12. **Oversized String / Denial-of-Wallet Payload**: Attempt to write a > 500 char message on `/inquiries/inq-big` or > 450KB image on `/menu_items/item-mutton`.

## 3. Test Runner Reference
See `firestore.rules.test.ts` for executable `@firebase/rules-unit-testing` assertions covering all 12 cases.
