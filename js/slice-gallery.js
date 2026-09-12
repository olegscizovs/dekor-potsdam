/**
 * 3D Transform Slice Gallery Component
 * Handles interactive and automated 3D cube-slice rotation transitions between images.
 */

const AUTO_SLIDE_INTERVAL_MS = 3000;
const MIN_SLICES_COUNT = 3;
const SLICE_COUNT_VARIANCE = 3;
const ROTATION_ANGLE_DEG = 90;
const TRANSITION_DURATION_SEC = 0.8;
const STAGGER_DELAY_SEC = 0.1;
const SAFETY_TIMEOUT_BASE_MS = 1200;
const SAFETY_TIMEOUT_PER_SLICE_MS = 100;
const FALLBACK_FACE_BACKGROUND = '#111';

/**
 * Class representing a 3D animated slice gallery carousel.
 */
class SliceGallery {
    /**
     * Creates a SliceGallery instance.
     * 
     * @param {string} containerId - The HTML DOM ID of the container element.
     * @param {string[]} imageSources - Array of image URL strings to display in the gallery.
     */
    constructor(containerId, imageSources) {
        this.containerElement = document.getElementById(containerId);
        if (!this.containerElement || !imageSources || imageSources.length === 0) {
            return;
        }

        this.imageSources = imageSources;
        this.currentIndex = 0;
        this.isAnimating = false;
        this.timerId = null;

        this.staticImageElement = this.createStaticImage(this.imageSources[this.currentIndex]);
        this.containerElement.appendChild(this.staticImageElement);

        this.startAutoplayTimer();
        this.attachEventListeners();
    }

    /**
     * Creates and configures the base static background image DOM element.
     * 
     * @param {string} initialSource - Image source URL string.
     * @returns {HTMLImageElement} Positioned static image element.
     */
    createStaticImage(initialSource) {
        const imageElement = document.createElement('img');
        Object.assign(imageElement.style, {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            position: 'absolute',
            top: '0',
            left: '0'
        });
        imageElement.src = initialSource;
        return imageElement;
    }

