/**
 * Highlights Slider Component
 * Provides smooth infinite circular carousel navigation for highlight feature cards.
 */

/**
 * Calculates a circular array index that safely wraps around array bounds.
 * Handles both positive increments (next slide) and negative decrements (previous slide).
 *
 * @param {number} currentIndex - The starting index in the array (0-indexed).
 * @param {number} offset - Step direction and magnitude (e.g. +1 for next, -1 for previous).
 * @param {number} totalLength - The total number of items in the array (must be > 0).
 * @returns {number} The normalized non-negative index wrapped within [0, totalLength - 1].
 *
 * @example
 * getCircularIndex(0, -1, 4); // Returns 3
 * getCircularIndex(3, 1, 4);  // Returns 0
 */
function getCircularIndex(currentIndex, offset, totalLength) {
    return (currentIndex + offset + totalLength) % totalLength;
}

/**
 * Initializes the Highlights section card slider component.
 * Selects DOM elements, attaches previous/next click listeners, and sets initial CSS active states.
 * 
 * @throws {Error} Suppresses errors gracefully if target DOM elements are missing on the active page.
 * @returns {void}
 */
function initSlider() {
    const sliderTrackElement = document.getElementById('highlights-slider');
    const previousButtonElement = document.querySelector('.slider-prev');
    const nextButtonElement = document.querySelector('.slider-next');

    if (!sliderTrackElement || !previousButtonElement || !nextButtonElement) {
        return;
    }

    const slideCards = Array.from(sliderTrackElement.children);
    const totalCardsCount = slideCards.length;
    let activeSlideIndex = 0;

    /**
     * Updates CSS positioning classes ('active', 'prev', 'next') across all slider cards.
     * Re-evaluates target slide positions based on current activeSlideIndex.
     */
    const updateSlidePositions = () => {
        const previousSlideIndex = getCircularIndex(activeSlideIndex, -1, totalCardsCount);
        const nextSlideIndex = getCircularIndex(activeSlideIndex, 1, totalCardsCount);

        slideCards.forEach((cardElement, cardIndex) => {
            cardElement.classList.remove('active', 'prev', 'next');

            if (cardIndex === activeSlideIndex) {
                cardElement.classList.add('active');
            } else if (cardIndex === previousSlideIndex) {
                cardElement.classList.add('prev');
            } else if (cardIndex === nextSlideIndex) {
                cardElement.classList.add('next');
            }
        });
    };

    nextButtonElement.addEventListener('click', () => {
        activeSlideIndex = getCircularIndex(activeSlideIndex, 1, totalCardsCount);
        updateSlidePositions();
    });

    previousButtonElement.addEventListener('click', () => {
        activeSlideIndex = getCircularIndex(activeSlideIndex, -1, totalCardsCount);
        updateSlidePositions();
    });

    // Mouse drag & touch swipe support via Pointer Events
    let dragStartX = 0;
    let isDragging = false;
    const swipeThreshold = 45;

    sliderTrackElement.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        dragStartX = e.clientX;
        isDragging = true;
        sliderTrackElement.setPointerCapture(e.pointerId);
    });

    sliderTrackElement.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - dragStartX;
        if (Math.abs(deltaX) >= swipeThreshold) {
            const step = deltaX < 0 ? 1 : -1;
            activeSlideIndex = getCircularIndex(activeSlideIndex, step, totalCardsCount);
            updateSlidePositions();
            dragStartX = e.clientX;
        }
    });

    const endDrag = () => {
        isDragging = false;
    };

    sliderTrackElement.addEventListener('pointerup', endDrag);
    sliderTrackElement.addEventListener('pointercancel', () => {
        isDragging = false;
    });

    updateSlidePositions();
}
