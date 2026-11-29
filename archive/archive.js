/* ============================================================
   CineChord Archive - Main JavaScript
   Version: 6.9 - SYNCED WITH ADMIN PANEL ORDER (sortOrder)
   ============================================================ */

(function() {
    'use strict';

    /* ============================================================
       1. CONFIGURATION & CONSTANTS
       ============================================================ */

    const CONFIG = {
        BACKEND_URL: 'https://cinechord-admin-production.up.railway.app',
        UPLOADS_URL: 'https://cinechord-admin-production.up.railway.app/uploads/',
        PAGE_LOAD_DELAY: 100,
        NAVIGATION_DELAY: 600,
        FALLBACK_DELAY: 1600,
        INACTIVITY_DELAY: 3000 // 3 saniyə
    };

    const API_URLS = {
        ARCHIVE: `${CONFIG.BACKEND_URL}/api/archive`
    };

    // Dynamic category translation - uses window.translations
    function getCategoryDisplay(category) {
        category = category || '';

        if (!window.translations || !window.translations[window.currentLang]) {
            const fallbackMap = {
                'FILM': 'FILM',
                'COMMERCIAL': 'COMMERCIAL',
                'CLIP': 'CLIP',
                'MUSIC_VIDEO': 'MUSIC VIDEO',
                'DOCUMENTARY': 'DOCUMENTARY',
                'SOCIAL': 'SOCIAL'
            };
            return fallbackMap[category] || category;
        }

        const t = window.translations[window.currentLang];
        const categoryKey = 'category_' + category.toLowerCase();
        return t[categoryKey] || category;
    }

    /* ============================================================
       2. DOM ELEMENT REFERENCES
       ============================================================ */

    const pageTransition = document.querySelector('.page-transition');

    const elements = {
        centerLogo: document.querySelector('.center-logo'),
        tableBody: document.querySelector('.archive-table tbody'),
        // Video Modal
        previewContainer: document.getElementById('previewContainer'),
        previewVideo: document.getElementById('previewVideo'),
        previewTitleEl: document.getElementById('previewTitle'),
        closePreview: document.getElementById('closePreview'),
        modalPlayContainer: document.getElementById('modalPlayBtnContainer'),
        progressBarContainer: document.getElementById('progressBarContainer'),
        progressPlayed: document.getElementById('progressPlayed'),
        currentTimeEl: document.getElementById('currentTime'),
        durationTimeEl: document.getElementById('durationTime'),
        volumeSlider: document.getElementById('volumeSlider'),
        rewindBtn: document.getElementById('rewindBtn'),
        forwardBtn: document.getElementById('forwardBtn'),
        speedBtn: document.getElementById('speedBtn'),
        playPauseBtn: document.getElementById('playPauseBtn'),
        playIcon: document.getElementById('playIcon'),
        pauseIcon: document.getElementById('pauseIcon'),
        fullscreenBtn: document.getElementById('fullscreenBtn')
    };

    /* ============================================================
       3. STATE VARIABLES
       ============================================================ */

    let activityTimeout = null;
    let archiveData = [];
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

    // 'default' = backend-dən gələn sıra (admin paneldəki sortOrder ilə eyni)
    let currentSort = 'default';

    function sortArchiveData(sortType) {
        currentSort = sortType;

        // 'default' halında backend sırası olduğu kimi saxlanılır
        const sortedData = [...archiveData];

        switch (sortType) {

            case 'default':
                // Backend artıq sortOrder, id üzrə sıralayıb
                break;

            case 'newest-added':
                sortedData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;

            case 'oldest-added':
                sortedData.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                break;

            case 'name-az':
                sortedData.sort((a, b) =>
                    (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' })
                );
                break;

            case 'name-za':
                sortedData.sort((a, b) =>
                    (b.title || '').localeCompare(a.title || '', undefined, { sensitivity: 'base' })
                );
                break;

            case 'year-newest':
                sortedData.sort((a, b) =>
                    (Number(b.productionYear) || 0) - (Number(a.productionYear) || 0)
                );
                break;

            case 'year-oldest':
                sortedData.sort((a, b) =>
                    (Number(a.productionYear) || 0) - (Number(b.productionYear) || 0)
                );
                break;
        }

        renderArchiveTable(sortedData);
    }

    // Global translations object
    window.translations = null;
    window.currentLang = 'en';

    /* ============================================================
       4. PAGE TRANSITION SYSTEM
       ============================================================ */

    function initPageTransition() {
        if (!pageTransition) return;

        setTimeout(() => {
            pageTransition.classList.add('page-loaded');
        }, CONFIG.PAGE_LOAD_DELAY);
    }

    function navigateWithTransition(href) {
        if (!href) return;

        if (href.startsWith('mailto') || href.startsWith('tel')) {
            window.location.href = href;
            return;
        }

        if (pageTransition) {
            pageTransition.classList.remove('page-loaded');
        }

        setTimeout(() => {
            window.location.href = href;
        }, CONFIG.NAVIGATION_DELAY);

        setTimeout(() => {
            if (!document.hidden) {
                window.location.href = href;
            }
        }, CONFIG.FALLBACK_DELAY);
    }

    /* ============================================================
       5. LOGO CLICK
       ============================================================ */

    function initLogoClick() {
        const logo = document.querySelector('.center-logo');

        if (!logo) {
            console.warn('Logo element tapılmadı!');
            return;
        }

        logo.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();

            const href = this.getAttribute('href');

            if (!href) {
                navigateWithTransition('../');
                return;
            }

            navigateWithTransition(href);
        });

        logo.addEventListener('touchend', function(e) {
            e.preventDefault();
            const href = this.getAttribute('href') || '../';
            navigateWithTransition(href);
        }, { passive: false });
    }

    /* ============================================================
       6. TRANSLATION SYSTEM
       ============================================================ */

    async function loadTranslations() {
        try {
            const response = await fetch('../lang/translation.json');
            if (!response.ok) throw new Error('Translation file not found');
            window.translations = await response.json();
            return window.translations;
        } catch (error) {
            console.error('❌ Error loading translations:', error);
            window.translations = {
                "en": {
                    "menu": "MENU",
                    "close": "CLOSE",
                    "home": "HOME",
                    "work": "WORK",
                    "service": "SERVICE",
                    "archive": "ARCHIVE",
                    "about": "ABOUT",
                    "contact": "CONTACT",
                    "archive_title": "ARCHIVE",
                    "play": "PLAY",
                    "address": "ADDRESS",
                    "get_in_touch": "GET IN TOUCH",
                    "follow_us": "FOLLOW US",
                    "category_film": "FILM",
                    "category_commercial": "COMMERCIAL",
                    "category_clip": "CLIP",
                    "category_music_video": "MUSIC VIDEO",
                    "category_documentary": "DOCUMENTARY",
                    "category_social": "SOCIAL",
                    "archive_subtitle_1": "EXPLORE MORE",
                    "archive_subtitle_2": "CONTACT"
                },
                "az": {
                    "menu": "MENYU",
                    "close": "BAĞLA",
                    "home": "ANA SƏHİFƏ",
                    "work": "İŞLƏR",
                    "service": "XİDMƏTLƏR",
                    "archive": "ARXİV",
                    "about": "HAQQIMIZDA",
                    "contact": "ƏLAQƏ",
                    "archive_title": "ARXİV",
                    "play": "BAŞLAT",
                    "address": "ÜNVAN",
                    "get_in_touch": "ƏLAQƏ SAXLAYIN",
                    "follow_us": "BİZİ İZLƏYİN",
                    "category_film": "FİLM",
                    "category_commercial": "REKLAM",
                    "category_clip": "KLİP",
                    "category_music_video": "MUSİQİ VİDEOSU",
                    "category_documentary": "SƏNƏDLİ",
                    "category_social": "SOSIAL",
                    "archive_subtitle_1": "DAHA ÇOXUNU KƏŞF ET",
                    "archive_subtitle_2": "ƏLAQƏ"
                }
            };
            return window.translations;
        }
    }

    function applyTranslations(lang) {
        if (!window.translations || !window.translations[lang]) {
            console.warn('Translations not available for:', lang);
            return;
        }

        const t = window.translations[lang];
        window.currentLang = lang;

        // Hamburger Menu Text
        const hamburgerTextEl = document.querySelector('.hamburger-text');
        if (hamburgerTextEl) {
            const hamburgerBtn = document.getElementById('hamburgerBtn');
            const isMenuOpen = hamburgerBtn && hamburgerBtn.classList.contains('active');
            hamburgerTextEl.textContent = isMenuOpen ? t.close : t.menu;
        }

        // Archive Title
        const archiveTitle = document.querySelector('.archive-title');
        if (archiveTitle) {
            const key = archiveTitle.getAttribute('data-key');
            if (key && t[key]) {
                archiveTitle.textContent = t[key];
            }
        }

        // Play Button
        const playTexts = document.querySelectorAll('.play-text');
        playTexts.forEach(el => {
            if (t.play) {
                el.textContent = t.play;
                el.setAttribute('data-text', t.play);
            }
        });

        // Footer Labels
        const footerLabels = document.querySelectorAll('.footer-label');
        footerLabels.forEach(label => {
            const key = label.getAttribute('data-key');
            if (key && t[key]) {
                label.textContent = t[key];
            }
        });

        // Table Headers
        const tableHeaders = document.querySelectorAll('.archive-table th[data-key]');
        tableHeaders.forEach(header => {
            const key = header.getAttribute('data-key');
            if (key && t[key]) {
                header.textContent = t[key];
            }
        });

        // Video Words
        const videoWords = document.querySelectorAll('.video-word[data-key]');
        videoWords.forEach(word => {
            const key = word.getAttribute('data-key');
            if (key && t[key]) {
                word.textContent = t[key];
            }
        });

        // Archive Subtitle
        const archiveSubtitle = document.querySelector('.archive-subtitle');
        if (archiveSubtitle) {
            const fullFilmSpan = archiveSubtitle.querySelector('span[data-key="archive_subtitle_1"]');
            const shootMessageLink = archiveSubtitle.querySelector('a[data-key="archive_subtitle_2"]');

            if (fullFilmSpan && t.archive_subtitle_1) {
                fullFilmSpan.textContent = t.archive_subtitle_1;
            }

            if (shootMessageLink && t.archive_subtitle_2) {
                shootMessageLink.textContent = t.archive_subtitle_2;
            }
        }

        // Cədvəli tərcümə olunmuş kateqoriyalarla yenidən çək (cari sıralamanı saxlayaraq)
        reloadTableWithTranslations();

        // Apply font class
        if (lang === 'az') {
            document.body.classList.add('lang-az');
            document.documentElement.setAttribute('lang', 'az');
        } else {
            document.body.classList.remove('lang-az');
            document.documentElement.setAttribute('lang', 'en');
        }
    }

    /* ============================================================
       7. GLOBE LANGUAGE SELECTOR
       ============================================================ */

    function initLanguageSelector() {
        const langSelector = document.getElementById('langSelector');
        const langGlobeBtn = document.getElementById('langGlobeBtn');
        const langOptions = document.querySelectorAll('.lang-option');
        const currentLangText = document.getElementById('currentLangText');

        if (!langSelector || !langGlobeBtn) return;

        const savedLang = localStorage.getItem('selectedLang') || 'en';
        window.currentLang = savedLang;

        applyTranslations(savedLang);

        langOptions.forEach(option => {
            if (option.dataset.lang === savedLang) {
                option.classList.add('active');
                if (currentLangText) {
                    currentLangText.textContent = savedLang.toUpperCase();
                }
            } else {
                option.classList.remove('active');
            }
        });

        langGlobeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            langSelector.classList.toggle('active');
        });

        langOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const lang = option.dataset.lang;

                if (option.classList.contains('active')) {
                    langSelector.classList.remove('active');
                    return;
                }

                langOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');

                if (currentLangText) {
                    currentLangText.textContent = lang.toUpperCase();
                }

                localStorage.setItem('selectedLang', lang);
                applyTranslations(lang);

                setTimeout(() => {
                    langSelector.classList.remove('active');
                }, 200);

                document.dispatchEvent(new CustomEvent('languageChanged', {
                    detail: { language: lang }
                }));
            });
        });

        document.addEventListener('click', (e) => {
            if (!langSelector.contains(e.target)) {
                langSelector.classList.remove('active');
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && langSelector.classList.contains('active')) {
                langSelector.classList.remove('active');
            }
        });
    }

    /* ============================================================
       8. ESCAPE İLƏ VİDEO MODALI BAĞLAMA
       (menyunun Escape-ini menu.js özü idarə edir)
       ============================================================ */

    function initEscapeClose() {
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' &&
                elements.previewContainer &&
                elements.previewContainer.classList.contains('active')) {
                closeVideoPreview();
            }
        });
    }

    /* ============================================================
       9. SCROLL REVEAL
       ============================================================ */

    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    function initScrollReveal() {
        document.querySelectorAll('.reveal-item').forEach((el) => {
            observer.observe(el);
        });
    }

    /* ============================================================
       10. UTILITY FUNCTIONS
       ============================================================ */

    function cleanUrlPath(url) {
        if (url && typeof url === 'string') {
            if (url.startsWith('http')) return url;
            if (url.startsWith('/uploads/')) return url.substring('/uploads/'.length);
            if (!url.startsWith('/') && url.includes('.')) return url;
        }
        return url;
    }

    function formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function applyScrambleEffect(element, textElement, originalText) {
        let iteration = 0;
        clearInterval(element.interval);
        element.interval = setInterval(() => {
            textElement.innerText = originalText.split("").map((letter, index) => {
                if (index < iteration) return originalText[index];
                return letters[Math.floor(Math.random() * letters.length)];
            }).join("");
            if (iteration >= originalText.length) clearInterval(element.interval);
            iteration += 1 / 3;
        }, 30);
    }

    /* ============================================================
       11. LOAD ARCHIVE DATA
       ============================================================ */

    async function loadArchiveData() {
        if (!elements.tableBody) return;

        try {
            // Keş söndürülüb: admin paneldəki dəyişiklik dərhal görünsün
            const response = await fetch(`${API_URLS.ARCHIVE}?t=${Date.now()}`, { cache: 'no-store' });
            if (!response.ok) {
                throw new Error(`Network response was not ok: ${response.status}`);
            }

            const data = await response.json();
            const works = data.content ? data.content : data;

            archiveData = Array.isArray(works) ? works : [];

            sortArchiveData(currentSort);

        } catch (error) {
            console.error("Error loading archive:", error);
            elements.tableBody.innerHTML = `
                <tr><td colspan="7" style="color:red; text-align:center; padding:60px;">
                    API connection failed. Please check the backend server connection.
                </td></tr>
            `;
        }
    }

    function renderArchiveTable(works) {
        if (!elements.tableBody) return;

        elements.tableBody.innerHTML = '';

        if (works.length === 0) {
            elements.tableBody.innerHTML = '<tr><td colspan="7" style="color:white; text-align:center; padding:60px; opacity:0.5;">No archive data found.</td></tr>';
            return;
        }

        works.forEach((work, index) => {
            let videoSrc = work.previewVideoUrl || work.videoUrl;

            if (videoSrc) {
                videoSrc = cleanUrlPath(videoSrc);
                if (!videoSrc.startsWith('http')) {
                    videoSrc = CONFIG.UPLOADS_URL + videoSrc;
                }
            }

            const categoryDisplay = getCategoryDisplay(work.category);

            const row = document.createElement('tr');
            row.setAttribute('data-video-src', videoSrc || '');
            row.setAttribute('data-title', work.title || '');
            row.setAttribute('data-client', work.clientName || '');
            row.setAttribute('data-category', categoryDisplay);
            row.setAttribute('data-year', work.productionYear || '');
            row.style.transitionDelay = `${index * 0.05}s`;

            row.innerHTML = `
                <td class="number-col">${String(index + 1).padStart(2, '0')}</td>
                <td class="client-col">${work.clientName || '-'}</td>
                <td class="title-col">${work.title || 'Untitled'}</td>
                <td class="type-col">${categoryDisplay}</td>
                <td class="location-col">${work.location || '-'}</td>
                <td class="agency-col">${work.agency || '-'}</td>
                <td class="year-col">${work.productionYear || '-'}</td>
            `;

            elements.tableBody.appendChild(row);
        });

        const newRows = elements.tableBody.querySelectorAll('tr');
        newRows.forEach(row => observer.observe(row));

        attachTableRowEffects();
    }

    // Dil dəyişəndə cari sıralama saxlanılır (əvvəl sıra pozulurdu)
    function reloadTableWithTranslations() {
        if (archiveData && archiveData.length > 0) {
            sortArchiveData(currentSort);
        }
    }

    /* ============================================================
       12. TABLE ROW EFFECTS
       ============================================================ */

    function attachTableRowEffects() {
        document.querySelectorAll('.archive-table tbody tr').forEach(row => {

            row.addEventListener('click', function() {
                const videoSrc = this.getAttribute('data-video-src');
                const title = this.getAttribute('data-title');
                const client = this.getAttribute('data-client');

                if (!videoSrc || videoSrc === '') return;
                openModal(videoSrc, `${client} - ${title}`);
            });

            row.addEventListener('mouseenter', function() {
                const cells = this.querySelectorAll('td:not(.number-col)');

                cells.forEach(cell => {
                    if (cell._scrambleInterval) {
                        clearInterval(cell._scrambleInterval);
                        cell._scrambleInterval = null;
                    }

                    if (!cell.dataset.originalText) {
                        cell.dataset.originalText = cell.textContent;
                    }

                    const originalText = cell.dataset.originalText;
                    let iteration = 0;

                    cell._scrambleInterval = setInterval(() => {
                        let newText = '';
                        for (let i = 0; i < originalText.length; i++) {
                            if (i < iteration) {
                                newText += originalText[i];
                            } else {
                                newText += letters[Math.floor(Math.random() * letters.length)];
                            }
                        }
                        cell.textContent = newText;
                        iteration += 1 / 3.5;

                        if (iteration >= originalText.length) {
                            clearInterval(cell._scrambleInterval);
                            cell._scrambleInterval = null;
                            cell.textContent = originalText;
                        }
                    }, 30);
                });
            });

            row.addEventListener('mouseleave', function() {
                const cells = this.querySelectorAll('td:not(.number-col)');

                cells.forEach(cell => {
                    if (cell._scrambleInterval) {
                        clearInterval(cell._scrambleInterval);
                        cell._scrambleInterval = null;
                    }

                    if (cell.dataset.originalText) {
                        cell.textContent = cell.dataset.originalText;
                    }
                });
            });
        });
    }

    /* ============================================================
       13. VIDEO MODAL LOGIC
       ============================================================ */

    function handleUserActivity() {
        if (!elements.previewContainer) return;
        elements.previewContainer.classList.remove('user-inactive');
        clearTimeout(activityTimeout);

        if (elements.previewVideo && !elements.previewVideo.paused) {
            activityTimeout = setTimeout(() => {
                elements.previewContainer.classList.add('user-inactive');
            }, CONFIG.INACTIVITY_DELAY);
        }
    }

    function openModal(videoSrc, title) {
        if (!videoSrc) return;

        if (elements.previewTitleEl) {
            elements.previewTitleEl.textContent = title;
            elements.previewTitleEl.setAttribute('data-text', title);
        }

        elements.previewContainer.style.display = 'flex';
        elements.previewContainer.classList.add('active');
        elements.previewContainer.classList.add('is-paused');
        document.body.style.overflow = 'hidden';

        elements.previewVideo.src = videoSrc;
        elements.previewVideo.load();

        elements.previewVideo.onloadedmetadata = function() {
            if (elements.durationTimeEl) elements.durationTimeEl.textContent = formatTime(elements.previewVideo.duration);
        };
    }

    function closeVideoPreview() {
        if (!elements.previewContainer) return;
        elements.previewContainer.classList.remove('active');
        elements.previewContainer.classList.add('is-paused');
        elements.previewContainer.classList.remove('user-inactive');
        clearTimeout(activityTimeout);
        document.body.style.overflow = 'auto';

        setTimeout(() => {
            elements.previewVideo.pause();
            elements.previewVideo.currentTime = 0;
            elements.previewVideo.removeAttribute('src');
            if (elements.durationTimeEl) elements.durationTimeEl.textContent = '0:00';
            elements.previewContainer.style.display = 'none';
        }, 500);
    }

    // Modal play/pause toggle (ikon dəyişməsi üçün)
    function toggleModalPlay() {
        const modalBtn = document.getElementById('modalPlayBtnContainer');

        if (elements.previewVideo.paused) {
            elements.previewVideo.play();
            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        } else {
            elements.previewVideo.pause();
            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        }
    }

    // Play/Pause ikonlarını idarə et
    function updatePlayButtonUI() {
        const modalBtn = document.getElementById('modalPlayBtnContainer');
        const playIcon = document.getElementById('playIcon');
        const pauseIcon = document.getElementById('pauseIcon');

        if (elements.previewVideo.paused) {
            if (playIcon) playIcon.style.display = 'block';
            if (pauseIcon) pauseIcon.style.display = 'none';
            elements.previewContainer.classList.add('is-paused');
            elements.previewContainer.classList.remove('user-inactive');
            clearTimeout(activityTimeout);

            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        } else {
            if (playIcon) playIcon.style.display = 'none';
            if (pauseIcon) pauseIcon.style.display = 'block';
            elements.previewContainer.classList.remove('is-paused');
            handleUserActivity();

            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        }
    }

    // Video eventləri
    function initPlayPauseIcons() {
        if (!elements.previewVideo) return;

        elements.previewVideo.addEventListener('play', function() {
            const modalBtn = document.getElementById('modalPlayBtnContainer');
            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        });

        elements.previewVideo.addEventListener('pause', function() {
            const modalBtn = document.getElementById('modalPlayBtnContainer');
            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        });
    }

    function togglePlay(e) {
        if (e) e.stopPropagation();
        elements.previewVideo.paused ? elements.previewVideo.play() : elements.previewVideo.pause();
    }

    function initVideoModal() {
        if (!elements.previewContainer || !elements.previewVideo) return;

        document.addEventListener('click', (e) => {
            if (e.target.closest('#modalPlayBtnContainer')) {
                e.stopPropagation();
                toggleModalPlay();
            }

            if (e.target.closest('#playPauseBtn')) {
                e.stopPropagation();
                togglePlay();
            }
        });

        ['mousemove', 'click', 'touchstart'].forEach(event => {
            elements.previewContainer.addEventListener(event, handleUserActivity);
        });

        elements.previewVideo.addEventListener('click', togglePlay);
        elements.previewVideo.addEventListener('play', updatePlayButtonUI);
        elements.previewVideo.addEventListener('pause', updatePlayButtonUI);
        elements.previewVideo.addEventListener('ended', () => {
            elements.previewVideo.pause();
            elements.previewVideo.currentTime = 0;
        });

        initPlayPauseIcons();

        elements.previewVideo.addEventListener('timeupdate', () => {
            const percent = (elements.previewVideo.currentTime / elements.previewVideo.duration) * 100;
            if (elements.progressPlayed) elements.progressPlayed.style.width = percent + '%';
            if (elements.currentTimeEl) elements.currentTimeEl.textContent = formatTime(elements.previewVideo.currentTime);
        });

        if (elements.closePreview) elements.closePreview.onclick = closeVideoPreview;

        if (elements.progressBarContainer) {
            elements.progressBarContainer.addEventListener('click', (e) => {
                const rect = elements.progressBarContainer.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                const width = elements.progressBarContainer.clientWidth;
                const percentage = clickX / width;
                elements.previewVideo.currentTime = elements.previewVideo.duration * percentage;
                handleUserActivity();
            });
        }

        if (elements.volumeSlider) {
            elements.volumeSlider.oninput = function(e) {
                elements.previewVideo.volume = e.target.value / 100;
                handleUserActivity();
            };
        }

        if (elements.rewindBtn) {
            elements.rewindBtn.onclick = () => {
                elements.previewVideo.currentTime -= 5;
                handleUserActivity();
            };
        }

        if (elements.forwardBtn) {
            elements.forwardBtn.onclick = () => {
                elements.previewVideo.currentTime += 5;
                handleUserActivity();
            };
        }

        if (elements.speedBtn) {
            let speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
            let speedIndex = 2;
            elements.speedBtn.onclick = function(e) {
                e.stopPropagation();
                speedIndex = (speedIndex + 1) % speeds.length;
                elements.previewVideo.playbackRate = speeds[speedIndex];
                this.textContent = speeds[speedIndex] + 'x';
                handleUserActivity();
            };
        }

        if (elements.fullscreenBtn) {
            elements.fullscreenBtn.onclick = () => {
                if (elements.previewVideo.requestFullscreen) {
                    elements.previewVideo.requestFullscreen();
                } else if (elements.previewVideo.webkitRequestFullscreen) {
                    elements.previewVideo.webkitRequestFullscreen();
                }
            };
        }

        document.addEventListener('keydown', (e) => {
            if (elements.previewContainer && elements.previewContainer.classList.contains('active')) {
                if (e.key === ' ') { e.preventDefault(); togglePlay(); }
                if (e.key === 'ArrowLeft') { elements.previewVideo.currentTime -= 5; handleUserActivity(); }
                if (e.key === 'ArrowRight') { elements.previewVideo.currentTime += 5; handleUserActivity(); }
            }
        });
    }

    /* ============================================================
       14. DİGƏR LİNKLƏR
       ============================================================ */

    function setupOtherLinks() {
        const internalLinks = document.querySelectorAll('a:not([href^="#"]):not([target="_blank"]):not(.center-logo)');

        internalLinks.forEach(link => {
            if (link.closest('.mobile-menu')) return;

            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');

                if (!href) return;
                if (href.startsWith('mailto') || href.startsWith('tel')) return;

                e.preventDefault();
                e.stopPropagation();

                navigateWithTransition(href);
            });
        });
    }

    /* ============================================================
       15. SCROLL HIDE/SHOW
       ============================================================ */

    (function() {
        let lastScrollY = 0;
        let ticking = false;

        function handleScroll() {
            const currentScrollY = window.scrollY;

            const logo = document.querySelector('.center-logo');
            const hamburger = document.querySelector('.hamburger');
            const langSelector = document.querySelector('.lang-selector');

            if (currentScrollY > 100 && currentScrollY > lastScrollY) {
                if (logo) logo.classList.add('hide-on-scroll');
                if (hamburger) hamburger.classList.add('hide-on-scroll');
                if (langSelector) langSelector.classList.add('hide-on-scroll');
            }
            else if (currentScrollY < lastScrollY || currentScrollY < 100) {
                if (logo) logo.classList.remove('hide-on-scroll');
                if (hamburger) hamburger.classList.remove('hide-on-scroll');
                if (langSelector) langSelector.classList.remove('hide-on-scroll');
            }

            lastScrollY = currentScrollY;
            ticking = false;
        }

        function requestScrollTick() {
            if (!ticking) {
                window.requestAnimationFrame(handleScroll);
                ticking = true;
            }
        }

        window.addEventListener('scroll', requestScrollTick, { passive: true });
    })();

    /* ============================================================
       16. SORTING (dropdown) - 'Default' seçimi HTML dəyişmədən əlavə olunur
       ============================================================ */

    function initArchiveSorting() {
        const sortSelect = document.getElementById('archiveSort');
        if (!sortSelect) return;

        // Gizli <select>-ə 'default' seçimini əlavə et (yoxdursa)
        if (!sortSelect.querySelector('option[value="default"]')) {
            const opt = document.createElement('option');
            opt.value = 'default';
            opt.textContent = 'Default';
            sortSelect.insertBefore(opt, sortSelect.firstChild);
        }
        sortSelect.value = 'default';

        sortSelect.addEventListener('change', function () {
            sortArchiveData(this.value);
        });

        // Görünən custom dropdown
        const wrapper = document.getElementById('customSelectWrapper');
        const trigger = document.getElementById('customSelectTrigger');
        const optionsBox = document.getElementById('customSelectOptions');
        if (!wrapper || !trigger || !optionsBox) return;

        const triggerLabel = trigger.querySelector('span');

        // Custom dropdown-a 'Default' əlavə et (yoxdursa) və seçili et
        if (!optionsBox.querySelector('.custom-option[data-value="default"]')) {
            optionsBox.querySelectorAll('.custom-option').forEach(o => o.classList.remove('selected'));

            const defOpt = document.createElement('div');
            defOpt.className = 'custom-option selected';
            defOpt.setAttribute('data-value', 'default');
            defOpt.textContent = 'Default';
            optionsBox.insertBefore(defOpt, optionsBox.firstChild);
        }
        if (triggerLabel) triggerLabel.textContent = 'Default';

        const optionEls = optionsBox.querySelectorAll('.custom-option');

        trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            wrapper.classList.toggle('open');
        });

        optionEls.forEach(function (opt) {
            opt.addEventListener('click', function (e) {
                e.stopPropagation();
                const value = opt.getAttribute('data-value');

                if (triggerLabel) triggerLabel.textContent = opt.textContent;
                optionEls.forEach(function (o) { o.classList.remove('selected'); });
                opt.classList.add('selected');

                sortSelect.value = value;
                wrapper.classList.remove('open');
                sortArchiveData(value);
            });
        });

        document.addEventListener('click', function (e) {
            if (!wrapper.contains(e.target)) {
                wrapper.classList.remove('open');
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                wrapper.classList.remove('open');
            }
        });
    }

    /* ============================================================
       17. INITIALIZATION
       ============================================================ */

    async function init() {
        await loadTranslations();
        initPageTransition();
        initLogoClick();
        initArchiveSorting();      // dropdown əvvəl hazırlanır ki, 'default' seçili olsun
        initLanguageSelector();
        initScrollReveal();
        initVideoModal();
        loadArchiveData();
        setupOtherLinks();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();