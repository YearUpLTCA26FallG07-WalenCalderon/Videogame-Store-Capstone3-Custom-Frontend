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

function animateProducts() {
    const firstCards = Array.from(document.querySelectorAll('.product-card')).slice(0, 8);
    if (firstCards.length) {
        animateFrom(firstCards, {
            from: { opacity: 0, y: 9 },
            to: { opacity: 1, y: 0, duration: 0.27, stagger: 0.035, ease: 'power2.out' }
        });
    }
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
