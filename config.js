// ============================================================
// SUPABASE CONFIGURATION
// ============================================================
// Ganti dengan kredensial dari: https://app.supabase.com/project/_/settings/api

const SUPABASE_CONFIG = {
    url: 'https://komwpxogninpcbimlfdo.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtvbXdweG9nbmlucGNiaW1sZmRvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MzU0MTEsImV4cCI6MjA5MjQxMTQxMX0.o2RxRo3p0c1Ga8TWUW54NmPDhAUl4dmhnWU8DbztDK8'
};

// Inisialisasi Supabase Client
let supabase = null;

function initSupabase() {
    try {
        if (window.supabase && window.supabase.createClient) {
            supabase = window.supabase.createClient(
                SUPABASE_CONFIG.url,
                SUPABASE_CONFIG.anonKey
            );
            console.log('✅ Supabase initialized');
        } else {
            console.warn('⚠️ Supabase SDK belum tersedia, menggunakan localStorage.');
        }
    } catch (e) {
        console.error('❌ Gagal inisialisasi Supabase:', e.message);
        supabase = null;
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSupabase);
} else {
    initSupabase();
}
