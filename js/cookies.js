/**
 * Cookie Consent & Google Maps Privacy Gate
 * Ensures zero Google network requests when cookies are declined or essential-only.
 */
(function () {
    'use strict';

    const CONSENT_KEY = 'dekor_potsdam_cookie_consent';
    const banner = document.getElementById('cookie-banner');
    const floatingBtn = document.getElementById('cookie-settings-btn');
    const acceptAllBtn = document.getElementById('cookie-accept-all');
    const essentialBtn = document.getElementById('cookie-essential');
    const declineAllBtn = document.getElementById('cookie-decline-all');
    const mapIframe = document.getElementById('google-map-iframe');
    const mapPlaceholder = document.getElementById('map-consent-placeholder');
    const mapConsentBtn = document.getElementById('map-consent-btn');

    function getConsent() {
        try {
            return localStorage.getItem(CONSENT_KEY);
        } catch (e) {
            return null;
        }
    }

    function setConsent(value) {
        try {
            localStorage.setItem(CONSENT_KEY, value);
        } catch (e) {
            // Ignore storage errors
        }
    }

    function applyMapConsent(consent) {
        if (!mapIframe || !mapPlaceholder) return;
        if (consent === 'all') {
            const targetSrc = mapIframe.getAttribute('data-src');
            if (targetSrc && mapIframe.getAttribute('src') !== targetSrc) {
                mapIframe.setAttribute('src', targetSrc);
            }
            mapIframe.hidden = false;
            mapIframe.style.display = 'block';
            mapPlaceholder.hidden = true;
            mapPlaceholder.style.display = 'none';
        } else {
            mapIframe.removeAttribute('src');
            mapIframe.hidden = true;
            mapIframe.style.display = 'none';
            mapPlaceholder.hidden = false;
            mapPlaceholder.style.display = 'flex';
        }
    }

    function openBanner() {
        if (banner) banner.hidden = false;
    }

    function closeBanner() {
        if (banner) banner.hidden = true;
    }

    function handleChoice(choice) {
        setConsent(choice);
        applyMapConsent(choice);
        closeBanner();
    }

    if (acceptAllBtn) acceptAllBtn.addEventListener('click', () => handleChoice('all'));
    if (essentialBtn) essentialBtn.addEventListener('click', () => handleChoice('essential'));
    if (declineAllBtn) declineAllBtn.addEventListener('click', () => handleChoice('declined'));
    if (floatingBtn) floatingBtn.addEventListener('click', openBanner);
    if (mapConsentBtn) mapConsentBtn.addEventListener('click', openBanner);

    const tabButtons = document.querySelectorAll('[data-cookie-tab]');
    const tabSettings = document.getElementById('cookie-tab-settings');
    const tabInfo = document.getElementById('cookie-tab-info');
    tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-cookie-tab');
            tabButtons.forEach((b) => b.classList.toggle('active', b === btn));
            if (tabSettings) tabSettings.hidden = target !== 'settings';
            if (tabInfo) tabInfo.hidden = target !== 'info';
        });
    });

    const saved = getConsent();
    if (!saved) {
        applyMapConsent(null);
        openBanner();
    } else {
        applyMapConsent(saved);
    }
})();

