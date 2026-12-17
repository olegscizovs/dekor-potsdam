/**
 * Background color-tile grid for #gallery with scroll-driven X-axis rotation
 * and "Dekor Potsdam" reveal + one-shot glow at the bottom of the section.
 */
(function () {
    'use strict';

    const section = document.getElementById('gallery');
    const grid = document.getElementById('gallery-bg-grid');
    const label = document.getElementById('gallery-bg-label');
    if (!section || !grid || !label) return;

    // Palette matching the gallery surfaces (gold, bronze, earthy plaster, teal, slate)
    const palette = [
        '#b8924a', '#d4af37', '#8c6d3b', '#5c4b37',
        '#2f5d58', '#3c6e68', '#4a4e52', '#6b665e',
        '#8f7e6a', '#a68b5b', '#3a3835', '#786248'
    ];

    const tiles = [];

    function populateGrid() {
        grid.innerHTML = '';
        tiles.length = 0;

        const isMobile = window.innerWidth <= 768;
        const cellSize = isMobile ? 40 : 50; // tile + gap
        const cols = Math.max(1, Math.ceil(grid.clientWidth / cellSize));
        const rows = Math.max(1, Math.ceil(grid.clientHeight / cellSize) + 1);
        const tileCount = cols * rows;

        for (let i = 0; i < tileCount; i++) {
            const tile = document.createElement('div');
            tile.className = 'gallery-bg-tile';
            tile.style.backgroundColor = palette[Math.floor(Math.random() * palette.length)];
            grid.appendChild(tile);

            const direction = Math.random() < 0.5 ? -1 : 1;
            const speed = 0.8 + Math.random() * 1.4;
            tiles.push({ el: tile, factor: direction * speed });
        }
    }

    populateGrid();

    let rafPending = false;
    let hasGlowed = false;

    function clamp01(val) {
        return Math.max(0, Math.min(1, val));
    }

    function updateOnScroll() {
        rafPending = false;

        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight;
        if (rect.bottom < 0 || rect.top > vh) return;

        const totalTravel = rect.height + vh;
        const progress = totalTravel > 0 ? clamp01((vh - rect.top) / totalTravel) : 0;

        for (let i = 0; i < tiles.length; i++) {
            const deg = (progress * tiles[i].factor * 540).toFixed(2);
            tiles[i].el.style.setProperty('--tile-spin', `${deg}deg`);
        }

        // Converge grid & reveal "Dekor Potsdam" in the final 25% of scroll
        const converge = clamp01((progress - 0.75) / 0.25);
        grid.style.setProperty('--bg-grid-opacity', (1 - converge * 0.85).toFixed(3));
        grid.style.setProperty('--bg-grid-shift', `${(converge * 36).toFixed(1)}px`);

        label.style.setProperty('--label-opacity', converge.toFixed(3));
        label.style.setProperty('--label-y', `${((1 - converge) * 24).toFixed(1)}px`);
        label.style.setProperty('--label-scale', (0.92 + converge * 0.08).toFixed(3));

        if (progress >= 0.94 && !hasGlowed) {
            hasGlowed = true;
            label.classList.add('is-glowing');
        } else if (progress < 0.82 && hasGlowed) {
            hasGlowed = false;
            label.classList.remove('is-glowing');
        }
    }

    function onScroll() {
        if (!rafPending) {
            rafPending = true;
            window.requestAnimationFrame(updateOnScroll);
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateOnScroll();
})();
