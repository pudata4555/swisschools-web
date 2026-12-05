// PM2 config for the SwisSchools API. Its name is distinct from the website and from the CRM.
module.exports = {
  apps: [
    {
      name: 'swisschools-api',
      cwd: __dirname,
      script: 'src/index.js',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '300M',
    },
  ],
};
