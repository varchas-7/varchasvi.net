// Generates twinkling sparkles that continuously respawn at new random positions
window.renderSparkles = function (container, options = {}) {
    const noop = { stop() {} };
    if (!container) return noop;

    const {
        count = 45,
        minSize = 5,
        maxSize = 15,
        minDuration = 1.8,
        maxDuration = 3.6,
        maxDelay = 2.8,
        className = ''
    } = options;

    const reducedMotion = typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rand = (min, max) => min + Math.random() * (max - min);
    const frag = document.createDocumentFragment();
    const timers = new Set();
    const nodes = [];
    let active = true;

    const place = spark => {
        const size = rand(minSize, maxSize);
        spark.style.left = `${rand(2, 96).toFixed(1)}%`;
        spark.style.top = `${rand(2, 96).toFixed(1)}%`;
        spark.style.width = `${size.toFixed(1)}px`;
        spark.style.height = `${size.toFixed(1)}px`;
    };

    const schedule = (spark, delayMs) => {
        if (!active) return;
        const id = setTimeout(() => {
            timers.delete(id);
            if (!active) return;
            if (document.hidden) {
                schedule(spark, 600);
                return;
            }
            place(spark);
            spark.style.animation = 'none';
            // Force reflow so twinklePop restarts cleanly from 0%
            void spark.offsetWidth;
            const duration = rand(minDuration, maxDuration);
            spark.style.animation = `twinklePop ${duration.toFixed(2)}s ease-in-out 1 both`;
        }, delayMs);
        timers.add(id);
    };

    for (let i = 0; i < count; i++) {
        const spark = document.createElement('b');
        spark.className = className ? `spark ${className}` : 'spark';
        spark.setAttribute('aria-hidden', 'true');
        place(spark);
        frag.appendChild(spark);
        nodes.push(spark);

        if (!reducedMotion) {
            spark.style.animation = 'none';
            spark.addEventListener('animationend', () => {
                schedule(spark, rand(100, 900));
            });
            schedule(spark, rand(0, maxDelay * 1000));
        }
    }

    container.prepend(frag);

    return {
        stop() {
            active = false;
            timers.forEach(id => clearTimeout(id));
            timers.clear();
            nodes.forEach(node => node.remove());
        }
    };
};