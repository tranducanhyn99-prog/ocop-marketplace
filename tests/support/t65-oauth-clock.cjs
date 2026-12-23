/* eslint-disable @typescript-eslint/no-require-imports */
// Loaded only by the dedicated Playwright server, never by the application itself.
require('./t65-clock.cjs');
const { OAuth2Client } = require('google-auth-library');
OAuth2Client.prototype.getToken = async function (code) {
  if (code !== 't65-test-code') throw new Error('Unexpected authorization code');
  return { tokens: { id_token: 't65-test-token' } };
};
OAuth2Client.prototype.verifyIdToken = async function ({ idToken, audience }) {
  if (idToken !== 't65-test-token' || audience !== 't65-test-client') throw new Error('Unexpected token or audience');
  return { getPayload: () => ({ sub: 't65-test-subject', email: 't65-google@example.org', email_verified: true }) };
};
