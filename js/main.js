/**
 * Dekor Potsdam - Main Application Logic
 * Focus: Modularity, Accessibility, and Strict DOM Handling.
 */

// Named Constants
const DEFAULT_LANGUAGE = 'de';
const STORAGE_KEY_PREFERRED_LANG = 'preferredLang';
const SCROLL_TOP_THRESHOLD_PX = 300;
const REVEAL_THRESHOLD = 0.15;
const REVEAL_ROOT_MARGIN = '0px 0px -50px 0px';
const PARALLAX_SPEED_FACTOR = 0.4;

/**
 * Evaluates whether a keyboard event corresponds to an interactive activation key (Enter or Space).
 * Used across custom button elements to provide full WCAG keyboard navigation support.
 *
 * @param {KeyboardEvent} event - The keyboard event object dispatched by the browser.
 * @returns {boolean} Returns true if the key is 'Enter' or ' ' (Space), false otherwise.
 */
function isActivationKey(event) {
    return event.key === 'Enter' || event.key === ' ';
}

/**
 * Safely reads the user's previously selected language code from browser localStorage.
 * Handles potential security or privacy exceptions (e.g. cookies/storage disabled).
 *
 * @returns {string} The stored language code ('de', 'en', 'ru') or DEFAULT_LANGUAGE ('de') fallback.
 */
function getStoredLanguage() {
    try {
        const urlLang = new URLSearchParams(window.location.search).get('lang');
        if (urlLang && typeof translations !== 'undefined' && translations[urlLang]) {
            localStorage.setItem(STORAGE_KEY_PREFERRED_LANG, urlLang);
            return urlLang;
        }
        return localStorage.getItem(STORAGE_KEY_PREFERRED_LANG) || DEFAULT_LANGUAGE;
    } catch (error) {
        console.warn('Unable to read language preference:', error);
        return DEFAULT_LANGUAGE;
    }
}

/**
 * Safely saves the user's active language choice to browser localStorage for future visits.
 * Catches storage quota exceptions or privacy restriction failures without breaking execution.
 *
 * @param {string} langCode - Two-character language code to store ('de', 'en', 'ru').
 * @returns {void}
 */
function setStoredLanguage(langCode) {
    try {
        localStorage.setItem(STORAGE_KEY_PREFERRED_LANG, langCode);
    } catch (error) {
        console.warn('Unable to save language preference to localStorage:', error);
    }
    try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', langCode);
        history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (error) {
        // Ignore if history.replaceState is restricted
    }
    syncCrossPageLanguageLinks(langCode);
}

/**
 * Appends ?lang=<langCode> to internal links between index.html and impressum.html
 * so language selection persists across navigation even on file:// or separate tabs.
 */
function syncCrossPageLanguageLinks(langCode) {
    const links = document.querySelectorAll('a[href*="index.html"], a[href*="impressum.html"]');
    links.forEach((link) => {
        const rawHref = link.getAttribute('href');
        if (!rawHref) return;
        const [pathPart, hashPart] = rawHref.split('#');
        const basePath = pathPart.split('?')[0];
        const nextHref = `${basePath}?lang=${encodeURIComponent(langCode)}${hashPart ? `#${hashPart}` : ''}`;
        link.setAttribute('href', nextHref);
    });
}

/**
 * Updates DOM text contents across all elements bearing a `data-i18n` attribute.
 * Synchronizes language dictionary mappings and updates active state classes on header language buttons.
 *
 * @param {string} langCode - Target language code ('de', 'en', 'ru').
 * @returns {void}
 * 
 * @security Strictly uses textContent to assign dictionary values to prevent XSS / HTML injection.
 */
function setLanguage(langCode) {
    if (typeof translations === 'undefined' || !translations[langCode]) {
        return;
    }

    const dictionary = translations[langCode];
    const elementsToTranslate = document.querySelectorAll('[data-i18n]');

    elementsToTranslate.forEach(element => {
        const translationKey = element.getAttribute('data-i18n');
        if (dictionary[translationKey]) {
            // SECURE EXECUTION: Strictly use textContent to neutralize potential HTML injection
            element.textContent = dictionary[translationKey];
        }
    });

    const languageButtons = document.querySelectorAll('.lang-btn');
    languageButtons.forEach(buttonElement => {
        if (buttonElement.getAttribute('data-lang') === langCode) {
            buttonElement.classList.add('active');
        } else {
            buttonElement.classList.remove('active');
        }
    });

    setStoredLanguage(langCode);
}

/**
 * Initializes Lightbox Modal Component for image gallery preview.
 * Binds click backdrop listeners, modal close buttons, previous/next controls, and custom event listeners.
 * 
 * @param {string[]} galleryImageSources - Array of image URL strings from the active gallery.
 * @returns {void}
 * 
 * @listens CustomEvent#openLightbox - Listens for 'openLightbox' custom event containing detail.index.
 * @listens KeyboardEvent#keydown - Listens for Escape (close), ArrowRight (next), ArrowLeft (previous).
 */
