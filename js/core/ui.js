/**
 * js/core/ui.js
 * Hub UI helpers: scroll effects, reviews carousel, mobile navigation,
 * pin-to-home modal, daily dose and language-page country tabs.
 *
 * Events, speaking-club, Wonder/Science-club, vocabulary-hover and session
 * features lived here before the ecosystem split; they now belong to COSYevents.
 */
(function() {
    'use strict';

    window.COSY = window.COSY || {};

    /* ─── GLOBAL HELPERS ────────────────────────────────────────── */
    const getDayOfYear = () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 0);
        const diff = now - start;
        const oneDay = 1000 * 60 * 60 * 24;
        return Math.floor(diff / oneDay);
    };

    /* ─── SCROLL & VISUAL EFFECTS ───────────────────────────────── */
    /* ─── SCROLL PROGRESS LINE & SIDE DOTS ─────────────────────── */
    const setupScrollProgress = () => {
        let bar = document.querySelector('.cosy-scroll-progress-bar');
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'cosy-scroll-progress-bar';
            bar.setAttribute('aria-hidden', 'true');
            const nav = document.getElementById('cosy-nav') || document.querySelector('.cosy-navbar') || document.body;
            if (nav && nav.nextSibling) {
                nav.parentNode.insertBefore(bar, nav.nextSibling);
            } else {
                document.body.prepend(bar);
            }
        }

        const updateProgress = () => {
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const docHeight = Math.max(
                document.body.scrollHeight, document.documentElement.scrollHeight,
                document.body.offsetHeight, document.documentElement.offsetHeight,
                document.body.clientHeight, document.documentElement.clientHeight
            );
            const winHeight = window.innerHeight || document.documentElement.clientHeight;
            const scrollable = docHeight - winHeight;

            if (scrollable > 0) {
                const pct = Math.min(100, Math.max(0, (scrollTop / scrollable) * 100));
                bar.style.width = pct + '%';
            } else {
                bar.style.width = '0%';
            }
        };

        window.addEventListener('scroll', updateProgress, { passive: true });
        window.addEventListener('resize', updateProgress, { passive: true });
        updateProgress();
    };

    const setupSideSectionDots = () => {
        const existingDots = document.querySelector('.cosy-side-dots');
        if (existingDots) existingDots.remove();
        document.body.classList.remove('has-section-rail');

        const main = document.querySelector('main.page, main.content-container, main, article, #main-content') || document.body;
        const candidates = main.querySelectorAll(
            'section[id], div[id].sec-block, #how, #languages, #courses, #events, #tools, #calculator, #reviews, #start'
        );
        const sections = [];
        const seen = new Set();

        const cleanLabelText = (rawText) => {
            if (!rawText) return '';
            const t = rawText.replace(/[▲▼]/g, '').replace(/\s*\d+\s*(games|sessions|words|items)\s*$/gi, '').trim();
            if (t.length > 28) {
                const shortText = t.split(/\s*[\u2014\-–:]\s*/)[0].trim();
                if (shortText && shortText.length <= 28) return shortText;
                return t.substring(0, 25) + '...';
            }
            return t;
        };

        candidates.forEach((el) => {
            const id = el.id;
            if (!id || seen.has(id)) return;
            if (el.closest('#cosy-nav, #cosy-nav-drawer, footer, header, #pin-modal, #back-to-top, .cosy-side-dots')) return;
            if (el.tagName === 'DIV' && !el.textContent.trim() && el.parentElement && el.parentElement.tagName === 'SECTION') return;
            // Hidden panels (tab views) have no position to scroll to.
            if (!el.getBoundingClientRect().height) return;

            const headerEl = el.querySelector('.sec-h2, .section-title, h2, h3, .sec-tag') || (el.matches('h2, h3') ? el : null);
            let rawTitle = headerEl ? headerEl.textContent.trim() : '';
            if (!rawTitle) {
                const cleanId = id.replace(/^[smp]-/, '').replace(/-/g, ' ').trim();
                rawTitle = cleanId.charAt(0).toUpperCase() + cleanId.slice(1);
            }

            const label = cleanLabelText(rawTitle);
            if (!label) return;

            seen.add(id);
            sections.push({ id, label, el });
        });

        // Two dots are a toggle, not a rail.
        if (sections.length < 3) return;

        const uiText = (key, fallback) => (typeof window.t === 'function' ? window.t(key) : '') || fallback;

        const scrollTo = (top) => {
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
        };

        const rail = document.createElement('nav');
        rail.className = 'cosy-side-dots';
        rail.setAttribute('aria-label', uiText('section_nav', 'Section navigation'));

        const topBtn = document.createElement('button');
        topBtn.type = 'button';
        topBtn.className = 'cosy-side-dot-top';
        topBtn.innerHTML = `
            <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 9.5V2.5M2.5 6 6 2.5 9.5 6"></path></svg>
            <span class="cosy-dot-tooltip" aria-hidden="true"></span>
        `;
        const topLabel = topBtn.querySelector('.cosy-dot-tooltip');
        const applyLabels = () => {
            const text = uiText('back_to_top', 'Back to top');
            topBtn.setAttribute('aria-label', text);
            topLabel.textContent = text;
            rail.setAttribute('aria-label', uiText('section_nav', 'Section navigation'));
        };
        applyLabels();
        document.addEventListener('cosyI18nReady', applyLabels);
        document.addEventListener('cosyLanguageChanged', applyLabels);
        topBtn.addEventListener('click', () => scrollTo(0));
        rail.appendChild(topBtn);

        const navOffset = () => {
            const nav = document.getElementById('cosy-nav') || document.querySelector('.cosy-navbar');
            return (nav ? nav.getBoundingClientRect().height : 0) + 16;
        };

        const dots = sections.map((sec) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cosy-side-dot';
            btn.dataset.targetId = sec.id;
            btn.setAttribute('aria-label', sec.label);

            const tooltip = document.createElement('span');
            tooltip.className = 'cosy-dot-tooltip';
            tooltip.setAttribute('aria-hidden', 'true');
            tooltip.textContent = sec.label;
            btn.appendChild(tooltip);

            btn.addEventListener('click', () => {
                const target = document.getElementById(sec.id);
                if (target) scrollTo(target.getBoundingClientRect().top + window.scrollY - navOffset());
            });

            rail.appendChild(btn);
            return { id: sec.id, btn, el: sec.el };
        });

        document.body.appendChild(rail);
        document.body.classList.add('has-section-rail');

        // The dot whose section has passed the upper quarter of the viewport is current.
        let queued = false;
        const updateActive = () => {
            queued = false;
            const line = window.innerHeight * 0.25;
            let current = null;
            dots.forEach((item) => {
                const rect = item.el.getBoundingClientRect();
                if (rect.height && rect.top <= line) current = item;
            });
            dots.forEach((item) => {
                const on = item === current;
                item.btn.classList.toggle('active', on);
                if (on) item.btn.setAttribute('aria-current', 'true');
                else item.btn.removeAttribute('aria-current');
            });
        };
        const queueUpdate = () => {
            if (queued) return;
            queued = true;
            window.requestAnimationFrame(updateActive);
        };
        window.addEventListener('scroll', queueUpdate, { passive: true });
        window.addEventListener('resize', queueUpdate, { passive: true });
        updateActive();
    };

    const setupHeaderShrink = () => {
        const nav = document.getElementById('cosy-nav') || document.getElementById('main-nav');
        if (!nav) return;
        if (!window.cosyHeaderShrinkSetup) {
            window.cosyHeaderShrinkSetup = true;
            window.addEventListener('scroll', () => {
                const activeNav = document.getElementById('cosy-nav') || document.getElementById('main-nav');
                if (!activeNav) return;
                if (window.scrollY > 50) activeNav.classList.add('shrunk');
                else activeNav.classList.remove('shrunk');
            });
        }
    };

    const setupBackToTop = () => {
        if (document.getElementById('back-to-top')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'back-to-top';
        btn.innerHTML = `
            <svg class="back-to-top-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 18.5V6.5M6.5 12L12 6.5 17.5 12"></path>
            </svg>
            <span class="back-to-top-text" aria-hidden="true"></span>
        `;
        document.body.appendChild(btn);

        const textEl = btn.querySelector('.back-to-top-text');

        const applyLabel = () => {
            const full = (typeof window.t === 'function' ? window.t('back_to_top') : '') || 'Back to top';
            const short = (typeof window.t === 'function' ? window.t('back_to_top_short') : '') || 'Top';
            btn.setAttribute('aria-label', full);
            btn.setAttribute('title', full);
            textEl.textContent = short;
        };
        applyLabel();
        document.addEventListener('cosyI18nReady', applyLabel);
        document.addEventListener('cosyLanguageChanged', applyLabel);

        let lastScrollTop = window.scrollY || document.documentElement.scrollTop || 0;
        const update = () => {
            const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
            const scrollingUp = scrollTop < lastScrollTop - 2;
            if (scrollTop <= 500) btn.classList.remove('visible');
            else if (scrollingUp) btn.classList.add('visible');
            lastScrollTop = scrollTop;
        };
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        update();

        btn.addEventListener('click', () => {
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        });
    };


    const setupScrollReveal = () => {
        const io = new IntersectionObserver(entries => {
            entries.forEach((e, i) => {
                if (e.isIntersecting) {
                    e.target.style.animationDelay = (i * 0.1) + 's';
                    e.target.classList.add('visible');
                    io.unobserve(e.target);
                }
            });
        }, { threshold: 0.1 });
        document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    };

    const setupReviewsCarousel = () => {
        const track = document.getElementById('reviews-track');
        const prevBtn = document.getElementById('reviews-prev');
        const nextBtn = document.getElementById('reviews-next');
        const slides = document.querySelectorAll('.review-slide');
        const status = document.getElementById('reviews-status');

        if (!track || slides.length === 0) return;

        let currentIndex = 0;
        const totalSlides = slides.length;

        const goToSlide = (index) => {
            currentIndex = (index + totalSlides) % totalSlides;
            track.style.transform = `translateX(-${currentIndex * 100}%)`;
            slides.forEach((slide, idx) => {
                const active = idx === currentIndex;
                slide.classList.toggle('active', active);
                slide.setAttribute('aria-hidden', active ? 'false' : 'true');
            });
            if (status) {
                status.textContent = uiLabel('reviews_status', 'Review {n} of {total}', {
                    n: currentIndex + 1,
                    total: totalSlides
                });
            }
        };

        goToSlide(0);

        if (prevBtn) {
            prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));
        }

        // Touch Swipe Support
        let startX = 0;
        let isSwiping = false;

        const carousel = document.getElementById('reviews-carousel');
        if (carousel) {
            carousel.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) {
                    startX = e.touches[0].clientX;
                    isSwiping = true;
                }
            }, { passive: true });

            carousel.addEventListener('touchend', (e) => {
                if (!isSwiping || e.changedTouches.length === 0) return;
                const endX = e.changedTouches[0].clientX;
                const diffX = startX - endX;

                if (Math.abs(diffX) > 40) {
                    if (diffX > 0) goToSlide(currentIndex + 1);
                    else goToSlide(currentIndex - 1);
                }
                isSwiping = false;
            }, { passive: true });
        }
    };


    /* ─── MOBILE & PWA UTILITIES ────────────────────────────────── */
    window.updateMobileNav = function() {
      const mobileNav = document.querySelector('.mobile-nav');
      if (!mobileNav) return;
      mobileNav.setAttribute('aria-label', uiLabel('quick_nav', 'Quick navigation'));

      const getNavHref = (window.COSY && typeof window.COSY.getNavHref === 'function')
          ? window.COSY.getNavHref
          : (key => (key === 'home' ? 'index.html' : key === 'courses' ? 'index.html#courses' : `https://cosylanguages.github.io/COSY${key}/`));

      const homeHref = getNavHref('home');
      const practiceHref = getNavHref('practice');
      const gamesHref = getNavHref('games');
      const eventsHref = getNavHref('events');
      const coursesHref = getNavHref('courses');

      mobileNav.innerHTML = `
        <a href="${practiceHref}" class="mobile-nav-item" id="mnav-practice"><span data-i18n="nav.practice">Practice</span></a>
        <a href="${gamesHref}" ${gamesHref.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''} class="mobile-nav-item" id="mnav-games"><span data-i18n="nav.games">Games</span></a>
        <a href="${eventsHref}" ${eventsHref.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''} class="mobile-nav-item" id="mnav-events"><span data-i18n="nav.events">Events</span></a>
        <a href="${coursesHref}" class="mobile-nav-item" id="mnav-courses"><span data-i18n="nav.courses">Courses</span></a>
        <a href="https://wa.me/330766784195?text=Hi!%20I%27d%20like%20to%20know%20more%20about%20COSYlanguages." class="mobile-nav-item" id="mnav-contact" data-contact-chooser aria-haspopup="dialog"><span data-i18n="nav.contact">Contact</span></a>
        <a href="${homeHref}" class="mobile-nav-item" id="mnav-home"><span data-i18n="nav.home">Home</span></a>`;

      const path = window.location.pathname;
      const currentFilename = path.split('/').pop() || 'index.html';
      const items = document.querySelectorAll('.mobile-nav-item');

      items.forEach(item => {
        const href = item.getAttribute('href') || '';
        const linkFilename = href.split('#')[0].split('/').pop() || 'index.html';
        let active = (currentFilename === linkFilename);

        if (currentFilename === 'index.html' || currentFilename === '/') {
            active = (item.id === 'mnav-home');
        }

        if (path.includes('/games/') || path.includes('COSYgames')) {
            active = (item.id === 'mnav-games');
        } else if (path.includes('/events/') || path.includes('COSYevents')) {
            active = (item.id === 'mnav-events');
        }

        item.classList.toggle('active', active);
      });
    };


    /* ─── PIN MODAL (Add to Home Screen) ────────────────────────── */
    window.showPinModal = function(title, desc, url) {
        const pinModal = document.getElementById('pin-modal');
        if (!pinModal) return;
        const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

        const el = id => document.getElementById(id);
        if (el('pin-title')) el('pin-title').textContent = title;
        if (el('pin-desc')) el('pin-desc').textContent = desc;
        if (el('pin-step-ios')) el('pin-step-ios').style.display = isIOS ? 'block' : 'none';
        if (el('pin-step-android')) el('pin-step-android').style.display = isIOS ? 'none' : 'block';

        window.history.replaceState({}, '', url);
        pinModal.style.display = 'flex';
        const closePin = () => { pinModal.style.display = 'none'; };
        const btn = pinModal.querySelector('button');
        if (btn) btn.onclick = closePin;
    };


    /* ─── CONTACT CHOOSER (WhatsApp or Telegram) ────────────────── */
    const CONTACT_WHATSAPP = 'https://wa.me/330766784195?text=Hi!%20I%27d%20like%20to%20know%20more%20about%20COSYlanguages.';
    const CONTACT_TELEGRAM = 'https://t.me/jamesyork';
    let contactModal = null;
    let contactTrigger = null;

    const contactScriptSrc = () => {
        if (document.currentScript && document.currentScript.src) return document.currentScript.src;
        const script = Array.from(document.scripts).find(el => /(^|\/)js\/core\/ui\.js(?:\?|$)/.test(el.src));
        return script ? script.src : '';
    };

    const ensureContactStyles = () => {
        if (document.getElementById('cosy-contact-chooser-css')) return;
        const src = contactScriptSrc();
        if (!src) return;
        const link = document.createElement('link');
        link.id = 'cosy-contact-chooser-css';
        link.rel = 'stylesheet';
        link.href = src.replace(/js\/core\/ui\.js(?:\?.*)?$/, 'css/contact-chooser.css');
        document.head.appendChild(link);
    };

    const contactText = (key, fallback) => {
        const raw = (typeof window.t === 'function' ? window.t(key) : '') || fallback;
        return String(raw).replace(/[:：]\s*$/, '').trim();
    };

    const uiLabel = (key, fallback, vars) => {
        const raw = (typeof window.t === 'function' ? window.t(key) : '') || fallback;
        return String(raw).replace(/\{(\w+)\}/g, (match, name) =>
            vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match);
    };

    const escapeContact = (value) => String(value).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));

    const ensureContactChooser = () => {
        if (contactModal) return contactModal;
        ensureContactStyles();

        contactModal = document.createElement('div');
        contactModal.className = 'cosy-contact-chooser';
        contactModal.id = 'cosy-contact-chooser';
        contactModal.hidden = true;
        contactModal.innerHTML = `
            <div class="cosy-contact-backdrop" data-contact-close></div>
            <div class="cosy-contact-dialog" role="dialog" aria-modal="true" aria-labelledby="cosy-contact-title" aria-describedby="cosy-contact-desc">
                <button type="button" class="cosy-contact-close" data-contact-close aria-label="${escapeContact(contactText('close_btn', 'Close'))}">×</button>
                <h2 id="cosy-contact-title"><span class="cosy-icon cosy-icon--inline icon-chat" aria-hidden="true"></span><span class="cosy-contact-title-text">${escapeContact(contactText('contact_title', 'Contact us'))}</span></h2>
                <p id="cosy-contact-desc">${escapeContact(contactText('final_cta_p', "Message us on WhatsApp or Telegram. Tell us which language, roughly where you are and what you'd like to achieve. We'll take it from there."))}</p>
                <div class="cosy-contact-options">
                    <a class="cosy-contact-option cosy-contact-wa" href="${CONTACT_WHATSAPP}" target="_blank" rel="noopener noreferrer"><span class="cosy-icon cosy-icon--inline icon-chat" aria-hidden="true"></span><span class="cosy-contact-option-text">${escapeContact(contactText('contact_whatsapp', 'WhatsApp'))}</span></a>
                    <a class="cosy-contact-option cosy-contact-tg" href="${CONTACT_TELEGRAM}" target="_blank" rel="noopener noreferrer"><span class="cosy-icon cosy-icon--inline icon-chat" aria-hidden="true"></span><span class="cosy-contact-option-text">${escapeContact(contactText('contact_telegram', 'Telegram'))}</span></a>
                </div>
            </div>`;
        document.body.appendChild(contactModal);

        contactModal.addEventListener('click', (e) => {
            if (e.target.closest('[data-contact-close]')) closeContactChooser();
        });

        contactModal.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;
            const focusables = contactModal.querySelectorAll('a[href], button:not([disabled])');
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });

        return contactModal;
    };

    const refreshContactLabels = () => {
        if (!contactModal) return;
        const set = (selector, key, fallback) => {
            const el = contactModal.querySelector(selector);
            if (el) el.textContent = contactText(key, fallback);
        };
        set('#cosy-contact-title .cosy-contact-title-text', 'contact_title', 'Contact us');
        set('#cosy-contact-desc', 'final_cta_p', "Message us on WhatsApp or Telegram. Tell us which language, roughly where you are and what you'd like to achieve. We'll take it from there.");
        set('.cosy-contact-wa .cosy-contact-option-text', 'contact_whatsapp', 'WhatsApp');
        set('.cosy-contact-tg .cosy-contact-option-text', 'contact_telegram', 'Telegram');
        const close = contactModal.querySelector('.cosy-contact-close');
        if (close) close.setAttribute('aria-label', contactText('close_btn', 'Close'));
    };

    const openContactChooser = (trigger) => {
        const modal = ensureContactChooser();
        refreshContactLabels();
        const mobileMenu = document.getElementById('cosy-mobile-menu');
        if (mobileMenu && mobileMenu.classList.contains('open') && window.COSY && typeof window.COSY.toggleMobileMenu === 'function') {
            window.COSY.toggleMobileMenu();
        }
        contactTrigger = trigger || null;
        const href = trigger && trigger.getAttribute ? trigger.getAttribute('href') : '';
        const waLink = modal.querySelector('.cosy-contact-wa');
        if (waLink) waLink.href = /^https:\/\/wa\.me\//.test(href || '') ? href : CONTACT_WHATSAPP;
        modal.hidden = false;
        document.body.classList.add('cosy-contact-open');
        const first = modal.querySelector('.cosy-contact-option');
        if (first) first.focus({ preventScroll: true });
    };

    const closeContactChooser = () => {
        if (!contactModal || contactModal.hidden) return;
        contactModal.hidden = true;
        document.body.classList.remove('cosy-contact-open');
        if (contactTrigger && typeof contactTrigger.focus === 'function') {
            contactTrigger.focus({ preventScroll: true });
        }
        contactTrigger = null;
    };

    const setupContactChooser = () => {
        if (window.cosyContactChooserSetup) return;
        window.cosyContactChooserSetup = true;
        ensureContactStyles();

        document.addEventListener('click', (e) => {
            if (!(e.target instanceof Element)) return;
            const trigger = e.target.closest('[data-contact-chooser], .wa-fab');
            if (!trigger) return;
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            openContactChooser(trigger);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeContactChooser();
        });

        if (window.COSY) {
            window.COSY.openContactChooser = openContactChooser;
            window.COSY.closeContactChooser = closeContactChooser;
        }
    };

    // The floating contact link sits outside the page landmarks. Give it a
    // navigation landmark so assistive tech and the region audit can place it.
    const setupFabLandmark = () => {
        if (window.cosyFabLandmarkSetup) return;
        window.cosyFabLandmarkSetup = true;
        const fab = document.querySelector('.wa-fab');
        if (!fab || fab.closest('nav')) return;
        const nav = document.createElement('nav');
        nav.className = 'wa-fab-nav';
        nav.setAttribute('aria-label', (window.t && window.t('nav_contact')) || 'Contact us');
        nav.setAttribute('data-translate-aria-label', 'nav_contact');
        fab.parentNode.insertBefore(nav, fab);
        nav.appendChild(fab);
    };

    /* ─── INITIALIZATION ────────────────────────────────────────── */
    const init = () => {
        if (window.COSY) {
            window.COSY.reinit = init;
        }

        // Activate role="button" elements with Space/Enter
        if (!window.cosyRoleButtonKeyboardHandlerSetup) {
            window.cosyRoleButtonKeyboardHandlerSetup = true;
            document.addEventListener('keydown', (e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                    const active = document.activeElement;
                    if (active && active.getAttribute('role') === 'button') {
                        e.preventDefault();
                        active.click();
                    }
                }
            });
        }

        setupScrollProgress();
        setupSideSectionDots();
        setupHeaderShrink();
        setupBackToTop();
        setupFabLandmark();
        setupContactChooser();
        setupScrollReveal();
        setupReviewsCarousel();
        if (window.COSY && window.COSY.updateNavActiveState) window.COSY.updateNavActiveState();

        // FAQ toggle + ARIA
        document.querySelectorAll('.faq-item').forEach(item => {
            const btn = item.querySelector('.faq-q');
            if (!btn) return;
            btn.setAttribute('role', 'button');
            btn.setAttribute('tabindex', '0');
            btn.setAttribute('aria-expanded', item.classList.contains('open') ? 'true' : 'false');
            btn.addEventListener('click', () => {
                const isOpen = item.classList.contains('open');
                document.querySelectorAll('.faq-item').forEach(i => {
                    i.classList.remove('open');
                    const b = i.querySelector('.faq-q');
                    if (b) b.setAttribute('aria-expanded', 'false');
                });
                if (!isOpen) {
                    item.classList.add('open');
                    btn.setAttribute('aria-expanded', 'true');
                }
            });
        });

        // Mobile bottom navigation (built once, labels via data-i18n)
        if (!document.querySelector('.mobile-nav')) {
            const nav = document.createElement('nav');
            nav.className = 'mobile-nav';
            nav.setAttribute('aria-label', uiLabel('quick_nav', 'Quick navigation'));
            document.body.appendChild(nav);
        }
        window.updateMobileNav();

        if (window.COSY && window.COSY.renderDict) window.COSY.renderDict();

        // First country tab on language pages
        const firstTab = document.querySelector('.ctab');
        if (firstTab) {
            const firstCountry = firstTab.getAttribute('data-country');
            if (firstCountry) window.showCountry(firstCountry);
        }
    };

    window.showCountry = function(code) {
        const panels = document.querySelectorAll('.country-panel');
        panels.forEach(p => p.classList.remove('show'));

        const tabs = document.querySelectorAll('.ctab');
        tabs.forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-pressed', 'false');
            const cc = t.getAttribute('data-country');
            if (cc) t.setAttribute('aria-controls', `country-${cc}`);
        });

        const targetPanel = document.getElementById(`country-${code}`);
        if (targetPanel) targetPanel.classList.add('show');

        const targetTab = document.querySelector(`.ctab[data-country="${code}"]`);
        if (targetTab) {
            targetTab.classList.add('active');
            targetTab.setAttribute('aria-pressed', 'true');
        }
    };

    /* "Notify me" forms on upcoming-language pages.
       There is no backend, so we open the visitor's mail app with a ready-made message
       instead of pretending to store the address. */
    window.captureLead = function(lang, triggerEl) {
        const trigger = triggerEl || (window.event && window.event.target) || document.activeElement;
        const container = trigger && trigger.closest
            ? (trigger.closest('.lang-card-soon') || trigger.closest('.start-strip') || trigger.parentElement)
            : null;
        const input = container ? container.querySelector('.lead-email') : null;
        const email = input ? input.value.trim() : '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            if (input) { input.focus(); input.setAttribute('aria-invalid', 'true'); }
            return;
        }
        // The card passes a language code; show the name in the reader's own
        // interface language, so a French visitor reads "français", not "French".
        let langName = lang;
        if (/^[a-z]{2,3}$/i.test(lang)) {
            try {
                langName = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'language' }).of(lang) || lang;
            } catch (e) {
                langName = lang;
            }
            langName = langName.charAt(0).toUpperCase() + langName.slice(1);
        }
        const fill = (template, fallback) => String(
            (typeof window.t === 'function' && window.t(template)) || fallback
        ).replace(/\{lang\}/g, langName).replace(/\{email\}/g, email);
        const subject = encodeURIComponent(fill('coming_notify_subject', 'Notify me when {lang} opens'));
        const body = encodeURIComponent(fill(
            'coming_notify_body',
            'Hello COSYlanguages,\n\nPlease let me know when {lang} lessons open.\nMy email: {email}\n'
        ));
        window.location.href = 'mailto:cosylanguages@gmail.com?subject=' + subject + '&body=' + body;
        const holder = container && (container.querySelector('.lead-capture') || container);
        if (holder) {
            const status = document.createElement('span');
            status.setAttribute('role', 'status');
            status.textContent = (typeof window.t === 'function' && window.t('coming_notify_status')) ||
                'Your mail app is opening. Just press send.';
            holder.innerHTML = '';
            holder.appendChild(status);
        }
    };

    /* ─── PRICE CALCULATOR ENGINE ──────────────────────────────── */
    window.calcPrice = function() {
        const langEl = document.getElementById('calc-lang');
        const typeEl = document.getElementById('calc-type');
        const durEl = document.getElementById('calc-dur');
        const packEl = document.getElementById('calc-pack');
        const curEl = document.getElementById('calc-cur');

        if (!langEl || !typeEl || !durEl || !packEl || !curEl) return;

        const lang = langEl.value || 'en';
        let type = typeEl.value || 'general';

        // Group lessons are not offered for every language (Greek currently has
        // no group track), so the option follows the language registry instead
        // of letting the calculator quote a course that cannot be booked.
        const groupOption = typeEl.querySelector('option[value="group"]');
        if (groupOption) {
            const langEntry = (window.COSY_LANGUAGES || []).find(l => l.code === lang);
            const groupAvailable = !langEntry || langEntry.groupLessons !== false;
            groupOption.hidden = !groupAvailable;
            groupOption.disabled = !groupAvailable;
            if (!groupAvailable && type === 'group') {
                type = 'general';
                typeEl.value = 'general';
            }
        }

        // Only offer the durations each course page actually lists
        // (keep in sync with "Durations offered" in courses/*.html).
        const DURATIONS_BY_COURSE = {
            general: [60, 90],
            spoken: [15, 30],
            exam: [60, 90, 120],
            travelling: [60, 90],
            professional: [60, 90],
            relocation: [60, 90],
            // Groups: Spoken groups run 60 min, other group courses 90 or 120 min
            group: [60, 90, 120]
        };
        const allowedDurations = DURATIONS_BY_COURSE[type] || [60, 90];
        Array.prototype.forEach.call(durEl.options, function (opt) {
            const ok = allowedDurations.indexOf(parseInt(opt.value, 10)) !== -1;
            opt.hidden = !ok;
            opt.disabled = !ok;
        });
        if (allowedDurations.indexOf(parseInt(durEl.value, 10)) === -1) {
            // Prefer a standard 60-min lesson when available, else the longest offered
            durEl.value = String(allowedDurations.indexOf(60) !== -1 ? 60 : allowedDurations[allowedDurations.length - 1]);
        }
        const dur = parseInt(durEl.value || '60', 10);
        const packCount = parseInt(packEl.value || '1', 10);
        const cur = curEl.value || 'EUR';

        // Base 60-min rate in EUR for standard one-to-one lessons
        let baseRate60 = 24;
        if (type === 'exam' || type === 'professional') {
            baseRate60 = 28;
        } else if (type === 'spoken') {
            baseRate60 = 22;
        } else if (type === 'group') {
            baseRate60 = 12;
        }

        // Adjust for lesson duration relative to standard 60-min base
        const durationRatio = dur / 60;
        const singleLessonBase = baseRate60 * durationRatio;

        // Discount rate for lesson packages
        let discount = 0;
        if (packCount >= 32) {
            discount = 0.15;
        } else if (packCount >= 16) {
            discount = 0.10;
        } else if (packCount >= 8) {
            discount = 0.05;
        }

        const lessonRateEUR = singleLessonBase * (1 - discount);
        const totalPriceEUR = lessonRateEUR * packCount;

        // Currency conversion factors
        const CURRENCY_MAP = {
            EUR: { symbol: '€', rate: 1.0 },
            USD: { symbol: '$', rate: 1.08 },
            RUB: { symbol: '₽', rate: 98.0 }
        };
        const FX_RATES_AS_OF = '2026-11';
        const fxDate = (() => {
            try {
                return new Intl.DateTimeFormat(document.documentElement.lang || 'en', {
                    year: 'numeric',
                    month: 'short'
                }).format(new Date(FX_RATES_AS_OF + '-01T00:00:00'));
            } catch (e) {
                return FX_RATES_AS_OF;
            }
        })();
        const fxNote = cur === 'EUR'
            ? ''
            : uiLabel('calc_fx_note', ' (rates as of {date})', { date: fxDate });

        const currObj = CURRENCY_MAP[cur] || CURRENCY_MAP.EUR;
        const totalConverted = Math.round(totalPriceEUR * currObj.rate);
        const perLessonConverted = Math.round(lessonRateEUR * currObj.rate);

        const totalEl = document.getElementById('calc-total');
        const detailEl = document.getElementById('calc-detail');
        const noteEl = document.getElementById('calc-note');
        const ctaEl = document.getElementById('calc-cta');

        if (totalEl) {
            totalEl.textContent = `${currObj.symbol}${totalConverted}`;
        }

        if (detailEl) {
            if (packCount > 1) {
                detailEl.textContent = uiLabel('calc_pack_detail', 'Pack of {count}: {price}/lesson{note}', {
                    count: packCount,
                    price: `${currObj.symbol}${perLessonConverted}`,
                    note: fxNote
                });
            } else {
                detailEl.textContent = uiLabel('calc_single_lesson', '1 single lesson ({dur} min)', { dur });
            }
        }

        if (noteEl) {
            if (discount > 0) {
                const savingsAmount = ((singleLessonBase * packCount) - totalPriceEUR) * currObj.rate;
                noteEl.textContent = '';
                const badge = document.createElement('span');
                badge.className = 'calc-save-badge';
                badge.textContent = uiLabel('calc_save_badge', 'SAVE {percent}% OFF', {
                    percent: Math.round(discount * 100)
                });
                noteEl.appendChild(badge);
                noteEl.appendChild(document.createTextNode(' ' + uiLabel(
                    'calc_save_note',
                    'Save {amount} with package pricing!',
                    { amount: `${currObj.symbol}${Math.round(savingsAmount)}` }
                )));
            } else {
                noteEl.textContent = uiLabel(
                    'calc_standard_note',
                    'Standard rate. Save 5% from 8 lessons, 10% from 16, 15% from 32.'
                );
            }
        }

        if (ctaEl) {
            const courseNames = {
                general: uiLabel('course_name_general', 'General course'),
                spoken: uiLabel('course_name_spoken', 'Spoken course'),
                exam: uiLabel('course_name_exam', 'Exam preparation'),
                travelling: uiLabel('course_name_travelling', 'Travelling course'),
                professional: uiLabel('course_name_professional', 'Professional course'),
                relocation: uiLabel('course_name_relocation', 'Relocation course'),
                group: uiLabel('course_name_group', 'Group lessons')
            };
            const cName = courseNames[type] || courseNames.general;
            let lName = lang.toUpperCase();
            try {
                const localized = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'language' }).of(lang);
                if (localized) lName = localized.charAt(0).toUpperCase() + localized.slice(1);
            } catch (e) {
                // Engines without Intl.DisplayNames keep the code.
            }

            const msg = encodeURIComponent(uiLabel(
                'calc_cta_message',
                "Hi! I'd like to book {course} lessons in {language}: {count} × {duration} minutes ({price}).",
                {
                    count: packCount,
                    duration: dur,
                    course: cName,
                    language: lName,
                    price: `${currObj.symbol}${totalConverted}`
                }
            ));
            ctaEl.href = `https://wa.me/330766784195?text=${msg}`;
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { init(); calcPrice(); });
    else { init(); calcPrice(); }

    // The calculator's output is built in JS, so it must be rebuilt when the
    // interface language lands or changes; otherwise the labels stay English.
    const refreshCalculator = () => {
        if (document.getElementById('calc-total')) calcPrice();
    };
    document.addEventListener('cosyI18nReady', refreshCalculator);
    document.addEventListener('cosyLanguageChanged', refreshCalculator);

})();
