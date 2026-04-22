// ============================================================
// SUPABASE HELPERS
// ============================================================
async function dbGetUser(username) {
    if (!supabase) return null;
    const { data } = await supabase.from('users').select('*').eq('username', username).single();
    return data;
}

async function dbCreateUser(userData) {
    if (!supabase) return { error: 'Supabase not initialized' };
    const { data, error } = await supabase.from('users').insert([userData]).select().single();
    return { data, error };
}

async function dbUpdatePassword(username, newPassword) {
    if (!supabase) return { error: 'Supabase not initialized' };
    const { error } = await supabase.from('users').update({ password: newPassword }).eq('username', username);
    return { error };
}

async function dbGetCatatan(userId) {
    if (!supabase) return [];
    const { data } = await supabase.from('catatan_harian').select('*').eq('user_id', userId).order('tanggal', { ascending: false });
    return data || [];
}

async function dbUpsertCatatan(entry) {
    if (!supabase) return { error: 'Supabase not initialized' };
    const { error } = await supabase.from('catatan_harian').upsert([entry], { onConflict: 'user_id,tanggal' });
    return { error };
}

async function dbGetJadwal(userId) {
    if (!supabase) return '';
    const { data } = await supabase.from('jadwal_kontrol').select('jadwal_text').eq('user_id', userId).single();
    return data ? data.jadwal_text : '';
}

async function dbUpsertJadwal(userId, jadwalText) {
    if (!supabase) return { error: 'Supabase not initialized' };
    const { data: existing } = await supabase.from('jadwal_kontrol').select('id').eq('user_id', userId).single();
    if (existing) {
        const { error } = await supabase.from('jadwal_kontrol').update({ jadwal_text: jadwalText }).eq('user_id', userId);
        return { error };
    } else {
        const { error } = await supabase.from('jadwal_kontrol').insert([{ user_id: userId, jadwal_text: jadwalText }]);
        return { error };
    }
}

// ============================================================
// HELPER: USER STORAGE (localStorage fallback)
// ============================================================
function getUsers() {
    return JSON.parse(localStorage.getItem("mc_users") || "[]");
}
function saveUsers(users) {
    localStorage.setItem("mc_users", JSON.stringify(users));
}
function getCurrentUser() {
    return localStorage.getItem("mc_current_user") || "";
}
function setCurrentUser(username) {
    localStorage.setItem("mc_current_user", username);
}
function getCurrentUserId() {
    return localStorage.getItem("mc_current_user_id") || "";
}
function setCurrentUserId(id) {
    localStorage.setItem("mc_current_user_id", id);
}

// ============================================================
// BOOT
// ============================================================
if (localStorage.getItem("mc_logged_in") === "true") {
    renderDashboard();
} else {
    renderLogin();
}

// ============================================================
// RENDER: LOGIN
// ============================================================

// ============================================================
// RENDER: LOGIN
// ============================================================
function renderLogin() {
    document.getElementById("root").innerHTML = `
        <div class="auth-container">
            <div class="auth-header">
                <div class="logo-icon">🤱🏼</div>
                <h1>Mom Care</h1>
                <p>Teman setia ibu dalam masa nifas & menyusui</p>
            </div>
            <div class="auth-body">
                <div id="authMsg" class="auth-msg" style="display:none;"></div>
                <div class="input-group">
                    <label>👩 Username</label>
                    <input type="text" id="loginUsername" placeholder="Masukkan username">
                </div>
                <div class="input-group">
                    <label>🔒 Password</label>
                    <input type="password" id="loginPassword" placeholder="Masukkan password">
                </div>
                <button id="doLoginBtn" class="btn-primary">Masuk ke Beranda</button>
                <div class="auth-links">
                    <span class="link-text" id="goRegisterBtn">Belum punya akun? <strong>Daftar</strong></span>
                    <span class="link-text" id="goForgotBtn">Lupa password?</span>
                </div>
            </div>
        </div>
    `;

    document.getElementById("doLoginBtn").addEventListener("click", async () => {
        const username = document.getElementById("loginUsername").value.trim();
        const password = document.getElementById("loginPassword").value.trim();
        if (!username || !password) { showAuthMsg("Isi username dan password terlebih dahulu.", "error"); return; }

        showAuthMsg("Memeriksa akun...", "success");

        // Coba Supabase dulu, fallback ke localStorage
        let user = null;
        if (supabase) {
            user = await dbGetUser(username);
        } else {
            user = getUsers().find(u => u.username === username);
        }

        if (user && user.password === password) {
            localStorage.setItem("mc_logged_in", "true");
            setCurrentUser(username);
            setCurrentUserId(user.id || "");
            renderDashboard();
        } else {
            showAuthMsg("❌ Username atau password salah!", "error");
        }
    });

    document.getElementById("goRegisterBtn").addEventListener("click", renderRegister);
    document.getElementById("goForgotBtn").addEventListener("click", renderForgotPassword);
}

