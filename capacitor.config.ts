import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.Landingandborrowing.lendingapp',
  appName: 'LendingApp',
  webDir: 'dist',
  server: {
    url: 'https://landingandborrowing-gbbyfmegc4c9bkez.southafricanorth-01.azurewebsites.net',
    cleartext: true
  }
};

export default config;
