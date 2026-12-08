import { createApp } from './app.js';

const PORT = Number(process.env.API_PORT || 8000);
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`api listening on http://0.0.0.0:${PORT}`);
});
