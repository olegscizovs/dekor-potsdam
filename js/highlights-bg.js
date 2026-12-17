/**
 * Lightweight 2D Canvas ambient gold-shimmer particle background
 * for #highlights and #about. Pauses when out of viewport.
 */
(function () {
    'use strict';

    function initShimmerCanvas(sectionId, canvasId, particleCount, maxAlpha) {
        const section = document.getElementById(sectionId);
        const canvas = document.getElementById(canvasId);
        if (!section || !canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let rafId = null;
        let isVisible = false;
        const particles = [];

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = section.clientWidth;
            height = section.clientHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function initParticles() {
            particles.length = 0;
            for (let i = 0; i < particleCount; i++) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    r: 0.8 + Math.random() * 2.2,
                    vx: (Math.random() - 0.5) * 0.25,
                    vy: -0.12 - Math.random() * 0.28,
                    alpha: 0.08 + Math.random() * maxAlpha,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }

        function draw() {
            if (!isVisible) {
                rafId = null;
                return;
            }

            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.phase += 0.015;

                if (p.y < -10) p.y = height + 10;
                if (p.x < -10) p.x = width + 10;
                if (p.x > width + 10) p.x = -10;

                const shimmer = p.alpha * (0.65 + 0.35 * Math.sin(p.phase));
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(212, 175, 55, ${shimmer.toFixed(3)})`;
                ctx.fill();
            }

            rafId = window.requestAnimationFrame(draw);
        }

        resize();
        initParticles();

        window.addEventListener('resize', resize, { passive: true });

        const observer = new IntersectionObserver(
            (entries) => {
                isVisible = entries[0].isIntersecting;
                if (isVisible && !rafId) {
                    rafId = window.requestAnimationFrame(draw);
                }
            },
            { threshold: 0.05 }
        );
        observer.observe(section);
    }

    initShimmerCanvas('highlights', 'highlights-bg-canvas', 42, 0.35);
    initShimmerCanvas('about', 'about-bg-canvas', 22, 0.20);
})();
