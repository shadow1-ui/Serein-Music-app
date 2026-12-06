/* Serein build config. PULSE_API: address of the Serein cloud server (accounts, library sync). Empty = accounts are hidden.
   The web version sets PULSE_WEB = true and uses its own site as the server. */
window.PULSE_API = window.PULSE_API || 'https://music.pulse-apps.workers.dev';

// Public Discord application ID owned by Serein. Set once before distribution. Not a token.
window.PULSE_DISCORD_APP_ID = window.PULSE_DISCORD_APP_ID || '1564268187745394718';