// ============================================================
// RENDER: REGISTER
// ============================================================
function renderRegister() {
    document.getElementById("root").innerHTML = `
        <div class="auth-container">
            <div class="auth-header">
                <div class="logo-icon">🌸</div>
                <h1>Daftar Akun</h1>
                <p>Buat akun baru untuk mulai memantau</p>
            </div>
            <div class="auth-body">
                <div id="authMsg" class="auth-msg" style="display:none;"></div>
                <div class="input-group">
                    <label>👩 Nama Lengkap</label>
                    <input type="text" id="regNama" placeholder="Contoh: Siti Rahayu">
                </div>
                <div class="input-group">
                    <label>🔑 Username</label>
                    <input type="text" id="regUsername" placeholder="Buat username unik">
                </div>
                <div class="input-group">
                    <label>🔒 Password</label>
                    <input type="password" id="regPassword" placeholder="Minimal 6 karakter">
                </div>
                <div class="input-group">
                    <label>🔒 Konfirmasi Password</label>
                    <input type="password" id="regConfirm" placeholder="Ulangi password">
                </div>
                <div class="input-group">
                    <label>❓ Pertanyaan Keamanan</label>
                    <select id="regQuestion">
                        <option value="Nama ibu kandung Anda?">Nama ibu kandung Anda?</option>
                        <option value="Nama hewan peliharaan pertama Anda?">Nama hewan peliharaan pertama Anda?</option>
                        <option value="Kota kelahiran Anda?">Kota kelahiran Anda?</option>
                        <option value="Nama sekolah dasar Anda?">Nama sekolah dasar Anda?</option>
                    </select>
                </div>
                <div class="input-group">
                    <label>✏️ Jawaban Keamanan</label>
                    <input type="text" id="regAnswer" placeholder="Jawaban untuk pemulihan akun">
                </div>
                <button id="doRegisterBtn" class="btn-primary">Daftar Sekarang</button>
                <div class="auth-links">
                    <span class="link-text" id="goLoginFromReg">Sudah punya akun? <strong>Masuk</strong></span>
                </div>
            </div>
        </div>
    `;

    document.getElementById("doRegisterBtn").addEventListener("click", async () => {
        const nama     = document.getElementById("regNama").value.trim();
        const username = document.getElementById("regUsername").value.trim();
        const password = document.getElementById("regPassword").value.trim();
        const confirm  = document.getElementById("regConfirm").value.trim();
        const question = document.getElementById("regQuestion").value;
        const answer   = document.getElementById("regAnswer").value.trim().toLowerCase();

        if (!nama || !username || !password || !confirm || !answer) {
            showAuthMsg("Semua kolom wajib diisi.", "error"); return;
        }
        if (password.length < 6) {
            showAuthMsg("Password minimal 6 karakter.", "error"); return;
        }
        if (password !== confirm) {
            showAuthMsg("Password dan konfirmasi tidak cocok.", "error"); return;
        }

        showAuthMsg("Mendaftarkan akun...", "success");

        if (supabase) {
            // Cek username sudah ada
            const existing = await dbGetUser(username);
            if (existing) { showAuthMsg("Username sudah digunakan, coba yang lain.", "error"); return; }

            const { data, error } = await dbCreateUser({
                nama, username, password,
                security_question: question,
                security_answer: answer
            });
            if (error) { showAuthMsg("Gagal mendaftar: " + error.message, "error"); return; }
        } else {
            // Fallback localStorage
            const users = getUsers();
            if (users.find(u => u.username === username)) {
                showAuthMsg("Username sudah digunakan, coba yang lain.", "error"); return;
            }
            users.push({ nama, username, password, question, answer });
            saveUsers(users);
        }

        showAuthMsg("✅ Akun berhasil dibuat! Silakan login.", "success");
        setTimeout(renderLogin, 1800);
    });

    document.getElementById("goLoginFromReg").addEventListener("click", renderLogin);
}