function initLightbox(galleryImageSources) {
    const lightboxModal = document.getElementById('lightbox-modal');
    const lightboxImage = document.getElementById('lightbox-img');
    const lightboxCloseButton = document.querySelector('.lightbox-close');
    const lightboxPreviousButton = document.querySelector('.lightbox-prev');
    const lightboxNextButton = document.querySelector('.lightbox-next');

    if (!lightboxModal || !lightboxImage || !lightboxCloseButton || !galleryImageSources || galleryImageSources.length === 0) {
        return;
    }

    let currentLightboxIndex = 0;

    const updateLightboxImage = (index) => {
        if (index < 0 || index >= galleryImageSources.length) return;
        lightboxImage.setAttribute('src', galleryImageSources[index]);
        lightboxImage.setAttribute('alt', 'Gallery Image');
    };

    const openLightbox = (index) => {
        currentLightboxIndex = index;
        updateLightboxImage(index);
        lightboxModal.removeAttribute('hidden');
        lightboxCloseButton.focus();
    };

    const closeLightbox = () => {
        lightboxModal.setAttribute('hidden', '');
        lightboxImage.setAttribute('src', '');
    };

    const nextLightboxImage = () => {
        currentLightboxIndex = (currentLightboxIndex + 1) % galleryImageSources.length;
        updateLightboxImage(currentLightboxIndex);
    };

    const prevLightboxImage = () => {
        currentLightboxIndex = (currentLightboxIndex - 1 + galleryImageSources.length) % galleryImageSources.length;
        updateLightboxImage(currentLightboxIndex);
    };

    document.addEventListener('openLightbox', (event) => {
        openLightbox(event.detail.index);
    });

    lightboxCloseButton.addEventListener('click', closeLightbox);

    if (lightboxPreviousButton) {
        lightboxPreviousButton.addEventListener('click', (event) => {
            event.stopPropagation();
            prevLightboxImage();
        });
    }

    if (lightboxNextButton) {
        lightboxNextButton.addEventListener('click', (event) => {
            event.stopPropagation();
            nextLightboxImage();
        });
    }

    lightboxModal.addEventListener('click', (event) => {
        if (event.target === lightboxModal) {
            closeLightbox();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (lightboxModal.hasAttribute('hidden')) return;

        if (event.key === 'Escape') closeLightbox();
        if (event.key === 'ArrowRight') nextLightboxImage();
        if (event.key === 'ArrowLeft') prevLightboxImage();
    });
}

/**
 * Binds click and keyboard listeners to header language buttons (DE, EN, RU).
 * 
 * @returns {void}
 */
function setupLanguageSwitcher() {
    const languageButtons = document.querySelectorAll('.lang-btn');
    languageButtons.forEach(buttonElement => {
        const handleLanguageChange = () => {
            const langCode = buttonElement.getAttribute('data-lang');
            setLanguage(langCode);
        };

        buttonElement.addEventListener('click', handleLanguageChange);
        buttonElement.addEventListener('keydown', (event) => {
            if (isActivationKey(event)) {
                event.preventDefault();
                handleLanguageChange();
            }
        });
    });
}

/**
 * Initializes mobile hamburger menu toggle functionality and ARIA accessibility states.
 * Automatically closes menu when navigation links are selected.
 * 
 * @returns {void}
 */
function setupBurgerMenu() {
    const burgerMenuButton = document.querySelector('.burger-menu');
    const mobileNavigation = document.getElementById('mobile-nav');
    const mobileNavLinks = document.querySelectorAll('.mobile-link');

    if (!burgerMenuButton || !mobileNavigation) return;

    const toggleMenu = () => {
        const isExpanded = burgerMenuButton.getAttribute('aria-expanded') === 'true';
        burgerMenuButton.setAttribute('aria-expanded', !isExpanded);
        mobileNavigation.setAttribute('aria-hidden', isExpanded ? 'true' : 'false');
        burgerMenuButton.classList.toggle('is-active');
        mobileNavigation.classList.toggle('is-open');

        document.body.style.overflow = isExpanded ? '' : 'hidden';
    };

    burgerMenuButton.addEventListener('click', toggleMenu);

    mobileNavLinks.forEach(linkElement => {
        linkElement.addEventListener('click', () => {
            if (mobileNavigation.classList.contains('is-open')) {
                toggleMenu();
            }
        });
    });
}

/**
 * Configures hero section Call-To-Action ("Entdecken Sie unsere Kunst") smooth scrolling to #about.
 * 
 * @returns {void}
 */
function setupDiscoverButton() {
    const discoverButton = document.getElementById('discover-btn');
    const aboutSection = document.getElementById('about');

    if (!discoverButton || !aboutSection) return;

    const scrollToAbout = () => {
        aboutSection.scrollIntoView({ behavior: 'smooth' });
    };

    discoverButton.addEventListener('click', scrollToAbout);
    discoverButton.addEventListener('keydown', (event) => {
        if (isActivationKey(event)) {
            event.preventDefault();
            scrollToAbout();
        }
    });
}

/**
 * Initializes floating "Back to Top" navigation button.
 * Monitors scroll position to toggle visibility class and provides smooth scroll to page top.
 * 
 * @returns {void}
 */
function setupBackToTopButton() {
    const backToTopButton = document.getElementById('back-to-top');
    if (!backToTopButton) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > SCROLL_TOP_THRESHOLD_PX) {
            backToTopButton.classList.add('visible');
        } else {
            backToTopButton.classList.remove('visible');
        }
    });

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    backToTopButton.addEventListener('click', scrollToTop);
    backToTopButton.addEventListener('keydown', (event) => {
        if (isActivationKey(event)) {
            event.preventDefault();
            scrollToTop();
        }
    });
}

