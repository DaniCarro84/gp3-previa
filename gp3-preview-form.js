(() => {
  if (location.protocol === 'https:' && location.hostname === 'gp3.es' && !location.search.includes('gp3_preview=1')) return;
  if (location.protocol === 'https:' && location.hostname === 'www.gp3.es' && !location.search.includes('gp3_preview=1')) return;
  document.addEventListener('submit', (event) => {
    const form = event.target.closest('.wpcf7-form');
    if (!form) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    for (const field of form.querySelectorAll('[aria-required="true"], input[type="checkbox"][name^="acceptance-"]')) {
      field.required = true;
    }
    if (!form.reportValidity()) return;
    const feedback = form.querySelector('.wpcf7-response-output');
    if (!feedback) return;
    feedback.textContent = 'Vista previa. Los datos no se han enviado.';
    feedback.setAttribute('role', 'status');
    feedback.removeAttribute('aria-hidden');
    feedback.style.display = 'block';
  }, true);
})();