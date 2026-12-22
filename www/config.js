/*
 * Football on Card - App & Online Room Configuration
 *
 * Cara mengaktifkan Online Room (Gratis via Supabase Realtime):
 * 1. Buat proyek gratis di https://supabase.com
 * 2. Buka Project Settings -> API
 * 3. Salin Project URL dan anon/public key ke bawah ini
 * 4. Jalankan: npx cap sync
 *
 * Tidak perlu membuat tabel database! Online Room memakai Supabase Realtime Presence.
 */
window.FOC_CONFIG = {
  SUPABASE_URL: "https://xbcfediqmdyxgwfhadja.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_lI_WvSvBcX0rnLD5t9Zohg_T3TA6oE6",
  // Ubah ke true jika ingin tes Online Room antar 2 tab browser di komputer yang sama tanpa Supabase
  LOCAL_TEST_MODE: false
};
