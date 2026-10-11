/**
 * One-time Gmail OAuth2 setup helper.
 *
 * Run:  npx tsx scripts/gmail-oauth-setup.ts
 *
 * You authenticate in a real browser and Google returns a code. This script
 * exchanges that code for a long-lived refresh token and prints the .env lines
 * to paste. Your Google password is NEVER entered here and never leaves the
 * browser.
 *
 * Requires (from Google Cloud Console -> APIs & Services -> Credentials):
 *   - an OAuth 2.0 Client ID of type "Web application"
 *   - its Client secret
 *   - redirect URI exactly: http://localhost:8765/oauth2callback
 *   - Gmail API enabled, and scope https://mail.google.com/ (or gmail.send)
 */
import http from 'http';
import { URL } from 'url';
// Load the project .env so the script works exactly as documented:
// "Put them in .env, then re-run this script."
import 'dotenv/config';

const PORT = 8765;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;
const SCOPE = 'https://mail.google.com/';

const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();

if (!clientId || !clientSecret) {
  console.error(
    'Missing GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET.\n' +
      'Put them in .env, then re-run this script.'
  );
  process.exit(1);
}

const authUrl =
  'https://accounts.google.com/o/oauth2/v2/auth?' +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline', // ask Google for a refresh token
    prompt: 'consent',       // force consent so a refresh token is issued
  }).toString();

console.log('\n1. Opening your browser to authorize Gmail access...\n');
console.log('   If it does not open, paste this URL into your browser:\n   ' + authUrl + '\n');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '', REDIRECT_URI);
  if (url.pathname !== '/oauth2callback') {
    res.writeHead(404).end('Not found');
    return;
  }

  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  if (error || !code) {
    res.writeHead(400, { 'Content-Type': 'text/html' }).end(
      `<h2>Authorization failed</h2><p>${error || 'No code returned'}</p>`
    );
    console.error('Authorization failed:', error || 'no code');
    server.close();
    process.exit(1);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const tokens = await tokenRes.json();

    if (!tokenRes.ok || !tokens.refresh_token) {
      throw new Error(
        `Token exchange failed: ${JSON.stringify(tokens).slice(0, 300)}\n` +
          'If no refresh_token came back, revoke prior access at\n' +
          'https://myaccount.google.com/permissions and run this script again.'
      );
    }

    res.writeHead(200, { 'Content-Type': 'text/html' }).end(
      '<h2>Success — you can close this tab.</h2><p>Return to your terminal.</p>'
    );

    console.log('\n2. Paste these lines into your .env file:\n');
    console.log(`GOOGLE_OAUTH_CLIENT_ID="${clientId}"`);
    console.log(`GOOGLE_OAUTH_CLIENT_SECRET="${clientSecret}"`);
    console.log(`GOOGLE_OAUTH_REFRESH_TOKEN="${tokens.refresh_token}"`);
    console.log(`GMAIL_USER="${process.env.GMAIL_USER || 'your.address@gmail.com'}"`);
    console.log('\n3. Restart the server, then submit a test form.\n');
    server.close();
    process.exit(0);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/html' }).end('<h2>Error</h2>');
    console.error('Error:', err instanceof Error ? err.message : err);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log(`\n   Listening for the Google callback on ${REDIRECT_URI} ...`);
  console.log('   (Open the URL above if your browser did not auto-open.)\n');
});
