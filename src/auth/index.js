// src/auth/index.js
const passport = require('passport');
const isCognito = !!(process.env.AWS_COGNITO_POOL_ID && process.env.AWS_COGNITO_CLIENT_ID);
const isBasicAuth = !!process.env.HTPASSWD_FILE;

let auth;

if (isCognito && isBasicAuth) {
  throw new Error('Conflicting auth vars: Cannot use both Cognito and Basic Auth');
}

if (isCognito) {
  auth = require('./cognito');
  passport.use('bearer', auth.strategy());
} else if (isBasicAuth) {
  auth = require('./basic-auth');
  passport.use('http', auth.strategy());
} else {
  throw new Error('Missing environment variables: no authorization configuration found');
}

module.exports = auth;