    /**
     * Binds user interaction event listeners (clicks, keyboard controls, custom events).
     * Dispatches custom 'openLightbox' event when gallery container is clicked or activated.
     * 
     * @returns {void}
     */
    attachEventListeners() {
        this.containerElement.addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('openLightbox', {
                detail: { index: this.currentIndex }
            }));
        });

        this.containerElement.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                this.containerElement.click();
            }
        });

        const previousButtonElement = document.querySelector('.slice-prev');
        const nextButtonElement = document.querySelector('.slice-next');

        if (previousButtonElement) {
            previousButtonElement.addEventListener('click', () => this.navigate(-1));
        }
        if (nextButtonElement) {
            nextButtonElement.addEventListener('click', () => this.navigate(1));
        }
    }

    /**
     * Starts or resets the automatic rotation timer cycle.
     * 
     * @returns {void}
     */
    startAutoplayTimer() {
        clearInterval(this.timerId);
        this.timerId = setInterval(() => this.navigate(1), AUTO_SLIDE_INTERVAL_MS);
    }

    /**
     * Generates a randomized 3D transition layout configuration object.
     * Selects slice count, slice orientation ('vertical' | 'horizontal'), rotation axis ('rotateX' | 'rotateY'), and direction.
     * 
     * @returns {{ pieceCount: number, orientation: string, rotateAxis: string, rotationDirection: number }} Configuration object.
     */
    getRandomSliceConfiguration() {
        const animationTypes = ['verticalSlices', 'horizontalSlices', 'wholeCube'];
        const selectedType = animationTypes[Math.floor(Math.random() * animationTypes.length)];
        const pieceCount = selectedType === 'wholeCube'
            ? 1
            : MIN_SLICES_COUNT + Math.floor(Math.random() * SLICE_COUNT_VARIANCE);

        let orientation = 'vertical';
        let rotateAxis = Math.random() > 0.5 ? 'rotateX' : 'rotateY';

        if (selectedType === 'verticalSlices') {
            orientation = 'vertical';
        } else if (selectedType === 'horizontalSlices') {
            orientation = 'horizontal';
        } else {
            orientation = Math.random() > 0.5 ? 'vertical' : 'horizontal';
        }

        const rotationDirection = Math.random() > 0.5 ? 1 : -1;

        return { pieceCount, orientation, rotateAxis, rotationDirection };
    }

    /**
     * Triggers slide transition in specified direction.
     * Guards against re-triggering while an animation is currently in progress.
     * 
     * @param {number} directionStep - Transition step direction (+1 for forward, -1 for backward).
     * @returns {void}
     */
    navigate(directionStep) {
        if (this.isAnimating) return;
        this.isAnimating = true;
        this.startAutoplayTimer();

        const totalImagesCount = this.imageSources.length;
        const nextIndex = (this.currentIndex + directionStep + totalImagesCount) % totalImagesCount;
        const currentSource = this.imageSources[this.currentIndex];
        const nextSource = this.imageSources[nextIndex];

        this.staticImageElement.style.visibility = 'hidden';

        const sliceConfig = this.getRandomSliceConfiguration();

        this.animateSlices(
            sliceConfig.pieceCount,
            sliceConfig.orientation,
            sliceConfig.rotateAxis,
            sliceConfig.rotationDirection,
            currentSource,
            nextSource,
            () => {
                this.currentIndex = nextIndex;
                this.staticImageElement.src = this.imageSources[this.currentIndex];
                this.staticImageElement.style.visibility = 'visible';

                const existingSlices = this.containerElement.querySelectorAll('.slice-wrapper');
                existingSlices.forEach(sliceWrapper => sliceWrapper.remove());
                this.isAnimating = false;
            }
        );
    }

    /**
     * Dynamically builds 3D CSS slice structures and executes rotation transform animation.
     * 
     * @param {number} pieceCount - Number of slice pieces to divide container into.
     * @param {string} orientation - Slice axis direction ('vertical' or 'horizontal').
     * @param {string} rotateAxis - 3D CSS transform function name ('rotateX' or 'rotateY').
     * @param {number} direction - Rotation direction multiplier (+1 or -1).
     * @param {string} currentSource - Current active image URL string.
     * @param {string} nextSource - Next target image URL string.
     * @param {Function} onCompleteCallback - Callback executed once all slice transitions complete.
     * @returns {void}
     */
    animateSlices(pieceCount, orientation, rotateAxis, direction, currentSource, nextSource, onCompleteCallback) {
        const containerWidth = this.containerElement.offsetWidth;
        const containerHeight = this.containerElement.offsetHeight;

        const sliceWidth = orientation === 'vertical' ? containerWidth / pieceCount : containerWidth;
        const sliceHeight = orientation === 'horizontal' ? containerHeight / pieceCount : containerHeight;

        const depth = rotateAxis === 'rotateX' ? sliceHeight : sliceWidth;
        const halfDepth = depth / 2;
        const rotateDeg = direction * ROTATION_ANGLE_DEG;

        let completedCount = 0;

        for (let sliceIndex = 0; sliceIndex < pieceCount; sliceIndex++) {
            const leftOffset = orientation === 'vertical' ? sliceIndex * sliceWidth : 0;
            const topOffset = orientation === 'horizontal' ? sliceIndex * sliceHeight : 0;

            const sliceWrapper = this.createSliceWrapper({
                leftOffset,
                topOffset,
                sliceWidth,
                sliceHeight,
                halfDepth,
                sliceIndex
            });

            const innerContainer = this.createSliceInnerContainer(sliceIndex);

            const faceConfigurations = rotateAxis === 'rotateX'
                ? [
                    { rx: 0, ry: 0, faceName: 'front' },
                    { rx: 180, ry: 0, faceName: 'back' },
                    { rx: 90, ry: 0, faceName: 'top' },
                    { rx: -90, ry: 0, faceName: 'bottom' }
                ]
                : [
                    { rx: 0, ry: 0, faceName: 'front' },
                    { rx: 0, ry: 180, faceName: 'back' },
                    { rx: 0, ry: 90, faceName: 'right' },
                    { rx: 0, ry: -90, faceName: 'left' }
                ];

            const targetAngle = direction === 1 ? -ROTATION_ANGLE_DEG : ROTATION_ANGLE_DEG;

            faceConfigurations.forEach(faceConfig => {
                const faceElement = this.createSliceFace({
                    faceConfig,
                    sliceWidth,
                    sliceHeight,
                    halfDepth,
                    rotateAxis,
                    targetAngle,
                    currentSource,
                    nextSource,
                    leftOffset,
                    topOffset,
                    containerWidth,
                    containerHeight
                });
                innerContainer.appendChild(faceElement);
            });

            sliceWrapper.appendChild(innerContainer);
            this.containerElement.appendChild(sliceWrapper);

            sliceWrapper.offsetHeight; // Force layout recalculation
            sliceWrapper.style.transform = `translateZ(-${halfDepth}px) ${rotateAxis}(${rotateDeg}deg)`;

            let transitionHandled = false;
            const handleTransitionEnd = (event) => {
                if (event && event.target !== sliceWrapper) return;
                if (transitionHandled) return;
                transitionHandled = true;

                completedCount++;
                if (completedCount === pieceCount) {
                    onCompleteCallback();
                }
            };

            sliceWrapper.addEventListener('transitionend', handleTransitionEnd);
            setTimeout(handleTransitionEnd, SAFETY_TIMEOUT_BASE_MS + (sliceIndex * SAFETY_TIMEOUT_PER_SLICE_MS));
        }
    }

    /**
     * Creates 3D slice container wrapper DOM element.
     * 
     * @param {Object} params - Wrapper positioning parameters.
     * @param {number} params.leftOffset - Left position in pixels.
     * @param {number} params.topOffset - Top position in pixels.
     * @param {number} params.sliceWidth - Slice width in pixels.
     * @param {number} params.sliceHeight - Slice height in pixels.
     * @param {number} params.halfDepth - Half-depth translateZ distance in pixels.
     * @param {number} params.sliceIndex - 0-indexed slice piece number (used for stagger calculation).
     * @returns {HTMLDivElement} Configured slice wrapper element.
     */
    createSliceWrapper({ leftOffset, topOffset, sliceWidth, sliceHeight, halfDepth, sliceIndex }) {
        const wrapper = document.createElement('div');
        wrapper.className = 'slice-wrapper';
        Object.assign(wrapper.style, {
            left: `${leftOffset}px`,
            top: `${topOffset}px`,
            width: `${sliceWidth}px`,
            height: `${sliceHeight}px`,
            transform: `translateZ(-${halfDepth}px)`,
            transition: `transform ${TRANSITION_DURATION_SEC}s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${sliceIndex * STAGGER_DELAY_SEC}s`
        });
        return wrapper;
    }

    /**
     * Creates inner slice container for stagger animation delay handling.
     * 
     * @param {number} sliceIndex - 0-indexed slice piece number.
     * @returns {HTMLDivElement} Configured inner slice container element.
     */
    createSliceInnerContainer(sliceIndex) {
        const inner = document.createElement('div');
        inner.className = 'slice-inner';
        inner.style.animationDelay = `${sliceIndex * STAGGER_DELAY_SEC}s`;
        return inner;
    }

    /**
     * Creates individual 3D cube face element positioned in 3D space.
     * 
     * @param {Object} params - Face layout and texture assignment options.
     * @returns {HTMLDivElement} Configured face DOM element.
     */
    createSliceFace({ faceConfig, sliceWidth, sliceHeight, halfDepth, rotateAxis, targetAngle, currentSource, nextSource, leftOffset, topOffset, containerWidth, containerHeight }) {
        const faceElement = document.createElement('div');
        faceElement.className = 'slice-face';
        Object.assign(faceElement.style, {
            width: `${sliceWidth}px`,
            height: `${sliceHeight}px`,
            transform: `rotateX(${faceConfig.rx}deg) rotateY(${faceConfig.ry}deg) translateZ(${halfDepth}px)`
        });

        const angleToMatch = rotateAxis === 'rotateX' ? faceConfig.rx : faceConfig.ry;

        if (faceConfig.faceName === 'front') {
            faceElement.appendChild(this.createFaceImage(sliceWidth, sliceHeight, currentSource, leftOffset, topOffset, containerWidth, containerHeight));
        } else if (angleToMatch === targetAngle) {
            faceElement.appendChild(this.createFaceImage(sliceWidth, sliceHeight, nextSource, leftOffset, topOffset, containerWidth, containerHeight));
        } else {
            faceElement.style.background = FALLBACK_FACE_BACKGROUND;
        }

        return faceElement;
    }

    /**
     * Creates cropped image element representing slice segment of the full picture.
     * 
     * @param {number} sliceWidth - Width of slice segment in pixels.
     * @param {number} sliceHeight - Height of slice segment in pixels.
     * @param {string} imageSource - Target image URL string.
     * @param {number} leftOffset - Negative left offset for image alignment.
     * @param {number} topOffset - Negative top offset for image alignment.
     * @param {number} totalWidth - Total container width in pixels.
     * @param {number} totalHeight - Total container height in pixels.
     * @returns {HTMLImageElement} Cropped slice image element.
     */
    createFaceImage(sliceWidth, sliceHeight, imageSource, leftOffset, topOffset, totalWidth, totalHeight) {
        const imageElement = document.createElement('img');
        imageElement.src = imageSource;
        Object.assign(imageElement.style, {
            position: 'absolute',
            width: `${totalWidth}px`,
            height: `${totalHeight}px`,
            maxWidth: 'none',
            maxHeight: 'none',
            left: `-${leftOffset}px`,
            top: `-${topOffset}px`,
            objectFit: 'cover'
        });
        return imageElement;
    }
}

/**
 * Global initializer function for the 3D Slice Gallery.
 * Queries DOM for `.gallery-source` image tags and instantiates `SliceGallery`.
 * 
 * @returns {string[]} Array of extracted gallery image URL strings.
 */
function initSliceGallery() {
    const galleryImageElements = Array.from(document.querySelectorAll('.gallery-source'));
    const galleryImageSources = galleryImageElements.map(imageElement => imageElement.src);

    if (galleryImageSources.length > 0) {
        new SliceGallery('slice-gallery', galleryImageSources);
    }
    return galleryImageSources;
}
