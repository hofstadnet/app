// 404-siden: samme toppfelt fra fellespakken som forsiden uten innlogging. Svarer ikke Konto, står reserven.
async function mount() {
  let mod;
  try { mod = await import('/konto/shell/v1/shell.js'); } catch { return; }
  if (typeof mod.mountShell !== 'function') return;
  const top = document.querySelector('[data-hn-top]');
  const reserve = [...top.childNodes];
  document.body.classList.add('no-nav');
  top.classList.remove('top');
  try { await mod.mountShell({ app: true, parts: [], search: false }); } catch { /* sjekkes under */ }
  if (!document.body.classList.contains('hn-shell')) {
    top.classList.add('top');
    top.replaceChildren(...reserve);
  }
}

mount();
