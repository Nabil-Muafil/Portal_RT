document.addEventListener('DOMContentLoaded', () => {
  // Jika sudah login, langsung arahkan ke halaman admin
  if (getSession()) {
    window.location.href = 'admin.html';
    return;
  }

  const form = document.getElementById('formLogin');
  const errorBox = document.getElementById('loginError');
  const passwordInput = document.getElementById('loginPassword');
  const toggleBtn = document.getElementById('toggleLoginPassword');

  const eyeOpen = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeClosed = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  toggleBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    toggleBtn.innerHTML = isHidden ? eyeClosed : eyeOpen;
    toggleBtn.setAttribute('aria-label', isHidden ? 'Sembunyikan kata sandi' : 'Lihat kata sandi');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    const admins = getAdmins();
    const matched = admins.find(
      (a) => a.username.toLowerCase() === username.toLowerCase() && a.password === password
    );

    if (!matched) {
      errorBox.classList.add('show');
      return;
    }

    errorBox.classList.remove('show');
    setSession(matched);
    window.location.href = 'admin.html';
  });
});
