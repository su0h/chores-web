// Reference: https://www.digitalocean.com/community/tutorials/angular-environment-variables
// Uses same-origin '/api' via proxy.conf.json during local dev (mirrors Nginx reverse proxy in prod).
export const environment = {
  production: false,
  API_BASE_URL: ''
};