/**
 * Sets up IntersectionObserver for elements with `.reveal-on-scroll` class.
 * Triggers fade-in/slide-up animations when elements enter viewport.
 * 
 * @returns {void}
 */
function setupScrollReveals() {
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    if (revealElements.length === 0) return;

    const revealOptions = {
        threshold: REVEAL_THRESHOLD,
        rootMargin: REVEAL_ROOT_MARGIN
    };

    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-revealed');
                observer.unobserve(entry.target);
            }
        });
    }, revealOptions);

    revealElements.forEach(element => {
        revealObserver.observe(element);
    });
}

/**
 * Configures parallax translation animation for hero background image.
 * Uses requestAnimationFrame throttling to prevent layout thrashing during scroll events.
 * 
 * @returns {void}
 */
function setupParallaxEffect() {
    const heroBackgroundElement = document.querySelector('.hero-bg');
    if (!heroBackgroundElement) return;

    let isAnimationTicking = false;

    window.addEventListener('scroll', () => {
        if (!isAnimationTicking) {
            window.requestAnimationFrame(() => {
                const scrolledDistance = window.pageYOffset;
                if (scrolledDistance < window.innerHeight) {
                    const translateYOffset = scrolledDistance * PARALLAX_SPEED_FACTOR;
                    heroBackgroundElement.style.transform = `translate3d(0, ${translateYOffset}px, 0)`;
                }
                isAnimationTicking = false;
            });
            isAnimationTicking = true;
        }
    });
}

/**
 * Safe initializer function for sub-components (Highlights Slider, 3D Slice Gallery, Lightbox).
 * 
 * @returns {void}
 */
function initializePageComponents() {
    if (typeof initSlider === 'function') {
        initSlider();
    }

    let galleryImageSources = [];
    if (typeof initSliceGallery === 'function') {
        galleryImageSources = initSliceGallery();
    }

    initLightbox(galleryImageSources);
}

/**
 * Main DOM Content Loaded event listener entry point.
 * Initializes all modular UI components and applies saved language preferences.
 */
document.addEventListener('DOMContentLoaded', () => {
    setupLanguageSwitcher();
    setupBurgerMenu();
    setupDiscoverButton();
    setupBackToTopButton();
    setupScrollReveals();
    setupParallaxEffect();
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    const navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const isReload = navEntry ? navEntry.type === 'reload' : false;
    if (isReload && window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    if (isReload || !window.location.hash) {
        window.scrollTo(0, 0);
    }

    initializePageComponents();

    const initialLanguage = getStoredLanguage();
    setLanguage(initialLanguage);
    syncCrossPageLanguageLinks(initialLanguage);

    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY_PREFERRED_LANG && event.newValue) {
            setLanguage(event.newValue);
            syncCrossPageLanguageLinks(event.newValue);
        }
    });

    // Trigger golden glow animation on target section when jumping via nav or CTA links
    function triggerSectionGlow(targetId) {
        const targetSection = document.getElementById(targetId);
        if (!targetSection) return;
        if (targetSection._glowTimeout) {
            window.clearTimeout(targetSection._glowTimeout);
        }
        targetSection.classList.remove('nav-glow-active');
        void targetSection.offsetWidth;
        targetSection.classList.add('nav-glow-active');
        targetSection._glowTimeout = window.setTimeout(() => {
            targetSection.classList.remove('nav-glow-active');
            targetSection._glowTimeout = null;
        }, 1550);
    }

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', () => {
            triggerSectionGlow(link.getAttribute('href').slice(1));
        });
    });

    const discoverBtn = document.getElementById('discover-btn');
    if (discoverBtn) {
        discoverBtn.addEventListener('click', () => triggerSectionGlow('about'));
    }
});
