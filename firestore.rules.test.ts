/**
 * Security Rules Verification Suite for Arman Chicken Point
 * Verifies all "Dirty Dozen" adversarial payloads return PERMISSION_DENIED.
 */
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';

export async function runDirtyDozenChecks(testEnv: RulesTestEnvironment) {
  const { assertFails, assertSucceeds } = await import('@firebase/rules-unit-testing');

  const unauthDb = testEnv.unauthenticatedContext().firestore();
  const spoofedAdminDb = testEnv
    .authenticatedContext('spoof-uid', {
      email: 'aadilxyz720@gmail.com',
      email_verified: false,
    })
    .firestore();
  const randomUserDb = testEnv
    .authenticatedContext('random-uid', {
      email: 'visitor@example.com',
      email_verified: true,
    })
    .firestore();
  const realAdminDb = testEnv
    .authenticatedContext('owner-uid', {
      email: 'aadilxyz720@gmail.com',
      email_verified: true,
    })
    .firestore();

  // 1. Unauthenticated storefront overwrite -> DENIED
  await assertFails(
    unauthDb.collection('restaurant').doc('public').set({ name: 'Hacked' })
  );

  // 2. Unverified email spoof -> DENIED
  await assertFails(
    spoofedAdminDb.collection('menu_items').doc('item-mutton').set({ name: 'Free Mutton' })
  );

  // 3. Random verified user adding menu item -> DENIED
  await assertFails(
    randomUserDb.collection('menu_items').doc('item-hack').set({ name: 'Hack' })
  );

  // 4. Shadow field injection on inquiry -> DENIED
  await assertFails(
    unauthDb.collection('inquiries').doc('inq-shadow').set({
      name: 'Ali',
      phone: '9999999999',
      message: 'Catering',
      status: 'New',
      isVerified: true,
    })
  );

  // 5. ID poisoning -> DENIED
  await assertFails(
    realAdminDb.collection('menu_items').doc('bad$id!').set({ name: 'Bad' })
  );

  // 6. Public PII get on inquiries -> DENIED
  await assertFails(randomUserDb.collection('inquiries').doc('inq-1').get());

  // 7. Public PII list on inquiries -> DENIED
  await assertFails(unauthDb.collection('inquiries').get());

  // 8. Private PIN exfiltration -> DENIED
  await assertFails(randomUserDb.collection('restaurant_private').doc('admin').get());

  // 9. Inquiry status tampering on create -> DENIED
  await assertFails(
    unauthDb.collection('inquiries').doc('inq-status').set({
      name: 'Visitor',
      phone: '',
      message: 'Hello',
      status: 'Resolved',
    })
  );

  // 10. Inquiry client timestamp forgery -> DENIED
  await assertFails(
    unauthDb.collection('inquiries').doc('inq-time').set({
      name: 'Visitor',
      phone: '',
      message: 'Hello',
      status: 'New',
      createdAt: new Date(0),
    })
  );

  // 11. Self-assigned admin escalation -> DENIED
  await assertFails(
    randomUserDb.collection('admins').doc('random-uid').set({
      email: 'visitor@example.com',
    })
  );

  // 12. Oversized inquiry message -> DENIED
  await assertFails(
    unauthDb.collection('inquiries').doc('inq-big').set({
      name: 'Visitor',
      phone: '',
      message: 'x'.repeat(600),
      status: 'New',
    })
  );

  // Legitimate public read check -> SUCCEEDS
  await assertSucceeds(unauthDb.collection('restaurant').doc('public').get());
}