// ============================================================
// RENDER: LUPA PASSWORD
// ============================================================
function renderForgotPassword() {
    document.getElementById("root").innerHTML = `
        <div class="auth-container">
            <div class="auth-header">
                <div class="logo-icon">🔑</div>
                <h1>Lupa Password</h1>
                <p>Jawab pertanyaan keamanan untuk reset password</p>
            </div>
            <div class="auth-body">
                <div id="authMsg" class="auth-msg" style="display:none;"></div>

                <!-- STEP 1: cari akun -->
                <div id="step1">
                    <div class="input-group">
                        <label>👩 Username</label>
                        <input type="text" id="forgotUsername" placeholder="Masukkan username Anda">
                    </div>
                    <button id="findAccountBtn" class="btn-primary">Cari Akun</button>
                </div>

                <!-- STEP 2: jawab pertanyaan -->
                <div id="step2" style="display:none;">
                    <div class="security-question-box" id="questionBox"></div>
                    <div class="input-group">
                        <label>✏️ Jawaban Anda</label>
                        <input type="text" id="forgotAnswer" placeholder="Ketik jawaban keamanan">
                    </div>
                    <button id="verifyAnswerBtn" class="btn-primary">Verifikasi</button>
                </div>

                <!-- STEP 3: reset password -->
                <div id="step3" style="display:none;">
                    <div class="input-group">
                        <label>🔒 Password Baru</label>
                        <input type="password" id="newPassword" placeholder="Minimal 6 karakter">
                    </div>
                    <div class="input-group">
                        <label>🔒 Konfirmasi Password Baru</label>
                        <input type="password" id="confirmNewPassword" placeholder="Ulangi password baru">
                    </div>
                    <button id="resetPasswordBtn" class="btn-primary">Simpan Password Baru</button>
                </div>

                <div class="auth-links">
                    <span class="link-text" id="goLoginFromForgot">← Kembali ke Login</span>
                </div>
            </div>
        </div>
    `;

    let foundUsername = "";

    document.getElementById("findAccountBtn").addEventListener("click", async () => {
        const username = document.getElementById("forgotUsername").value.trim();
        let user = null;
        if (supabase) {
            user = await dbGetUser(username);
            if (user) {
                // Map DB column names
                user.question = user.security_question;
                user.answer   = user.security_answer;
            }
        } else {
            user = getUsers().find(u => u.username === username);
        }
        if (!user) { showAuthMsg("Akun tidak ditemukan.", "error"); return; }

        foundUsername = username;
        document.getElementById("questionBox").innerHTML =
            `<p>❓ <strong>${user.question}</strong></p>`;
        document.getElementById("step1").style.display = "none";
        document.getElementById("step2").style.display = "block";
        showAuthMsg("", "");
    });

    document.getElementById("verifyAnswerBtn").addEventListener("click", async () => {
        const answer = document.getElementById("forgotAnswer").value.trim().toLowerCase();
        let user = null;
        if (supabase) {
            user = await dbGetUser(foundUsername);
            if (user) user.answer = user.security_answer;
        } else {
            user = getUsers().find(u => u.username === foundUsername);
        }
        if (!user || user.answer !== answer) { showAuthMsg("Jawaban salah, coba lagi.", "error"); return; }

        document.getElementById("step2").style.display = "none";
        document.getElementById("step3").style.display = "block";
        showAuthMsg("✅ Jawaban benar! Buat password baru.", "success");
    });

    document.getElementById("resetPasswordBtn").addEventListener("click", async () => {
        const newPass     = document.getElementById("newPassword").value.trim();
        const confirmPass = document.getElementById("confirmNewPassword").value.trim();
        if (newPass.length < 6) { showAuthMsg("Password minimal 6 karakter.", "error"); return; }
        if (newPass !== confirmPass) { showAuthMsg("Password tidak cocok.", "error"); return; }

        if (supabase) {
            const { error } = await dbUpdatePassword(foundUsername, newPass);
            if (error) { showAuthMsg("Gagal reset password: " + error.message, "error"); return; }
        } else {
            const users = getUsers();
            const idx = users.findIndex(u => u.username === foundUsername);
            users[idx].password = newPass;
            saveUsers(users);
        }

        showAuthMsg("✅ Password berhasil diubah! Silakan login.", "success");
        setTimeout(renderLogin, 1800);
    });

    document.getElementById("goLoginFromForgot").addEventListener("click", renderLogin);
}

