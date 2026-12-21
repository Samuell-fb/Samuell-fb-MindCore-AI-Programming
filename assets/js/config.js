/*
 * MindCore public configuration.
 * Only publishable client-side settings belong here.
 * NEVER add AI API keys, Supabase secret/service-role keys or Turnstile secret keys.
 */
window.MINDCORE_CONFIG = Object.freeze({
  supabaseUrl: "https://bgbbabwgmkkzpepymihe.supabase.co",
  supabasePublishableKey: "sb_publishable_zvavls4aGZ8Fy572IDZnTg_jds57UXu",
  turnstileSiteKey: "0x4AAAAAAG7TuP6jMX4nscbF",
  authEnabled: true,
  aiGatewayEnabled: true
});
