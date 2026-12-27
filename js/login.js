document.addEventListener('DOMContentLoaded', async () => {
  // Cek sesi lokal maupun sesi aktif di Supabase
  if (getSession()) {
    window.location.href = 'admin.html';
    return;
  }

  if (typeof sb !== 'undefined') {
    try {
      const { data: sessionData } = await sb.auth.getSession();
      if (sessionData?.session?.user) {
        const user = sessionData.session.user;
        if (rememberCheckbox.checked) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      setSession({
          id: user.id,
          username: user.email,
          nama: user.user_metadata?.nama || user.email,
          jabatan: user.user_metadata?.jabatan || 'Admin RT',
        });
        window.location.href = 'admin.html';
        return;
      }
    } catch (err) {
      console.warn('Gagal memeriksa sesi Supabase:', err);
    }
  }

  const form = document.getElementById('formLogin');
  const errorBox = document.getElementById('loginError');
  const emailInput = document.getElementById('loginUsername');
  const passwordInput = document.getElementById('loginPassword');
  const rememberCheckbox = document.getElementById('rememberMe');
  const toggleBtn = document.getElementById('toggleLoginPassword');
  const submitBtn = form.querySelector('button[type="submit"]');

  const REMEMBER_EMAIL_KEY = 'rt01_rw06_remember_email_v1';
  const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
  if (savedEmail) {
    emailInput.value = savedEmail;
    rememberCheckbox.checked = true;
  }

  const eyeOpen = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeClosed = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  toggleBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    toggleBtn.innerHTML = isHidden ? eyeClosed : eyeOpen;
    toggleBtn.setAttribute('aria-label', isHidden ? 'Sembunyikan kata sandi' : 'Lihat kata sandi');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.remove('show');

    const email = document.getElementById('loginUsername').value.trim();
    const password = passwordInput.value;

    if (typeof sb === 'undefined') {
      errorBox.textContent = 'Koneksi Supabase belum tersedia. Periksa koneksi internet Anda.';
      errorBox.classList.add('show');
      return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses...';

    try {
      const { data, error } = await sb.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data?.user) {
        errorBox.textContent = 'Email atau kata sandi salah.';
        errorBox.classList.add('show');
        return;
      }

      if (rememberCheckbox.checked) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      setSession({
        id: data.user.id,
        username: data.user.email,
        nama: data.user.user_metadata?.nama || data.user.email,
        jabatan: data.user.user_metadata?.jabatan || 'Admin RT',
      });
      window.location.href = 'admin.html';
    } catch (err) {
      errorBox.textContent = 'Terjadi kesalahan saat login. Silakan coba lagi.';
      errorBox.classList.add('show');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
});
