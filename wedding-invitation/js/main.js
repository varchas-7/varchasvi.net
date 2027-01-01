const $ = id => document.getElementById(id);

const cover = $('cover');
const env = $('env');
const intro = $('intro');
const sparklesLayer = $('sparkles');
const main = $('main');
const langBtn = $('lang');

const reducedMotion = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const spawnSparkles = (el, opts) => (
    el && typeof window.renderSparkles === 'function'
        ? window.renderSparkles(el, opts)
        : { stop() { } }
);

// Start random sparkles on the envelope cover
const coverSparkles = spawnSparkles(cover, { count: 25 });
let introSparkles = { stop() { } };
let mainSparklesStarted = false;

function startMainSparkles() {
    if (mainSparklesStarted || !sparklesLayer) return;
    mainSparklesStarted = true;
    sparklesLayer.classList.add('show');
    spawnSparkles(sparklesLayer, {
        count: 25,
        minSize: 6,
        maxSize: 13,
        minDuration: 2.0,
        maxDuration: 3.8,
        className: 'spark-main'
    });
}

// Lock background scroll while cover / intro is visible
if (cover) {
    document.body.style.overflow = 'hidden';
}

let startAutoRotate = () => { };

function revealMain() {
    introSparkles.stop();
    if (intro) intro.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('intro-active');
    document.body.style.overflow = '';
    if (main) {
        main.inert = false;
        scrollTo(0, 0);
        main.focus({ preventScroll: true });
    }
    startMainSparkles();
    startAutoRotate();
}

// Register envelope handler first so nothing below can block opening
if (env) {
    env.addEventListener('click', () => {
        if (env.classList.contains('open')) return;
        env.classList.add('open');

        if (!intro) {
            setTimeout(() => {
                if (cover) {
                    cover.classList.add('gone');
                    cover.inert = true;
                }
                setTimeout(() => coverSparkles.stop(), reducedMotion ? 0 : 1300);
                revealMain();
            }, reducedMotion ? 100 : 3100);
            return;
        }

        document.body.classList.add('intro-active');

        if (reducedMotion) {
            setTimeout(() => {
                if (cover) {
                    cover.classList.add('gone');
                    cover.inert = true;
                }
                coverSparkles.stop();
                introSparkles = spawnSparkles(intro, { count: 25 });
                intro.classList.add('show');
                intro.setAttribute('aria-hidden', 'false');
            }, 100);

            setTimeout(() => {
                intro.classList.add('fade-out');
                revealMain();
            }, 2600);
            return;
        }

        setTimeout(() => {
            introSparkles = spawnSparkles(intro, { count: 25 });
            intro.classList.add('show');
            intro.setAttribute('aria-hidden', 'false');
            if (cover) {
                cover.classList.add('gone');
                cover.inert = true;
            }
            setTimeout(() => coverSparkles.stop(), 1300);
        }, 3100);

        setTimeout(() => {
            intro.classList.add('fade-out');
            startMainSparkles();
        }, 8550);

        setTimeout(revealMain, 9850);
    });
}
/* here ---------------------------------------------------------------*/
// Celebrations Side-by-Side Rotatable Carousel
const carousel = $('ev-carousel');
const viewport = $('ev-viewport');
const prevBtn = $('ev-prev');
const nextBtn = $('ev-next');
const cards = carousel ? [...carousel.querySelectorAll('.ev')] : [];
const dots = carousel ? [...carousel.querySelectorAll('.ev-dot')] : [];

if (carousel && viewport && prevBtn && nextBtn && cards.length > 0) {
    const totalCards = cards.length;
    let activeIndex = 0;
    let autoTimer = null;
    let userInteracted = false;

    const applyPositions = (newIndex, dir = 1) => {
        const oldIndex = activeIndex;
        activeIndex = (newIndex + totalCards) % totalCards;

        cards.forEach((card, i) => {
            const link = card.querySelector('a');
            let pos;
            let zIndex;

            if (i === activeIndex) {
                pos = 'active';
                zIndex = 3;
            } else if (i === (activeIndex + 1) % totalCards) {
                pos = 'next';
                zIndex = (i === oldIndex || dir === -1) ? 2 : 1;
            } else {
                pos = 'prev';
                zIndex = (i === oldIndex || dir === 1) ? 2 : 1;
            }

            card.dataset.pos = pos;
            card.style.zIndex = zIndex;
            card.setAttribute('aria-current', pos === 'active' ? 'true' : 'false');
            if (link) link.tabIndex = pos === 'active' ? 0 : -1;
        });

        dots.forEach((dot, i) => {
            const isActive = i === activeIndex;
            dot.classList.toggle('is-active', isActive);
            dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
    };

    const rotate = delta => {
        applyPositions(activeIndex + delta, delta >= 0 ? 1 : -1);
    };

    const goTo = targetIndex => {
        if (targetIndex === activeIndex) return;
        const forwardDist = (targetIndex - activeIndex + totalCards) % totalCards;
        const dir = forwardDist === 1 ? 1 : -1;
        applyPositions(targetIndex, dir);
    };

    const stopAutoRotate = () => {
        userInteracted = true;
        if (autoTimer) {
            clearInterval(autoTimer);
            autoTimer = null;
        }
    };

    startAutoRotate = () => {
        if (userInteracted || reducedMotion || autoTimer) return;
        autoTimer = setInterval(() => {
            if (document.hidden || userInteracted) return;
            rotate(1);
        }, 4500);
    };

    applyPositions(activeIndex, 1);

    prevBtn.addEventListener('click', () => {
        stopAutoRotate();
        rotate(-1);
    });

    nextBtn.addEventListener('click', () => {
        stopAutoRotate();
        rotate(1);
    });

    dots.forEach((dot, i) => {
        dot.addEventListener('click', () => {
            stopAutoRotate();
            goTo(i);
        });
    });

    cards.forEach((card, i) => {
        card.addEventListener('click', e => {
            stopAutoRotate();
            if (card.dataset.pos !== 'active') {
                e.preventDefault();
                goTo(i);
            }
        });
    });

    carousel.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stopAutoRotate();
            rotate(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stopAutoRotate();
            rotate(1);
        }
    });

    let startX = 0;
    let startY = 0;
    let isDragging = false;
    let didDrag = false;
    let suppressClick = false;

    viewport.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startX = e.clientX;
        startY = e.clientY;
        isDragging = true;
        didDrag = false;
    });

    window.addEventListener('pointermove', e => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!didDrag && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
            didDrag = true;
            stopAutoRotate();
        }
    });

    window.addEventListener('pointerup', e => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        isDragging = false;

        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
            suppressClick = true;
            stopAutoRotate();
            rotate(dx < 0 ? 1 : -1);
            setTimeout(() => {
                suppressClick = false;
            }, 350);
        }
    });

    window.addEventListener('pointercancel', () => {
        isDragging = false;
        didDrag = false;
    });

    viewport.addEventListener('click', e => {
        if (suppressClick) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);
}
/* here ---------------------------------------------------------------*/