// ============================================================
// HELPER: TAMPILKAN PESAN AUTH
// ============================================================
function showAuthMsg(msg, type) {
    const el = document.getElementById("authMsg");
    if (!msg) { el.style.display = "none"; return; }
    el.textContent = msg;
    el.className = "auth-msg " + (type === "error" ? "auth-msg-error" : "auth-msg-success");
    el.style.display = "block";
}

// ============================================================
// DATA & FUNGSI UTAMA DASHBOARD
// ============================================================
let catatanList = [];
let jadwalKontrol = "";

function getUserKey(key) {
    return `mc_${getCurrentUser()}_${key}`;
}

async function loadData() {
    const userId = getCurrentUserId();
    if (supabase && userId) {
        // Load dari Supabase
        const catatan = await dbGetCatatan(userId);
        catatanList = catatan.map(c => ({
            tanggal: c.tanggal,
            perdarahan: c.perdarahan,
            nyeri: c.nyeri,
            suhu: c.suhu,
            menyusui: c.menyusui,
            mood: c.mood,
            skorMood: c.skor_mood
        }));
        jadwalKontrol = await dbGetJadwal(userId);
    } else {
        // Fallback localStorage
        const stored = localStorage.getItem(getUserKey("catatan"));
        catatanList = stored ? JSON.parse(stored) : [];
        const storedJadwal = localStorage.getItem(getUserKey("kontrol"));
        jadwalKontrol = storedJadwal || "";
    }
}

async function saveCatatan() {
    const userId = getCurrentUserId();
    if (supabase && userId) {
        // Simpan ke Supabase
        for (const c of catatanList) {
            await dbUpsertCatatan({
                user_id: userId,
                tanggal: c.tanggal,
                perdarahan: c.perdarahan,
                nyeri: c.nyeri,
                suhu: c.suhu,
                menyusui: c.menyusui,
                mood: c.mood,
                skor_mood: c.skorMood
            });
        }
    } else {
        // Fallback localStorage
        localStorage.setItem(getUserKey("catatan"), JSON.stringify(catatanList));
    }
}

async function saveJadwal() {
    const userId = getCurrentUserId();
    if (supabase && userId) {
        await dbUpsertJadwal(userId, jadwalKontrol);
    } else {
        localStorage.setItem(getUserKey("kontrol"), jadwalKontrol);
    }
}

function cekTandaBahaya(catatan) {
    let warning = [];
    if (catatan.perdarahan === "berat" || catatan.perdarahan === "sangat berat")
        warning.push("Perdarahan abnormal (lebih dari lochea normal)");
    if (catatan.suhu >= 38)
        warning.push("Demam ≥38°C (risiko infeksi)");
    if (catatan.nyeri >= 7)
        warning.push("Nyeri hebat (skala 7-10)");
    if (catatan.mood === "sangat depresi" || catatan.skorMood >= 10)
        warning.push("Skrining mood tinggi (risiko depresi postpartum)");
    if (catatan.menyusui < 4 && catatan.menyusui >= 0)
        warning.push("Frekuensi menyusui rendah (<4x/24 jam)");
    return warning;
}

