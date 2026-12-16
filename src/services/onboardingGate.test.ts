import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_VERSION,
  isAutostartBypass,
  shouldShowAuthGate,
  STEREOLAB_FEATURE_MODULES,
  STEREOLAB_INTEGRATIONS,
  TERMS_AND_PRIVACY_SECTIONS,
  TERMS_VERSION,
  validateLocalLogInInput,
  validateLocalSignUpInput,
  type LocalScholarProfile,
  type OnboardingSession,
} from './onboardingGate';

const sampleSession: OnboardingSession = {
  signedIn: true,
  mode: 'local',
  displayName: 'Aarav Sharma',
  email: 'aarav@example.com',
  studyTrack: 'JEE Mains & Advanced',
  acceptedTerms: true,
  termsVersion: TERMS_VERSION,
  acceptedAt: '2026-12-14T00:00:00.000Z',
  lastLoginAt: '2026-12-14T00:00:00.000Z',
};

const savedProfiles: LocalScholarProfile[] = [
  {
    id: 'scholar_1',
    displayName: 'Aarav Sharma',
    email: 'aarav@example.com',
    studyTrack: 'JEE Mains & Advanced',
    createdAt: '2026-12-10T00:00:00.000Z',
    lastLoginAt: '2026-12-14T00:00:00.000Z',
  },
];

test('validateLocalSignUpInput rejects empty name, invalid email, and unaccepted terms', () => {
  const missingAll = validateLocalSignUpInput({
    fullName: '   ',
    email: 'not-an-email',
    acceptedTerms: false,
  });
  assert.equal(missingAll.valid, false);
  assert.ok(missingAll.errors.fullName);
  assert.ok(missingAll.errors.email);
  assert.ok(missingAll.errors.terms);

  const missingTermsOnly = validateLocalSignUpInput({
    fullName: 'Diya Verma',
    email: 'diya@iit.edu',
    acceptedTerms: false,
  });
  assert.equal(missingTermsOnly.valid, false);
  assert.equal(missingTermsOnly.errors.fullName, undefined);
  assert.equal(missingTermsOnly.errors.email, undefined);
  assert.ok(missingTermsOnly.errors.terms);
});

test('validateLocalSignUpInput accepts clean name with optional blank email when terms accepted', () => {
  const valid = validateLocalSignUpInput({
    fullName: '  Aarav   Sharma  ',
    email: '',
    acceptedTerms: true,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.cleanedName, 'Aarav Sharma');
  assert.equal(valid.cleanedEmail, undefined);
  assert.deepEqual(valid.errors, {});
});

test('validateLocalLogInInput matches saved profile case-insensitively and requires terms', () => {
  const noTerms = validateLocalLogInInput({
    identifier: 'AARAV@EXAMPLE.COM',
    acceptedTerms: false,
    savedProfiles,
  });
  assert.equal(noTerms.valid, false);
  assert.ok(noTerms.errors.terms);
  assert.equal(noTerms.matchedProfile?.id, 'scholar_1');

  const ok = validateLocalLogInInput({
    identifier: 'aarav sharma',
    acceptedTerms: true,
    savedProfiles,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.matchedProfile?.displayName, 'Aarav Sharma');
});

test('shouldShowAuthGate gates new visitors, outdated terms, and signed-out sessions', () => {
  // Brand new visitor
  assert.equal(
    shouldShowAuthGate({ hasFirebaseUser: false, session: null }),
    true,
  );

  // Active local scholar with accepted current terms
  assert.equal(
    shouldShowAuthGate({ hasFirebaseUser: false, session: sampleSession }),
    false,
  );

  // Signed out session returns to auth gate
  assert.equal(
    shouldShowAuthGate({
      hasFirebaseUser: false,
      session: { ...sampleSession, signedIn: false },
    }),
    true,
  );

  // Firebase user who has not yet accepted terms is gated
  assert.equal(
    shouldShowAuthGate({ hasFirebaseUser: true, session: null }),
    true,
  );

  // Firebase user with accepted current terms enters workspace
  assert.equal(
    shouldShowAuthGate({
      hasFirebaseUser: true,
      session: { ...sampleSession, signedIn: false, mode: 'google' },
    }),
    false,
  );

  // Outdated terms version re-prompts acceptance
  assert.equal(
    shouldShowAuthGate({
      hasFirebaseUser: false,
      session: { ...sampleSession, termsVersion: '0.9' },
    }),
    true,
  );

  // ?autostart=1 bypass works cleanly
  assert.equal(isAutostartBypass('?autostart=1'), true);
  assert.equal(isAutostartBypass('?foo=bar'), false);
  assert.equal(
    shouldShowAuthGate({
      hasFirebaseUser: false,
      session: null,
      searchQuery: '?autostart=1',
    }),
    false,
  );
});

test('integrations, features, and terms catalogs are populated and complete', () => {
  assert.equal(APP_VERSION, 'V2.0');
  assert.equal(TERMS_VERSION, '2.0');
  assert.ok(STEREOLAB_INTEGRATIONS.length >= 6);
  assert.ok(STEREOLAB_FEATURE_MODULES.length >= 6);
  assert.ok(TERMS_AND_PRIVACY_SECTIONS.length >= 5);
  for (const item of STEREOLAB_INTEGRATIONS) {
    assert.ok(item.name.length > 0 && item.summary.length > 10);
  }
  for (const mod of STEREOLAB_FEATURE_MODULES) {
    assert.ok(mod.title.length > 0 && mod.metric.length > 0);
  }
});
