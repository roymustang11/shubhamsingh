/* Mobile nav toggle with keyboard / outside-click / link-click handling. */
(function () {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    const nav = document.querySelector('.site-nav');
    if (!toggle || !links || !nav) return;

    function setOpen(open) {
        links.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(!links.classList.contains('open'));
    });

    /* Close on Escape */
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && links.classList.contains('open')) {
            setOpen(false);
            toggle.focus();
        }
    });

    /* Close when tapping outside the nav bar */
    document.addEventListener('click', (e) => {
        if (!links.classList.contains('open')) return;
        if (!nav.contains(e.target)) setOpen(false);
    });

    /* Close after picking a link */
    links.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => setOpen(false));
    });
})();

/* Highlight active nav link based on current page. */
(function () {
    const path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.nav-links a').forEach((a) => {
        const href = (a.getAttribute('href') || '').toLowerCase();
        if (href === path || (path === '' && href === 'index.html')) {
            a.classList.add('active');
        }
    });
})();
