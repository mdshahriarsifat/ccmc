document.addEventListener('DOMContentLoaded', () => {
    // Mobile navigation
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => navLinks.classList.toggle('active'));
    }

    // Team page category tabs (the dynamic directory also handles its own tabs).
    const tabBtns = document.querySelectorAll('.team-tab-btn[data-target]');
    const tabContents = document.querySelectorAll('.team-tab-content');
    if (tabBtns.length > 0) {
        tabBtns.forEach(btn => btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const target = document.getElementById(btn.getAttribute('data-target'));
            if (target) target.classList.add('active');
        }));
    }

    window.CCMCInitExecCarousel = initExecCarousel;
    initExecCarousel();
});

function initExecCarousel() {
    const track = document.getElementById('execTrack');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (!track || !prevBtn || !nextBtn) return;

    const cards = Array.from(track.querySelectorAll('.exec-card'));
    if (!cards.length) return;

    // Avoid attaching multiple handlers when homepage data arrives after DOMContentLoaded.
    if (track.dataset.carouselReady === 'true') {
        track.dispatchEvent(new Event('ccmc:refresh'));
        return;
    }
    track.dataset.carouselReady = 'true';

    let currentIndex = 0;
    const getVisibleCards = () => {
        if (window.innerWidth <= 480) return 2;
        if (window.innerWidth <= 768) return 3;
        if (window.innerWidth <= 1024) return 4;
        return 7;
    };
    let visibleCards = getVisibleCards();
    let maxIndex = Math.max(0, cards.length - visibleCards);
    let interval = null;

    const updateCarousel = () => {
        const firstCard = track.querySelector('.exec-card');
        if (!firstCard) return;
        const cardWidth = firstCard.getBoundingClientRect().width;
        const gap = 20;
        maxIndex = Math.max(0, track.querySelectorAll('.exec-card').length - visibleCards);
        currentIndex = Math.min(currentIndex, maxIndex);
        track.style.transform = `translateX(-${currentIndex * (cardWidth + gap)}px)`;
        prevBtn.style.opacity = currentIndex === 0 ? '0.45' : '1';
        nextBtn.style.opacity = currentIndex >= maxIndex ? '0.45' : '1';
    };
    const stopAuto = () => { if (interval) clearInterval(interval); interval = null; };
    const startAuto = () => {
        stopAuto();
        if (maxIndex <= 0) return;
        interval = setInterval(() => {
            currentIndex = currentIndex >= maxIndex ? 0 : currentIndex + 1;
            updateCarousel();
        }, 3500);
    };

    nextBtn.addEventListener('click', () => { if (currentIndex < maxIndex) currentIndex++; updateCarousel(); });
    prevBtn.addEventListener('click', () => { if (currentIndex > 0) currentIndex--; updateCarousel(); });
    track.parentElement.addEventListener('mouseenter', stopAuto);
    track.parentElement.addEventListener('mouseleave', startAuto);
    window.addEventListener('resize', () => { visibleCards = getVisibleCards(); updateCarousel(); });
    track.addEventListener('ccmc:refresh', () => { currentIndex = 0; visibleCards = getVisibleCards(); updateCarousel(); startAuto(); });
    updateCarousel();
    startAuto();
}
