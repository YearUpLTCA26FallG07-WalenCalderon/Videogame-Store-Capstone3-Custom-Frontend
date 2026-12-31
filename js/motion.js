const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function animateFrom(target, keyframes) {
    if (window.gsap && !reducedMotion.matches) {
        gsap.fromTo(target, keyframes.from, { ...keyframes.to, clearProps: 'transform,opacity' });
    }
}

function animateHero() {
    animateFrom('.hero-art', {
        from: { opacity: 0.35, scale: 1.045 },
        to: { opacity: 1, scale: 1, duration: 1, ease: 'power2.out' }
    });
    animateFrom('.hero-line', {
        from: { opacity: 0, y: 16 },
        to: { opacity: 1, y: 0, duration: 0.48, stagger: 0.08, ease: 'power2.out' }
    });
}

function bindHeroMotion() {
    if (!window.gsap) return;

    const scene = document.querySelector('.hero-scene');
    const moveScene = gsap.quickSetter(scene, 'yPercent');
    let frame = 0;
    let previousOffset = 0;

    function syncScene() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            // Stay within the hero scene's 5% overscan so its top edge never shows.
            const offset = reducedMotion.matches ? 0 : Math.min(4, Math.max(0, window.scrollY * 0.015));
            if (offset !== previousOffset) {
                moveScene(offset);
                previousOffset = offset;
            }
        });
    }

    window.addEventListener('scroll', syncScene, { passive: true });
    reducedMotion.addEventListener('change', syncScene);
    syncScene();

    const callToAction = document.querySelector('.hero-cta');
    const arrow = callToAction.querySelector('span');
    callToAction.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        animateFrom(arrow, {
            from: { x: 0, y: 0 },
            to: { x: 4, y: 3, duration: 0.19, repeat: 1, yoyo: true, overwrite: 'auto', ease: 'power2.inOut' }
        });
    });
}

let catalogObserver;

function observeCatalogCards(catalog) {
    catalogObserver?.disconnect();
    if (!catalog || !window.gsap || !window.IntersectionObserver || reducedMotion.matches) return;

    catalogObserver = new IntersectionObserver((entries, observer) => {
        const entering = [];
        for (const entry of entries) {
            if (entry.isIntersecting) {
                observer.unobserve(entry.target);
                entering.push(entry.target);
            }
        }
        if (entering.length) {
            animateFrom(entering, {
                from: { opacity: 0.9, y: 4 },
                to: { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }
            });
        }
    }, { rootMargin: '0px 0px 4px' });

    const viewportBottom = document.documentElement.clientHeight;
    catalog.querySelectorAll('.product-card').forEach(card => {
        if (card.getBoundingClientRect().top >= viewportBottom) catalogObserver.observe(card);
    });
}

function openDialog(dialog) {
    if (dialog.open) return;

    dialog.showModal();
    const entry = dialog.matches('.cart-dialog') ? { x: '100%' } : { y: 12, scale: 0.98, opacity: 0 };
    animateFrom(dialog, {
        from: entry,
        to: { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.32, ease: 'power3.out' }
    });
}

function closeDialog(dialog, immediately = false) {
    if (!dialog.open) return;
    window.gsap?.killTweensOf(dialog);
    if (immediately || reducedMotion.matches || !window.gsap) {
        dialog.style.removeProperty('transform');
        dialog.style.removeProperty('opacity');
        dialog.close();
        return;
    }

    const exit = dialog.matches('.cart-dialog') ? { x: '100%' } : { y: 10, opacity: 0 };
    gsap.to(dialog, {
        ...exit, duration: 0.19, ease: 'power2.in', clearProps: 'transform,opacity',
        onComplete: () => dialog.close()
    });
}
