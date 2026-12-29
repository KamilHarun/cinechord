/* ============================================================
   CineChord Archive - Main JavaScript
   Version: 7.1 - + MENU hover atomları (desktop)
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

    const SUPPORTED_LANGS = ['en', 'az', 'ru'];

    // Sıralama seçimləri → tərcümə açarları
    const SORT_KEYS = {
        'default': 'sort_default',
        'newest-added': 'sort_newest_added',
        'oldest-added': 'sort_oldest_added',
        'name-az': 'sort_name_az',
        'name-za': 'sort_name_za',
        'year-newest': 'sort_year_newest',
        'year-oldest': 'sort_year_oldest'
    };

    // Ehtiyat (default) tərcümələr. ../lang/translation.json yüklənəndə
    // onun üzərinə yazılır; fayl tapılmasa / bəzi açarlar çatmasa bunlar işləyir.
    const DEFAULT_TRANSLATIONS = {
        en: {
            menu: 'MENU', close: 'CLOSE', home: 'HOME', work: 'WORK', service: 'SERVICE',
            archive: 'ARCHIVE', backstage: 'BACKSTAGE', about: 'ABOUT', contact: 'CONTACT',
            archive_title: 'ARCHIVE', play: 'PLAY', address: 'ADDRESS',
            get_in_touch: 'GET IN TOUCH', follow_us: 'FOLLOW US',
            client: 'CLIENT', title: 'TITLE', type: 'TYPE', location: 'LOCATION',
            agency: 'PRODUCTION', year: 'YEAR',
            archive_subtitle_1: 'FULL FILM AVAILABLE ON REQUEST', archive_subtitle_2: 'SHOOT A MESSAGE',
            category_film: 'FILM', category_commercial: 'COMMERCIAL', category_clip: 'CLIP',
            category_music_video: 'MUSIC VIDEO', category_documentary: 'DOCUMENTARY', category_social: 'SOCIAL',
            sort_by: 'SORT BY', sort_default: 'DEFAULT',
            sort_newest_added: 'NEWEST ADDED', sort_oldest_added: 'OLDEST ADDED',
            sort_name_az: 'NAME A–Z', sort_name_za: 'NAME Z–A',
            sort_year_newest: 'YEAR: NEWEST', sort_year_oldest: 'YEAR: OLDEST',
            no_data: 'No archive data found.',
            error_api: 'API connection failed. Please check the backend server connection.'
        },
        az: {
            menu: 'MENYU', close: 'BAĞLA', home: 'ANA SƏHİFƏ', work: 'İŞLƏR', service: 'XİDMƏTLƏR',
            archive: 'ARXİV', backstage: 'KULİS', about: 'HAQQIMIZDA', contact: 'ƏLAQƏ',
            archive_title: 'ARXİV', play: 'BAŞLAT', address: 'ÜNVAN',
            get_in_touch: 'ƏLAQƏ SAXLAYIN', follow_us: 'BİZİ İZLƏYİN',
            client: 'MÜŞTƏRİ', title: 'BAŞLIQ', type: 'NÖV', location: 'YER',
            agency: 'PRODUKSİYA', year: 'İL',
            archive_subtitle_1: 'TAM FİLM SORĞU ÜZRƏ MÖVCUDDUR', archive_subtitle_2: 'MESAJ GÖNDƏR',
            category_film: 'FİLM', category_commercial: 'REKLAM', category_clip: 'KLİP',
            category_music_video: 'MUSİQİ VİDEOSU', category_documentary: 'SƏNƏDLİ', category_social: 'SOSİAL',
            sort_by: 'SIRALA', sort_default: 'STANDART',
            sort_newest_added: 'ƏN YENİ ƏLAVƏ OLUNAN', sort_oldest_added: 'ƏN KÖHNƏ ƏLAVƏ OLUNAN',
            sort_name_az: 'AD A–Z', sort_name_za: 'AD Z–A',
            sort_year_newest: 'İL: ƏN YENİ', sort_year_oldest: 'İL: ƏN KÖHNƏ',
            no_data: 'Arxiv məlumatı tapılmadı.',
            error_api: 'API bağlantısı alınmadı. Backend serverin bağlantısını yoxlayın.'
        },
        ru: {
            menu: 'МЕНЮ', close: 'ЗАКРЫТЬ', home: 'ГЛАВНАЯ', work: 'РАБОТЫ', service: 'УСЛУГИ',
            archive: 'АРХИВ', backstage: 'ЗАКУЛИСЬЕ', about: 'О НАС', contact: 'КОНТАКТЫ',
            archive_title: 'АРХИВ', play: 'СМОТРЕТЬ', address: 'АДРЕС',
            get_in_touch: 'СВЯЖИТЕСЬ С НАМИ', follow_us: 'МЫ В СОЦСЕТЯХ',
            client: 'КЛИЕНТ', title: 'НАЗВАНИЕ', type: 'ТИП', location: 'ЛОКАЦИЯ',
            agency: 'ПРОДАКШН', year: 'ГОД',
            archive_subtitle_1: 'ПОЛНЫЙ ФИЛЬМ ДОСТУПЕН ПО ЗАПРОСУ', archive_subtitle_2: 'НАПИШИТЕ НАМ',
            category_film: 'ФИЛЬМ', category_commercial: 'РЕКЛАМА', category_clip: 'КЛИП',
            category_music_video: 'МУЗЫКАЛЬНЫЙ КЛИП', category_documentary: 'ДОКУМЕНТАЛЬНЫЙ', category_social: 'СОЦСЕТИ',
            sort_by: 'СОРТИРОВКА', sort_default: 'ПО УМОЛЧАНИЮ',
            sort_newest_added: 'СНАЧАЛА НОВЫЕ', sort_oldest_added: 'СНАЧАЛА СТАРЫЕ',
            sort_name_az: 'НАЗВАНИЕ А–Я', sort_name_za: 'НАЗВАНИЕ Я–А',
            sort_year_newest: 'ГОД: НОВЫЕ', sort_year_oldest: 'ГОД: СТАРЫЕ',
            no_data: 'Данные архива не найдены.',
            error_api: 'Не удалось подключиться к API. Проверьте подключение к серверу.'
        }
    };

    // Backend-dən gələn mətnləri innerHTML-ə qoymazdan əvvəl təmizləyir
    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, (c) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));
    }

    // Cari dilin lüğəti (çatmayan açarlar ingilis dilindən doldurulur)
    function getDict(lang) {
        const all = window.translations || DEFAULT_TRANSLATIONS;
        return Object.assign({}, all.en, all[lang]);
    }

    function getCategoryDisplay(category) {
        category = category || '';
        const t = getDict(window.currentLang);
        const key = 'category_' + category.toLowerCase();
        return t[key] || category.replace(/_/g, ' ');
    }

    /* ============================================================
       2. DOM ELEMENT REFERENCES
       ============================================================ */

    const pageTransition = document.querySelector('.page-transition');

    const elements = {
        centerLogo: document.querySelector('.center-logo'),
        logoVideo: document.querySelector('.center-logo .logo-video'),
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
    let closeTimeout = null;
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
       5. LOGO (hərəkətli video + klik)
       ============================================================ */

    function initLogoVideo() {
        const video = elements.logoVideo;
        if (!video || !video.play) return;

        // Səhifə örtüyü qalxandan sonra oynat
        setTimeout(() => {
            const p = video.play();
            if (p && p.catch) p.catch(() => {});
        }, CONFIG.PAGE_LOAD_DELAY + 300);
    }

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
       6. TRANSLATION SYSTEM (EN / AZ / RU)
       ============================================================ */

    async function loadTranslations() {
        // Əvvəlcə default lüğət, sonra fayldan gələnlər onun üzərinə yazılır
        const merged = {};
        SUPPORTED_LANGS.forEach((l) => { merged[l] = Object.assign({}, DEFAULT_TRANSLATIONS[l]); });

        try {
            const response = await fetch('../lang/translation.json');
            if (!response.ok) throw new Error('Translation file not found');
            const data = await response.json();

            Object.keys(data || {}).forEach((l) => {
                merged[l] = Object.assign({}, merged[l], data[l]);
            });
        } catch (error) {
            console.error('❌ Error loading translations (default lüğət istifadə olunur):', error);
        }

        window.translations = merged;
        return merged;
    }

    function updateSortLabels(t) {
        // Görünən custom dropdown
        document.querySelectorAll('.custom-option[data-value]').forEach((opt) => {
            const key = SORT_KEYS[opt.getAttribute('data-value')];
            if (key && t[key]) opt.textContent = t[key];
        });

        // Gizli <select>
        document.querySelectorAll('#archiveSort option').forEach((opt) => {
            const key = SORT_KEYS[opt.value];
            if (key && t[key]) opt.textContent = t[key];
        });

        // Dropdown-un bağlı haldakı yazısı = seçili variant
        const triggerLabel = document.querySelector('#customSelectTrigger span');
        const selected = document.querySelector('.custom-option.selected');
        if (triggerLabel && selected) triggerLabel.textContent = selected.textContent;
    }

    function applyTranslations(lang) {
        if (!SUPPORTED_LANGS.includes(lang)) lang = 'en';

        const t = getDict(lang);
        window.currentLang = lang;

        // Hamburger Menu Text (menyu açıqdırsa CLOSE, bağlıdırsa MENU)
        const hamburgerTextEl = document.querySelector('.hamburger-text');
        if (hamburgerTextEl) {
            const hamburgerBtn = document.getElementById('hamburgerBtn');
            const isMenuOpen = hamburgerBtn && hamburgerBtn.classList.contains('active');
            hamburgerTextEl.textContent = isMenuOpen ? t.close : t.menu;
        }

        // data-key olan bütün elementlər (menyunun içi menu.js-in işidir)
        document.querySelectorAll('[data-key]').forEach((el) => {
            if (el.closest('#mobileMenu')) return;

            const key = el.getAttribute('data-key');
            if (!key || !t[key]) return;

            el.textContent = t[key];
            if (el.hasAttribute('data-text')) el.setAttribute('data-text', t[key]);
        });

        // Sıralama dropdown-u
        updateSortLabels(t);

        // Cədvəli tərcümə olunmuş kateqoriyalarla yenidən çək (cari sıralamanı saxlayaraq)
        reloadTableWithTranslations();

        // Hər dil üçün öz klası (lang-az, lang-ru); ingilis dilində klas yoxdur
        SUPPORTED_LANGS.forEach((l) => {
            document.body.classList.toggle('lang-' + l, l === lang && l !== 'en');
        });
        document.documentElement.setAttribute('lang', lang);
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

        let savedLang = localStorage.getItem('selectedLang') || 'en';
        if (!SUPPORTED_LANGS.includes(savedLang)) savedLang = 'en';
        window.currentLang = savedLang;

        applyTranslations(savedLang);

        if (currentLangText) currentLangText.textContent = savedLang.toUpperCase();

        langOptions.forEach(option => {
            option.classList.toggle('active', option.dataset.lang === savedLang);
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

                // menu.js bu hadisəyə qulaq asa bilər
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
                    ${esc(getDict(window.currentLang).error_api)}
                </td></tr>
            `;
        }
    }

    function renderArchiveTable(works) {
        if (!elements.tableBody) return;

        elements.tableBody.innerHTML = '';

        if (works.length === 0) {
            elements.tableBody.innerHTML =
                `<tr><td colspan="7" style="color:white; text-align:center; padding:60px; opacity:0.5;">${esc(getDict(window.currentLang).no_data)}</td></tr>`;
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
                <td class="client-col">${esc(work.clientName || '-')}</td>
                <td class="title-col">${esc(work.title || 'Untitled')}</td>
                <td class="type-col">${esc(categoryDisplay)}</td>
                <td class="location-col">${esc(work.location || '-')}</td>
                <td class="agency-col">${esc(work.agency || '-')}</td>
                <td class="year-col">${esc(work.productionYear || '-')}</td>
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

        // Əvvəlki bağlanma taymeri yenidən açılan modalı gizlətməsin
        clearTimeout(closeTimeout);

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

        clearTimeout(closeTimeout);
        closeTimeout = setTimeout(() => {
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
            const p = elements.previewVideo.play();
            if (p && p.catch) p.catch(() => {});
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
        if (elements.previewVideo.paused) {
            const p = elements.previewVideo.play();
            if (p && p.catch) p.catch(() => {});
        } else {
            elements.previewVideo.pause();
        }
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
            const duration = elements.previewVideo.duration;
            const percent = duration ? (elements.previewVideo.currentTime / duration) * 100 : 0;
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
                if (elements.previewVideo.duration) {
                    elements.previewVideo.currentTime = elements.previewVideo.duration * percentage;
                }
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

        function toggleDropdown(e) {
            e.stopPropagation();
            wrapper.classList.toggle('open');
        }

        trigger.addEventListener('click', toggleDropdown);

        // Klaviatura ilə də açılsın (Enter / Space)
        trigger.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleDropdown(e);
            }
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
       16.5 MENU DÜYMƏSİ: hover-də atomlardan yaranan xətt (digər səhifələrlə eyni)
       ============================================================ */

    function initMenuAtoms() {
        const btn = document.querySelector('.hamburger');
        if (!btn || document.querySelector('canvas.hb-atoms')) return;
        // telefon/planşet (hover yoxdur): MENU / CLOSE altındakı atom xətti göstərilmir
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const cv = document.createElement('canvas');
        cv.className = 'hb-atoms';
        cv.style.cssText = 'position:fixed;z-index:30001;pointer-events:none;display:block;left:0;top:0;width:10px;height:22px;';
        document.body.appendChild(cv);
        const place = () => {
            const r = btn.getBoundingClientRect();
            cv.style.left = (r.left + 15) + 'px';
            cv.style.top = (r.bottom - 22) + 'px';
            cv.style.width = Math.max(10, r.width - 30) + 'px';
        };
        const cx = cv.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        let W = 0, H = 0, atoms = [], p = 0, hover = false, last = performance.now(), run = false, tt = 0;
        const build = () => {
            place();
            W = cv.clientWidth; H = cv.clientHeight;
            cv.width = W * dpr; cv.height = H * dpr;
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.max(9, Math.round(W / 8));
            atoms = Array.from({ length: n }, (_, i) => ({
                x: 3 + i * (W - 6) / (n - 1), y: H / 2,
                ox: (Math.random() - .5) * 46, oy: (Math.random() - .5) * 30,
                r: i % 3 === 0 ? 1.9 : 1.2, ph: Math.random() * 6.283, d: i / n * 0.35
            }));
        };
        const frame = now => {
            const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt;
            place();
            p += ((hover ? 1 : 0) - p) * (1 - Math.exp(-(hover ? 5 : 7) * dt));
            cx.clearRect(0, 0, W, H);
            if (p > 0.004) {
                const pts = atoms.map(a => {
                    const k = Math.max(0, Math.min(1, (p - a.d) / (1 - a.d)));
                    const e = 1 - Math.pow(1 - k, 3), w = Math.sin(tt * 1.6 + a.ph);
                    return { x: a.x + a.ox * (1 - e) + w * 1.4 * e, y: a.y + a.oy * (1 - e) + Math.cos(tt * 1.3 + a.ph) * 1.8 * e, r: a.r, al: k };
                });
                cx.lineWidth = 0.8;
                for (let i = 0; i < pts.length - 1; i++) {
                    cx.strokeStyle = 'rgba(255,255,255,' + (0.75 * Math.min(pts[i].al, pts[i + 1].al)) + ')';
                    cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[i + 1].x, pts[i + 1].y); cx.stroke();
                }
                pts.forEach(q => { cx.fillStyle = 'rgba(255,255,255,' + q.al + ')'; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill(); });
            }
            if (hover || p > 0.004) requestAnimationFrame(frame); else run = false;
        };
        const go = () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(frame); } };
        btn.addEventListener('mouseenter', () => { if (!W) build(); hover = true; go(); });
        btn.addEventListener('mouseleave', () => { hover = false; go(); });
        btn.addEventListener('focus', () => { if (!W) build(); hover = true; go(); });
        btn.addEventListener('blur', () => { hover = false; go(); });
        window.addEventListener('resize', () => { W = 0; });
    }

    /* ============================================================
       17. INITIALIZATION
       ============================================================ */

    async function init() {
        await loadTranslations();
        initPageTransition();
        initLogoVideo();
        initLogoClick();
        initArchiveSorting();      // dropdown əvvəl hazırlanır ki, 'default' seçili olsun
        initLanguageSelector();
        initScrollReveal();
        initVideoModal();
        initEscapeClose();         // əvvəl heç yerdən çağırılmırdı — Escape modalı bağlamırdı
        loadArchiveData();
        setupOtherLinks();
        try { initMenuAtoms(); } catch (err) { console.warn('menu atoms', err); }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Full screen videoya yox, bütün modala verilsin
document.addEventListener('click', (e) => {
    if (!e.target.closest('#fullscreenBtn')) return;

    const box = document.getElementById('previewContainer');
    const request = box && (box.requestFullscreen || box.webkitRequestFullscreen);
    if (!request) return; // iPhone: köhnə kod işləsin

    e.preventDefault();
    e.stopImmediatePropagation(); // köhnə full screen kodu işləməsin

    if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
        request.call(box);
    }
}, true);

})();