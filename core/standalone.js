'use strict';
const path = require('path');
const { createCore } = require('./index');

const root = path.join(__dirname, '..');
const core = createCore({ appRoot: root, dataDir: path.join(root, 'data') });

core.start(parseInt(process.argv[2], 10) || 17870).then((url) => {
  console.log('RoLive berjalan di ' + url + '/app/');
});
process.on('SIGINT', () => core.stop().then(() => process.exit(0)));