// ============================================================
// RENDER: DASHBOARD
// ============================================================
async function renderDashboard() {
    await loadData();
    const users = getUsers();
    const user = users.find(u => u.username === getCurrentUser());
    const namaUser = user ? user.nama : getCurrentUser();

    document.getElementById("root").innerHTML = `
        <div class="app-container">
            <div class="header-app">
                <h2>🤱 Mom Care</h2>
                <button class="logout-btn" id="logoutBtn">Keluar</button>
            </div>
            <div class="welcome-card" id="welcomeStatus">
                <h3>Halo, ${namaUser}! 👋</h3>
                <div id="statusRingkasan">Memuat status...</div>
            </div>

            <div class="dashboard-grid">
                <!-- Catatan Harian -->
                <div class="card card-full">
                    <h3>📝 Catatan Harian Ibu</h3>
                    <div class="grid-2">
                        <div class="form-row"><label>📅 Tanggal</label><input type="date" id="tanggalInput"></div>
                        <div class="form-row"><label>🌡️ Suhu Tubuh (°C)</label><input type="number" step="0.1" id="suhu" placeholder="36.5"></div>
                    </div>
                    <div class="form-row"><label>🩸 Perdarahan Nifas</label>
                        <select id="perdarahan">
                            <option value="ringan">Ringan (lochea serosa)</option>
                            <option value="sedang">Sedang (seperti menstruasi)</option>
                            <option value="berat">Berat (ganti pembalut &lt;2 jam)</option>
                            <option value="sangat berat">Sangat Berat (gumpalan besar)</option>
                        </select>
                    </div>
                    <div class="grid-2">
                        <div class="form-row"><label>🤕 Nyeri (0-10)</label><input type="number" id="nyeri" min="0" max="10" step="1" placeholder="0-10"></div>
                        <div class="form-row"><label>🍼 Menyusui (kali/24 jam)</label><input type="number" id="menyusui" placeholder="8-12 ideal"></div>
                    </div>
                    <div class="form-row"><label>😊 Skrining Mood</label>
                        <div class="mood-options" id="moodGroup">
                            <div data-mood="0" class="mood-btn">Tidak pernah</div>
                            <div data-mood="3" class="mood-btn">Kadang-kadang</div>
                            <div data-mood="6" class="mood-btn">Sering</div>
                            <div data-mood="10" class="mood-btn">Hampir setiap saat</div>
                        </div>
                        <input type="hidden" id="moodScore" value="0">
                    </div>
                    <button id="simpanCatatanBtn">💾 Simpan Catatan Hari Ini</button>
                </div>

                <!-- Edukasi -->
                <div class="card">
                    <h3>🍼 Edukasi Perlekatan</h3>
                    <div id="eduLatch" class="reminder-item">✔️ Mulut bayi terbuka lebar, dagu menempel payudara, bibir bawah seperti ikan, areola lebih banyak di atas bibir bayi. Tidak ada bunyi 'klik'.</div>
                    <button id="randomEduBtn">📖 Tips Lainnya</button>
                </div>

                <!-- Pengingat Kontrol -->
                <div class="card">
                    <h3>📅 Pengingat Kontrol Nifas</h3>
                    <div class="form-row"><label>Jadwal kontrol</label><input type="text" id="jadwalKontrolInput" placeholder="Contoh: Selasa, 20 Mei 2025 jam 09:00"></div>
                    <button id="simpanKontrolBtn">Set Pengingat</button>
                    <div id="tampilKontrol" class="reminder-item mt-sm">📌 Jadwal: ${jadwalKontrol || "Belum diatur"}</div>
                </div>

                <!-- Grafik & Riwayat -->
                <div class="card card-full">
                    <h3>📊 Grafik & Riwayat Pemantauan</h3>
                    <div class="chart-container"><canvas id="myChart"></canvas></div>
                    <h4 class="mt-md" style="margin-bottom:8px;color:var(--text-dark);">📜 Riwayat 7 hari terakhir</h4>
                    <div class="table-wrapper">
                        <table id="riwayatTable">
                            <thead><tr><th>Tanggal</th><th>Perdarahan</th><th>Nyeri</th><th>Suhu</th><th>Menyusui</th><th>Mood</th></tr></thead>
                            <tbody><tr><td colspan="6">Memuat...</td></tr></tbody>
                        </table>
                    </div>
                </div>
            </div>
            <footer>💙 Jika ada tanda bahaya, segera hubungi bidan/dokter. Data tersimpan aman di cloud.</footer>
        </div>
    `;

    document.getElementById("logoutBtn").addEventListener("click", () => {
        localStorage.removeItem("mc_logged_in");
        localStorage.removeItem("mc_current_user");
        renderLogin();
    });

    document.querySelectorAll(".mood-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("selected"));
            btn.classList.add("selected");
            document.getElementById("moodScore").value = btn.getAttribute("data-mood");
        });
    });

    document.getElementById("simpanCatatanBtn").addEventListener("click", async () => {
        const tanggal = document.getElementById("tanggalInput").value;
        if (!tanggal) { alert("Pilih tanggal"); return; }
        const perdarahan = document.getElementById("perdarahan").value;
        const nyeri      = parseInt(document.getElementById("nyeri").value) || 0;
        const suhu       = parseFloat(document.getElementById("suhu").value) || 36.5;
        const menyusui   = parseInt(document.getElementById("menyusui").value) || 0;
        const moodScore  = parseInt(document.getElementById("moodScore").value);
        const moodLabel  = moodScore === 0 ? "Tidak pernah" : moodScore === 3 ? "Kadang-kadang" : moodScore === 6 ? "Sering" : "Sangat depresi";

        const newEntry = { tanggal, perdarahan, nyeri, suhu, menyusui, mood: moodLabel, skorMood: moodScore };
        const idx = catatanList.findIndex(c => c.tanggal === tanggal);
        if (idx !== -1) catatanList[idx] = newEntry; else catatanList.push(newEntry);
        await saveCatatan();
        alert("Catatan tersimpan!");
        refreshUI();
    });

    document.getElementById("simpanKontrolBtn").addEventListener("click", async () => {
        const jadwal = document.getElementById("jadwalKontrolInput").value.trim();
        if (jadwal) {
            jadwalKontrol = jadwal;
            await saveJadwal();
            document.getElementById("tampilKontrol").innerHTML = `📌 Jadwal: ${jadwalKontrol}`;
            alert("Pengingat kontrol disimpan");
        } else {
            alert("Isi jadwal kontrol terlebih dahulu");
        }
    });

    const eduTips = [
        "🤱 Bayi harus membuka mulut lebar seperti menguap sebelum melekat.",
        "👄 Bibir bawah bayi membuka keluar seperti ikan, dagu menempel payudara.",
        "👂 Tidak terdengar bunyi 'klik' saat menyusu, jika ada periksa pelekatan.",
        "🧸 Payudara tidak terasa nyeri saat menyusui, pastikan areola lebih banyak di atas.",
        "🕰️ Ganti posisi menyusui setiap kali untuk mencegah nyeri puting."
    ];
    document.getElementById("randomEduBtn").addEventListener("click", () => {
        const rand = Math.floor(Math.random() * eduTips.length);
        document.getElementById("eduLatch").innerHTML = `✨ ${eduTips[rand]}`;
    });

    document.getElementById("tanggalInput").value = new Date().toISOString().slice(0, 10);
    refreshUI();
}

