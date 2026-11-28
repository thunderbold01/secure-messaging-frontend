(function () {
    'use strict';

    if (window.location.protocol === 'http:') {
        window.location.replace('https://' + window.location.host + window.location.pathname + window.location.search);
        return;
    }

    const API = window.location.origin + '/api';
    const page = document.body.dataset.authPage;
    const key = page === 'signup' ? 'registration_enabled' : 'login_enabled';
    const disabledMessage = page === 'signup'
        ? 'A criação de contas está temporariamente desativada pelo administrador.'
        : 'O login está temporariamente desativado pelo administrador.';

    let allowed = true;

    function applyState(enabled) {
        allowed = enabled;
        const form = document.querySelector('form');
        const notice = document.getElementById('accessNotice');
        if (!form || !notice) return;

        form.querySelectorAll('input, button').forEach(function (element) {
            element.disabled = !enabled;
        });

        if (enabled) {
            notice.textContent = '';
            notice.classList.remove('show');
        } else {
            notice.textContent = disabledMessage;
            notice.classList.add('show');
        }
    }

    async function refresh(force) {
        try {
            const response = await fetch(API + '/system/auth-config/', {
                method: 'GET',
                headers: { 'Accept': 'application/json' },
                cache: 'no-store',
                credentials: 'same-origin',
            });
            if (!response.ok) return allowed;
            const data = await response.json();
            applyState(data[key] !== false);
        } catch (error) {
            return allowed;
        }
        return allowed;
    }

    window.AuthAccess = {
        refresh: refresh,
        isAllowed: function () { return allowed; },
    };

    refresh(true);
    setInterval(function () { refresh(true); }, 15000);
})();
