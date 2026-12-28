/* eslint-disable @typescript-eslint/no-require-imports */
// Test-only provider: the application exchanges its code over loopback HTTP.
require('./t65-clock.cjs');
const http = require('node:http');
const { OAuth2Client } = require('google-auth-library');
const provider = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/token') { res.writeHead(404).end(); return; }
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    const params = new URLSearchParams(body);
    if (params.get('code') !== 't65-test-code' || params.get('client_id') !== 't65-test-client' || params.get('redirect_uri') !== process.env.GOOGLE_REDIRECT_URI) { res.writeHead(400).end(); return; }
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id_token: 't65-test-token' }));
  });
});
provider.listen(0, '127.0.0.1');
OAuth2Client.prototype.getToken = async function (code) {
  if (!provider.listening) await new Promise(resolve => provider.once('listening', resolve));
  const response = await fetch(`http://127.0.0.1:${provider.address().port}/token`, { method: 'POST', body: new URLSearchParams({ code, client_id: this._clientId, redirect_uri: this.redirectUri }) });
  if (!response.ok) throw new Error('Fake provider rejected token exchange');
  return { tokens: await response.json() };
};
OAuth2Client.prototype.verifyIdToken = async function ({ idToken, audience }) {
  if (idToken !== 't65-test-token' || audience !== 't65-test-client') throw new Error('Unexpected token or audience');
  return { getPayload: () => ({ sub: 't65-test-subject', email: 't65-google@example.org', email_verified: true }) };
};
