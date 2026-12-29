const fs = require('fs');
const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const morgan = require('morgan');
const session = require('express-session');
const RedisStore = require('connect-redis')(session);

const app = express();
const pages = require('./routes/pages');
const up = require('./routes/up');
const config = require('../config');
const redis = require('./redis');

function createAssetUrl(publicDir, assetUrl = config.express.assetUrl) {
  const baseUrl = assetUrl.replace(/\/+$/, '');
  let manifest = {};

  // Allow the manifest to not exist which is common in development.
  try {
    const manifestPath = path.join(publicDir, '.manifest.json');
    manifest = JSON.parse(fs.readFileSync(manifestPath));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  return (filename) => {
    const normalizedName = filename.replace(/^\/+/, '');
    const digested = manifest[normalizedName] || normalizedName;

    return baseUrl ? `${baseUrl}/${digested}` : `/${digested}`;
  };
}

app.use(morgan('common'));

app.use(
  session({
    store: new RedisStore({ client: redis }),
    secret: config.express.secret,
    resave: false,
    saveUninitialized: false,
  }),
);

const publicDir = '../public';
app.locals.assetUrl = createAssetUrl(publicDir);
app.use(express.static(publicDir));

app.use(expressLayouts);
app.set('layout', './layouts/app');
app.set('views', './src/views');
app.set('view engine', 'ejs');

app.use('/up/', up);
app.use('/', pages);

module.exports = app;