// Live Wedding Countdown (reads data-target from #countdown)
const countdownEl = $('countdown');
const cdDays = $('cd-days');
const cdHours = $('cd-hours');
const cdMinutes = $('cd-minutes');
const cdSeconds = $('cd-seconds');
const countdownDone = $('countdown-done');

if (countdownEl && cdDays && cdHours && cdMinutes && cdSeconds) {
    const targetMs = Date.parse(countdownEl.dataset.target);
    let countdownTimer = null;

    if (!Number.isNaN(targetMs)) {
        const pad = n => String(n).padStart(2, '0');

        const updateCountdown = () => {
            const diff = targetMs - Date.now();

            if (diff <= 0) {
                cdDays.textContent = '00';
                cdHours.textContent = '00';
                cdMinutes.textContent = '00';
                cdSeconds.textContent = '00';
                if (countdownDone) countdownDone.hidden = false;
                if (countdownTimer) {
                    clearInterval(countdownTimer);
                    countdownTimer = null;
                }
                return false;
            }

            const totalSeconds = Math.floor(diff / 1000);
            const days = Math.floor(totalSeconds / 86400);
            const hours = Math.floor((totalSeconds % 86400) / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;

            cdDays.textContent = pad(days);
            cdHours.textContent = pad(hours);
            cdMinutes.textContent = pad(minutes);
            cdSeconds.textContent = pad(seconds);
            return true;
        };

        if (updateCountdown()) {
            countdownTimer = setInterval(updateCountdown, 1000);

            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && countdownTimer) updateCountdown();
            });
        }
    }
}

// Bilingual toggle (English / Kannada)
const i18nNodes = [...document.querySelectorAll('[data-i18n]')];

if (langBtn) {
    langBtn.addEventListener('click', () => {
        const lang = document.documentElement.lang === 'kn' ? 'en' : 'kn';
        const copy = window.TRANSLATIONS && window.TRANSLATIONS[lang];
        if (!copy) return;

        document.documentElement.lang = lang;
        i18nNodes.forEach(node => {
            const key = node.dataset.i18n;
            if (copy[key]) node.textContent = copy[key];
        });
        langBtn.textContent = lang === 'kn' ? 'English' : 'ಕನ್ನಡ';
    });
}

// Background Music
const bgMusic = $('bg-music');
const musicToggle = $('music-toggle');

if (bgMusic && musicToggle) {
    let userMuted = false;

    const updateMusicUI = isPlaying => {
        musicToggle.setAttribute('aria-pressed', String(isPlaying));
        musicToggle.setAttribute('aria-label', isPlaying ? 'Pause background music' : 'Play background music');
        musicToggle.innerHTML = `<span aria-hidden="true">${isPlaying ? '🔊' : '🔇'}</span>`;
    };

    const tryPlayMusic = () => {
        if (userMuted || !bgMusic.paused) return;
        bgMusic.play()
            .then(() => {
                updateMusicUI(true);
                removeUnlockListeners();
            })
            .catch(() => {
                // Autoplay blocked by browser; will start on first user interaction
                updateMusicUI(false);

                bgMusic.play()
                    .then(() => {
                        updateMusicUI(true);
                        removeUnlockListeners();
                    })
                    .catch(err => {
                        console.error('Audio playback failed:', err.name, err.message);
                        updateMusicUI(false);
                    });
            });
    };

    const removeUnlockListeners = () => {
        document.removeEventListener('click', tryPlayMusic);
        document.removeEventListener('touchstart', tryPlayMusic);
        document.removeEventListener('keydown', tryPlayMusic);
    };

    // Attempt autoplay on page load
    tryPlayMusic();
    // bgMusic.volume = 0.1;

    // Fallback: start on the very first interaction (e.g. tapping the envelope)
    document.addEventListener('click', tryPlayMusic);
    document.addEventListener('touchstart', tryPlayMusic, { passive: true });
    document.addEventListener('keydown', tryPlayMusic);

    musicToggle.addEventListener('click', e => {
        e.stopPropagation();
        if (bgMusic.paused) {
            userMuted = false;
            tryPlayMusic();
            // bgMusic.volume = 0.1;
        } else {
            userMuted = true;
            bgMusic.pause();
            updateMusicUI(false);
        }
    });
}