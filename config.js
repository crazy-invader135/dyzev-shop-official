// Where the accounts server is. Pages opened from this PC use the local one.
export const API = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:8787/api' : 'https://dyzev-shop-api.ohio69uwu.workers.dev/api';
