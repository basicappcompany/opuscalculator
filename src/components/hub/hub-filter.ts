// Progressive enhancement for the hub filter: hides items and groups that do not match. With no script every item stays listed.
export function initHubFilter(noun: string): void {
  const input = document.getElementById('hub-filter') as HTMLInputElement | null;
  if (!input) return;
  const status = document.getElementById('hub-filter-status');
  const items = [...document.querySelectorAll<HTMLElement>('li[data-search]')];
  const groups = [...document.querySelectorAll<HTMLElement>('[data-group]')];
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const li of items) {
      const on = !q || (li.dataset.search ?? '').includes(q);
      li.hidden = !on;
      if (on) shown++;
    }
    for (const g of groups) g.hidden = !!q && !g.querySelector('li[data-search]:not([hidden])');
    if (status) status.textContent = q ? `${shown} ${shown === 1 ? noun : `${noun}s`} found` : '';
  });
}