// ============================================================
// REFRESH UI
// ============================================================
function refreshUI() {
    renderRingkasanStatus();
    renderRiwayatTable();
    renderChart();
}

function renderRingkasanStatus() {
    if (!catatanList.length) {
        document.getElementById("statusRingkasan").innerHTML = `<div class="status-badge status-safe">✨ Belum ada catatan, mulai pantau hari ini ✨</div>`;
        return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const todayData = catatanList.find(c => c.tanggal === today);
    if (!todayData) {
        document.getElementById("statusRingkasan").innerHTML = `<div class="status-badge status-safe">📝 Belum catatan hari ini. Yuk catat kondisi Ibu!</div>`;
        return;
    }
    const warnings = cekTandaBahaya(todayData);
    if (warnings.length > 0) {
        document.getElementById("statusRingkasan").innerHTML = `<div class="status-badge status-danger">⚠️ Tanda Bahaya: ${warnings.join(", ")}. Segera hubungi tenaga kesehatan!</div>`;
    } else {
        document.getElementById("statusRingkasan").innerHTML = `<div class="status-badge status-safe">✅ Kondisi aman. Pertahankan pola istirahat dan menyusui yang baik!</div>`;
    }
}

function renderRiwayatTable() {
    const tbody = document.querySelector("#riwayatTable tbody");
    const sorted = [...catatanList].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
    const last7 = sorted.slice(0, 7);
    if (!last7.length) { tbody.innerHTML = `<tr><td colspan="6">Belum ada data</td></tr>`; return; }
    tbody.innerHTML = last7.map(c => `
        <tr>
            <td>${c.tanggal}</td><td>${c.perdarahan}</td><td>${c.nyeri}/10</td>
            <td>${c.suhu}°C</td><td>${c.menyusui}x</td><td>${c.mood}</td>
        </tr>
    `).join("");
}

let chart;
function renderChart() {
    const sortedAsc = [...catatanList].sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
    const labels       = sortedAsc.map(c => c.tanggal.slice(5));
    const suhuData     = sortedAsc.map(c => c.suhu);
    const menyusuiData = sortedAsc.map(c => c.menyusui);
    const ctx = document.getElementById("myChart").getContext("2d");
    if (chart) chart.destroy();
    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [
                { label: "Suhu (°C)", data: suhuData, borderColor: "#E9A6A6", backgroundColor: "rgba(233,166,166,0.1)", tension: 0.2, fill: false, yAxisID: "y" },
                { label: "Frekuensi Menyusui (kali)", data: menyusuiData, borderColor: "#7ABFAF", backgroundColor: "rgba(122,191,175,0.1)", tension: 0.2, fill: false, yAxisID: "y1" }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { position: "top", labels: { font: { size: 9 } } } },
            scales: {
                y:  { title: { display: true, text: "Suhu °C", font: { size: 9 } }, min: 35, max: 40 },
                y1: { position: "right", title: { display: true, text: "Menyusui (kali)", font: { size: 9 } }, grid: { drawOnChartArea: false }, min: 0, max: 16 }
            }
        }
    });
}
