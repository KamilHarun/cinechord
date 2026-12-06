/* ===============================================
   CINECHORD ADMIN: INTERFACE LANGUAGE (AZ / EN / RU)
   Mənbə dil Azərbaycan dilidir. Səhifədəki mətn bu lüğətə görə
   avtomatik tərcümə olunur (admin.js-in yaratdığı mətnlər də daxil).
   Yeni mətn əlavə etmək üçün: D['AZ mətn'] = ['English', 'Русский']
   =============================================== */
(function () {
    'use strict';

    var STORE = 'cc-admin-ui-lang';
    var LANGS = ['az', 'en', 'ru'];

    /* ---------- tam uyğunluq lüğəti: 'AZ': [EN, RU] ---------- */
    var D = {
        'məs. Rejissor': ['e.g. Director', 'напр. Режиссёр'],
        'Üzv haqqında qısa məlumat...': ['Short info about the member...', 'Краткая информация об участнике...'],
        'Xidmət təsviri...': ['Service description...', 'Описание услуги...'],
        'Film İstehsalı': ['Film Production', 'Кинопроизводство'],
        'Peşəkar kinematoqrafiya\n4K/8K çəkiliş\nRəng korreksiyası': ['Professional cinematography\n4K/8K filming\nColor correction', 'Профессиональная кинематография\nСъёмка 4K/8K\nЦветокоррекция'],
        'Bakı, Azərbaycan': ['Baku, Azerbaijan', 'Баку, Азербайджан'],
        'VİZUAL HEKAYƏLƏR YARADIRIQ': ['WE CREATE VISUAL STORIES', 'СОЗДАЁМ ВИЗУАЛЬНЫЕ ИСТОРИИ'],
        /* login */
        'Admin Panel': ['Admin Panel', 'Панель администратора'],
        'Content Management System': ['Content Management System', 'Система управления контентом'],
        'Xoş Gəldiniz': ['Welcome', 'Добро пожаловать'],
        'Davam etmək üçün giriş edin': ['Sign in to continue', 'Войдите, чтобы продолжить'],
        'İstifadəçi adı': ['Username', 'Имя пользователя'],
        'Şifrə': ['Password', 'Пароль'],
        'Giriş et': ['Sign in', 'Войти'],

        /* sidebar */
        'ƏSAS': ['MAIN', 'ГЛАВНОЕ'],
        'İDARƏETMƏ': ['MANAGEMENT', 'УПРАВЛЕНИЕ'],
        'Dashboard': ['Dashboard', 'Дашборд'],
        'Portfolio': ['Portfolio', 'Портфолио'],
        'Backstage': ['Backstage', 'Backstage'],
        'Ana Səhifə Slaydları': ['Home Slides', 'Слайды главной'],
        'Xidmətlər': ['Services', 'Услуги'],
        'Mesajlar': ['Messages', 'Сообщения'],
        'Haqqımızda': ['About', 'О нас'],
        'Açıq rejim': ['Light mode', 'Светлая тема'],
        'Tünd rejim': ['Dark mode', 'Тёмная тема'],
        'Çıxış': ['Log out', 'Выйти'],
        'Tema': ['Theme', 'Тема'],
        'Dil': ['Language', 'Язык'],

        /* dashboard / works */
        'Ümumi statistika': ['Overview', 'Общая статистика'],
        'İşlər': ['Works', 'Работы'],
        'İş Statistikası': ['Works Statistics', 'Статистика работ'],
        'Yeni İşlər': ['New Works', 'Новые работы'],
        'Yeni İş': ['New Work', 'Новая работа'],
        'Axtar...': ['Search...', 'Поиск...'],
        'Bütün Kateqoriyalar': ['All Categories', 'Все категории'],
        'Film': ['Film', 'Фильм'],
        'Commercial': ['Commercial', 'Реклама'],
        'Clip': ['Clip', 'Клип'],
        'Music Video': ['Music Video', 'Музыкальное видео'],
        'Sil': ['Delete', 'Удалить'],
        'Redaktə': ['Edit', 'Редактировать'],
        'Dərc': ['Published', 'Опубликовано'],
        'Hələ heç bir iş yoxdur': ['No works yet', 'Работ пока нет'],
        'VİDEO YOXDUR': ['NO VIDEO', 'НЕТ ВИДЕО'],
        'Yüklənir...': ['Loading...', 'Загрузка...'],
        'Yüklənmə xətası': ['Loading error', 'Ошибка загрузки'],
        'Yüklənmə Xətası': ['Loading Error', 'Ошибка загрузки'],

        /* page headers */
        'Sıranı dəyişmək üçün sətirləri sürüşdürün': ['Drag rows to change the order', 'Перетаскивайте строки, чтобы изменить порядок'],
        'Yeni Video': ['New Video', 'Новое видео'],
        'Yeni Slayd': ['New Slide', 'Новый слайд'],
        'Yeni Xidmət': ['New Service', 'Новая услуга'],
        'Haqqımızda Redaktəsi': ['Edit About Page', 'Редактирование «О нас»'],
        'Hero, Əlaqə, Why CineChord və Komanda Üzvləri': ['Hero, Contact, Why CineChord and Team Members', 'Hero, контакты, Why CineChord и команда'],
        'Ümumi Yadda Saxla': ['Save All', 'Сохранить всё'],

        /* about */
        'Redaktə dili': ['Editing language', 'Язык редактирования'],
        'Hər dil üçün mətn ayrıca yazılır. Boş dilin üstündə nöqtə görünür.': ['Text is written separately for each language. A dot marks a language with empty fields.', 'Текст вводится отдельно для каждого языка. Точка отмечает язык с пустыми полями.'],
        '1. Hero Bölməsi': ['1. Hero Section', '1. Раздел Hero'],
        '1.5. Əlaqə Məlumatları (Contact Info)': ['1.5. Contact Information', '1.5. Контактная информация'],
        'Telefon': ['Phone', 'Телефон'],
        '2. Why CineChord Media': ['2. Why CineChord Media', '2. Why CineChord Media'],
        '(2 abzas üçün qoşa Enter vurun)': ['(press Enter twice for 2 paragraphs)', '(для двух абзацев нажмите Enter дважды)'],
        'Media (Şəkil və ya Video)': ['Media (Image or Video)', 'Медиа (изображение или видео)'],
        'Media önizləmə': ['Media preview', 'Предпросмотр медиа'],
        '3. Komanda Üzvləri (Meet Us)': ['3. Team Members (Meet Us)', '3. Команда (Meet Us)'],
        'Üzv Əlavə Et': ['Add Member', 'Добавить участника'],
        'Media yoxdur': ['No media', 'Нет медиа'],
        'Komanda üzvü yoxdur.': ['No team members.', 'Участников команды нет.'],
        'Məlumat yüklənərkən xəta baş verdi.': ['An error occurred while loading data.', 'Ошибка при загрузке данных.'],

        /* work modal */
        'İş Formu': ['Work Form', 'Форма работы'],
        'Əsas Məlumatlar': ['Basic Information', 'Основная информация'],
        'Başlıq *': ['Title *', 'Заголовок *'],
        '(Əsas başlıq)': ['(Main title)', '(Основной заголовок)'],
        '(URL üçün: abb-tam-genc)': ['(for the URL: abb-tam-genc)', '(для URL: abb-tam-genc)'],
        'Müştəri': ['Client', 'Клиент'],
        'Kateqoriya *': ['Category *', 'Категория *'],
        'Seçin...': ['Select...', 'Выберите...'],
        'Təsvir': ['Description', 'Описание'],
        '(İş haqqında qısa məlumat)': ['(Short info about the work)', '(Краткая информация о работе)'],
        'Bu iş haqqında qısa məlumat...': ['Short info about this work...', 'Краткая информация об этой работе...'],
        'Media (Video və Şəkillər)': ['Media (Video and Images)', 'Медиа (видео и изображения)'],
        'Ana Video (MP4/MOV)': ['Main Video (MP4/MOV)', 'Основное видео (MP4/MOV)'],
        '(Əsas video faylı yüklə)': ['(Upload the main video file)', '(Загрузите основной видеофайл)'],
        '(YouTube, Vimeo, Cloudinary link)': ['(YouTube, Vimeo, Cloudinary link)', '(ссылка YouTube, Vimeo, Cloudinary)'],
        'Video faylı VƏ YA URL - biri mütləqdir!': ['Video file OR URL: one of them is required!', 'Видеофайл ИЛИ URL: нужно что-то одно!'],
        'Thumbnail (Poster)': ['Thumbnail (Poster)', 'Миниатюра (постер)'],
        '(Şəkil faylı - JPG/PNG)': ['(Image file - JPG/PNG)', '(Файл изображения - JPG/PNG)'],
        'Thumbnail URL': ['Thumbnail URL', 'URL миниатюры'],
        '(və ya birbaşa link)': ['(or a direct link)', '(или прямая ссылка)'],
        'Əlavə media': ['Extra media', 'Дополнительные медиа'],
        '(istəyə bağlı: yalnız lazım olanda)': ['(optional: only when needed)', '(необязательно: только при необходимости)'],
        'Preview Video (MP4)': ['Preview Video (MP4)', 'Превью-видео (MP4)'],
        '(Hover video faylı - Qısa)': ['(Hover video file - short)', '(Видео при наведении - короткое)'],
        'Preview Video URL': ['Preview Video URL', 'URL превью-видео'],
        'Hover Şəkli': ['Hover Image', 'Изображение при наведении'],
        '(Video keyfiyyəti pisdirsə hover üçün şəkil)': ['(Hover image if the video quality is poor)', '(Изображение при наведении, если качество видео низкое)'],
        'Hover Şəkli URL': ['Hover Image URL', 'URL изображения при наведении'],
        'Archive Detalları': ['Archive Details', 'Детали архива'],
        'Yer (Location)': ['Location', 'Место'],
        'Agentlik (Agency)': ['Agency', 'Агентство'],
        'İstehsal İli': ['Production Year', 'Год производства'],
        'Görünüş & Parametrlər': ['Display & Settings', 'Отображение и параметры'],
        'Sıralama (Sort Order)': ['Sort Order', 'Порядок сортировки'],
        'Featured (Seçilmiş)': ['Featured', 'Избранное'],
        'Aktiv': ['Active', 'Активно'],
        'Qalereyada Göstər': ['Show in Gallery', 'Показывать в галерее'],
        'Ləğv et': ['Cancel', 'Отмена'],
        'Ləğv': ['Cancel', 'Отмена'],
        'Yadda Saxla': ['Save', 'Сохранить'],
        'Saxla': ['Save', 'Сохранить'],

        /* backstage / slides modals */
        'Yeni Backstage': ['New Backstage', 'Новый Backstage'],
        'Backstage Redaktəsi': ['Edit Backstage', 'Редактирование Backstage'],
        'Brend *': ['Brand *', 'Бренд *'],
        '(paneldə görünən yazı: socar)': ['(text shown in the panel: socar)', '(текст в панели: socar)'],
        '(modalda görünən: SOCAR)': ['(shown in the modal: SOCAR)', '(отображается в окне: SOCAR)'],
        'Video (MP4)': ['Video (MP4)', 'Видео (MP4)'],
        '(maks. 4 GB)': ['(max. 4 GB)', '(макс. 4 ГБ)'],
        'Poster': ['Poster', 'Постер'],
        '(JPG/PNG/WEBP, maks. 5 MB)': ['(JPG/PNG/WEBP, max. 5 MB)', '(JPG/PNG/WEBP, макс. 5 МБ)'],
        'Seçilməsə, videonun ilk kadrı avtomatik götürülür': ['If not selected, the first frame of the video is taken automatically', 'Если не выбрано, первый кадр видео берётся автоматически'],
        'Dərc et (saytda göstər)': ['Publish (show on the site)', 'Опубликовать (показывать на сайте)'],
        'Başlıq': ['Title', 'Заголовок'],
        'Slayd başlığı': ['Slide title', 'Заголовок слайда'],
        'Alt başlıq': ['Subtitle', 'Подзаголовок'],
        '(maks. 150 simvol)': ['(max. 150 characters)', '(макс. 150 символов)'],
        'Qısa təsvir': ['Short description', 'Краткое описание'],
        'Slaydı Redaktə Et': ['Edit Slide', 'Редактировать слайд'],
        'Yeni fayl seçməsən, mövcud video qalır': ['If you do not select a new file, the existing video stays', 'Если не выбрать новый файл, текущее видео останется'],
        'Seçilmiş poster': ['Selected poster', 'Выбранный постер'],
        'Videodan götürülən kadr': ['Frame taken from the video', 'Кадр из видео'],
        'Mövcud poster': ['Current poster', 'Текущий постер'],
        '(başlıqsız)': ['(untitled)', '(без названия)'],
        'Sürüşdür': ['Drag', 'Перетащить'],
        'Hələ heç bir video yoxdur': ['No videos yet', 'Видео пока нет'],
        'Hələ heç bir slayd yoxdur': ['No slides yet', 'Слайдов пока нет'],
        'Siyahı yüklənmədi': ['The list could not be loaded', 'Не удалось загрузить список'],
        'Status dəyişmədi': ['Status was not changed', 'Статус не изменён'],
        'Dərc olundu': ['Published', 'Опубликовано'],
        'Gizlədildi': ['Hidden', 'Скрыто'],
        'Sıra saxlanmadı': ['Order was not saved', 'Порядок не сохранён'],
        'Sıra saxlanıldı': ['Order saved', 'Порядок сохранён'],

        /* team modal */
        'Komanda Üzvü Məlumatları': ['Team Member Details', 'Данные участника команды'],
        'Profil Şəkli': ['Profile Photo', 'Фото профиля'],
        'Sıralama': ['Order', 'Порядок'],
        'Yeni Komanda Üzvü': ['New Team Member', 'Новый участник команды'],
        'Üzvü Redaktə Et': ['Edit Member', 'Редактировать участника'],

        /* service modal */
        'Xidmət Formu': ['Service Form', 'Форма услуги'],
        '- Hər sətirdə bir maddə': ['- One item per line', '- По одному пункту в строке'],
        'Xidməti Redaktə Et': ['Edit Service', 'Редактировать услугу'],
        'Xidmət yoxdur': ['No services', 'Услуг нет'],

        /* messages */
        'Heç bir mesaj yoxdur': ['No messages', 'Сообщений нет'],
        'Adsız': ['Unnamed', 'Без имени'],
        'Bağla': ['Close', 'Закрыть'],

        /* alerts */
        'Xəta': ['Error', 'Ошибка'],
        'Xəta!': ['Error!', 'Ошибка!'],
        'Xəta baş verdi': ['An error occurred', 'Произошла ошибка'],
        'Diqqət': ['Attention', 'Внимание'],
        'Xəbərdarlıq': ['Warning', 'Предупреждение'],
        'Uğurlu!': ['Success!', 'Успешно!'],
        'Əminsiniz?': ['Are you sure?', 'Вы уверены?'],
        'Silinsin?': ['Delete?', 'Удалить?'],
        'Bəli, sil!': ['Yes, delete!', 'Да, удалить!'],
        'Bəli, sil': ['Yes, delete', 'Да, удалить'],
        'Silinmədi': ['Not deleted', 'Не удалено'],
        'Hazırlanır...': ['Preparing...', 'Подготовка...'],
        'Proses başlayır...': ['Starting...', 'Запуск...'],
        'Yadda saxlanılır...': ['Saving...', 'Сохранение...'],
        'Məlumatlar hazırlanır...': ['Preparing data...', 'Подготовка данных...'],
        'Cloudflare R2-yə yüklənir...': ['Uploading to Cloudflare R2...', 'Загрузка в Cloudflare R2...'],
        'Hover şəkli R2-yə yüklənir...': ['Uploading hover image to R2...', 'Загрузка изображения наведения в R2...'],
        'Media R2-yə yüklənir...': ['Uploading media to R2...', 'Загрузка медиа в R2...'],
        'Məlumatlar yeniləndi': ['Data updated', 'Данные обновлены'],
        'Məlumat tapılmadı!': ['No data found!', 'Данные не найдены!'],
        'Məlumat tapılmadı.': ['No data found.', 'Данные не найдены.'],
        'Məlumat yadda saxlanılmadı.': ['Data was not saved.', 'Данные не сохранены.'],
        'Başlıq mütləqdir': ['Title is required', 'Заголовок обязателен'],
        'Başlıq və Kateqoriya mütləqdir!': ['Title and Category are required!', 'Заголовок и категория обязательны!'],
        'Brend və Başlıq mütləqdir!': ['Brand and Title are required!', 'Бренд и заголовок обязательны!'],
        'Ad və Vəzifə sahələri boş qala bilməz': ['Name and Role fields cannot be empty', 'Поля «Имя» и «Должность» не могут быть пустыми'],
        'Alt başlıq 150 simvoldan çox ola bilməz': ['Subtitle cannot exceed 150 characters', 'Подзаголовок не должен превышать 150 символов'],
        'İş yadda saxlanıldı.': ['Work saved.', 'Работа сохранена.'],
        'Bu iş və ona bağlı video bazadan silinəcək.': ['This work and its video will be deleted from the database.', 'Эта работа и связанное с ней видео будут удалены из базы.'],
        'Xidmət yeniləndi.': ['Service updated.', 'Услуга обновлена.'],
        'Xidmət yaradıldı.': ['Service created.', 'Услуга создана.'],
        'Xidmət silinsin?': ['Delete service?', 'Удалить услугу?'],
        'Xidmət silindi': ['Service deleted', 'Услуга удалена'],
        'Bu əməliyyat geri qaytarıla bilməz!': ['This action cannot be undone!', 'Это действие нельзя отменить!'],
        'Mesaj silinsin?': ['Delete message?', 'Удалить сообщение?'],
        'Mesaj uğurla silindi.': ['Message deleted.', 'Сообщение удалено.'],
        'Mesaj silinmədi.': ['Message was not deleted.', 'Сообщение не удалено.'],
        'Komanda üzvü uğurla yeniləndi.': ['Team member updated.', 'Участник команды обновлён.'],
        'Komanda üzvü uğurla əlavə edildi.': ['Team member added.', 'Участник команды добавлен.'],
        'Bu komanda üzvü sistemdən silinəcək.': ['This team member will be removed from the system.', 'Этот участник команды будет удалён из системы.'],
        'Komanda üzvü uğurla silindi.': ['Team member deleted.', 'Участник команды удалён.'],
        'Komanda üzvü silinmədi.': ['Team member was not deleted.', 'Участник команды не удалён.'],
        'Silinmə zamanı bağlantı xətası baş verdi.': ['A connection error occurred while deleting.', 'Ошибка соединения при удалении.'],
        'Video yeniləndi.': ['Video updated.', 'Видео обновлено.'],
        'Video əlavə olundu.': ['Video added.', 'Видео добавлено.'],
        'Video və poster R2-dən də silinəcək. Geri qaytarmaq olmur.': ['The video and poster will also be removed from R2. This cannot be undone.', 'Видео и постер также будут удалены из R2. Это нельзя отменить.'],
        'Slayd yeniləndi.': ['Slide updated.', 'Слайд обновлён.'],
        'Slayd əlavə olundu.': ['Slide added.', 'Слайд добавлен.'],
        'Slayd bazadan silinəcək. Geri qaytarmaq olmur.': ['The slide will be deleted from the database. This cannot be undone.', 'Слайд будет удалён из базы. Это нельзя отменить.'],
        'Server məlumatı qəbul etmədi': ['The server did not accept the data', 'Сервер не принял данные'],
        'Server xətası baş verdi': ['A server error occurred', 'Произошла ошибка сервера'],
        'Serverlə əlaqə qurmaq olmur': ['Cannot connect to the server', 'Не удаётся подключиться к серверу'],
        'Əlaqə Xətası': ['Connection Error', 'Ошибка соединения'],
        'Giriş Xətası': ['Login Error', 'Ошибка входа'],
        'İstifadəçi adı və ya şifrə yanlışdır': ['Incorrect username or password', 'Неверное имя пользователя или пароль'],
        'Şəbəkə xətası': ['Network error', 'Ошибка сети'],
        'Şəbəkə xətası baş verdi.': ['A network error occurred.', 'Произошла ошибка сети.'],
        'Bağlantı xətası baş verdi.': ['A connection error occurred.', 'Произошла ошибка соединения.'],
        'Backend xətası': ['Backend error', 'Ошибка бэкенда'],
        'Yükləmə icazəsi alınmadı': ['Upload permission was not granted', 'Не удалось получить разрешение на загрузку'],
        'Video oxunmadı': ['The video could not be read', 'Не удалось прочитать видео'],
        'Kadr çıxarılmadı': ['The frame could not be extracted', 'Не удалось извлечь кадр'],
        'Yalnız MP4 video qəbul olunur': ['Only MP4 video is accepted', 'Принимается только видео MP4'],
        'Poster JPG, PNG və ya WEBP olmalıdır': ['Poster must be JPG, PNG or WEBP', 'Постер должен быть JPG, PNG или WEBP'],
        'Video faylı seçin': ['Select a video file', 'Выберите видеофайл'],
        'Poster seçin (videodan avtomatik kadr alınmayıb)': ['Select a poster (no automatic frame was taken from the video)', 'Выберите постер (кадр из видео не получен автоматически)'],
        'Video və ya poster açarı tapılmadı (admin cavabında videoKey/posterKey olmalıdır)': ['Video or poster key not found (the admin response must contain videoKey/posterKey)', 'Ключ видео или постера не найден (в ответе admin должны быть videoKey/posterKey)'],
        '· poster hazırlanır...': ['· preparing poster...', '· подготовка постера...'],
        '· avtomatik poster alınmadı, poster seçin': ['· automatic poster failed, please choose a poster', '· автоматический постер не получен, выберите постер']
    };

    /* ---------- "(EN) / (AZ) / (RU)" şəkilçili başlıqların kökləri ---------- */
    var B = {
        'Ana Başlıq': ['Main Title', 'Основной заголовок'],
        'Alt Başlıq': ['Subtitle', 'Подзаголовок'],
        'Ünvan': ['Address', 'Адрес'],
        'Bölmə Başlığı': ['Section Title', 'Заголовок раздела'],
        'Haqqımızda Mətn': ['About Text', 'Текст «О нас»'],
        'Ad Soyad': ['Full Name', 'Имя и фамилия'],
        'Vəzifə': ['Role', 'Должность'],
        'Bioqrafiya': ['Biography', 'Биография'],
        'Başlıq': ['Title', 'Заголовок'],
        'Təsvir': ['Description', 'Описание'],
        'Bullet Points': ['Bullet Points', 'Пункты списка']
    };

    /* ---------- dəyişən hissəli mətnlər ---------- */
    var RX = [
        [/^(\d+) seçildi$/, '$1 selected', 'Выбрано: $1'],
        [/^R2-yə yüklənir\.\.\. (\d+)%$/, 'Uploading to R2... $1%', 'Загрузка в R2... $1%'],
        [/^R2-yə yüklənə bilmədi \((.+)\)$/, 'Upload to R2 failed ($1)', 'Не удалось загрузить в R2 ($1)'],
        [/^R2 yükləmə xətası \((.+)\)$/, 'R2 upload error ($1)', 'Ошибка загрузки в R2 ($1)'],
        [/^Şəbəkə xətası \(R2 CORS qaydasını yoxla\)$/, 'Network error (check the R2 CORS rule)', 'Ошибка сети (проверьте правило CORS в R2)'],
        [/^Video (.+)-dan böyük ola bilməz$/, 'Video cannot be larger than $1', 'Видео не может быть больше $1'],
        [/^Poster (.+)-dan böyük ola bilməz$/, 'Poster cannot be larger than $1', 'Постер не может быть больше $1'],
        [/^(.+) yüklənir\.\.\.$/, 'Uploading $1...', 'Загрузка: $1...']
    ];

    var lang = 'az';
    try { var saved = localStorage.getItem(STORE); if (LANGS.indexOf(saved) > -1) lang = saved; } catch (e) {}

    function idx() { return lang === 'en' ? 0 : 1; }

    function tr(az) {
        if (lang === 'az' || !az) return az;
        var i = idx();
        var e = D[az];
        if (e) return e[i];
        var m = az.match(/^(.*?) \((EN|AZ|RU)\)$/);
        if (m && B[m[1]]) return B[m[1]][i] + ' (' + m[2] + ')';
        for (var k = 0; k < RX.length; k++) {
            if (RX[k][0].test(az)) return az.replace(RX[k][0], RX[k][1 + i]);
        }
        return az;
    }

    /* ---------- DOM tərcüməsi ---------- */
    var textInfo = new WeakMap();
    var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CANVAS: 1, NOSCRIPT: 1 };
    var ATTRS = ['placeholder', 'title', 'aria-label'];

    function doText(n) {
        var cur = n.nodeValue;
        if (!cur) return;
        var trimmed = cur.trim();
        if (!trimmed) return;
        var inf = textInfo.get(n);
        var az = (inf && inf.out === trimmed) ? inf.az : trimmed;
        var out = tr(az);
        if (out === az && !inf) return;
        if (out !== trimmed) {
            var lead = cur.match(/^\s*/)[0], trail = cur.match(/\s*$/)[0];
            n.nodeValue = lead + out + trail;
        }
        if (out !== az) textInfo.set(n, { az: az, out: out }); else textInfo.delete(n);
    }

    function doAttrs(el) {
        var store = el.__i18n || (el.__i18n = {});
        ATTRS.forEach(function (a) {
            var cur = el.getAttribute(a);
            if (!cur) return;
            var trimmed = cur.trim();
            var inf = store[a];
            var az = (inf && inf.out === trimmed) ? inf.az : trimmed;
            var out = tr(az);
            if (out === az && !inf) return;
            if (out !== trimmed) el.setAttribute(a, out);
            if (out !== az) store[a] = { az: az, out: out }; else delete store[a];
        });
    }

    function walk(node) {
        if (!node) return;
        if (node.nodeType === 3) {
            var p = node.parentNode;
            if (p && !SKIP[p.nodeName]) doText(node);
            return;
        }
        if (node.nodeType !== 1) return;
        if (node.hasAttribute && node.hasAttribute('data-no-i18n')) return;
        doAttrs(node);
        if (SKIP[node.nodeName]) return;
        var c = node.firstChild;
        while (c) { var next = c.nextSibling; walk(c); c = next; }
    }

    var busy = false;
    var mo = new MutationObserver(function (recs) {
        if (busy) return;
        busy = true;
        try {
            recs.forEach(function (r) {
                if (r.type === 'characterData') walk(r.target);
                else Array.prototype.forEach.call(r.addedNodes, walk);
            });
        } finally {
            mo.takeRecords();
            busy = false;
        }
    });

    function paintSwitchers() {
        document.querySelectorAll('[data-ui-lang]').forEach(function (b) {
            var on = b.getAttribute('data-ui-lang') === lang;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function refreshDynamic() {
        // Qrafik etiketi (canvas DOM-da deyil)
        try {
            if (typeof worksChart !== 'undefined' && worksChart && worksChart.data && worksChart.data.datasets[0]) {
                worksChart.data.datasets[0].label = tr('Yeni İşlər');
                worksChart.update();
            }
        } catch (e) {}
        // "VİDEO YOXDUR" şəkli SVG-dir: portfolio siyahısını yenidən çək
        try {
            var wv = document.getElementById('view-works');
            if (wv && wv.classList.contains('active') && typeof loadWorks === 'function') loadWorks(typeof wCurrentPage === 'number' ? wCurrentPage : 0);
        } catch (e) {}
    }

    function setLang(l) {
        if (LANGS.indexOf(l) < 0) return;
        lang = l;
        try { localStorage.setItem(STORE, l); } catch (e) {}
        document.documentElement.setAttribute('lang', l);
        busy = true;
        try { walk(document.body); } finally { mo.takeRecords(); busy = false; }
        paintSwitchers();
        refreshDynamic();
    }

    document.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-ui-lang]') : null;
        if (b) setLang(b.getAttribute('data-ui-lang'));
    });

    function init() {
        document.documentElement.setAttribute('lang', lang);
        if (lang !== 'az') {
            busy = true;
            try { walk(document.body); } finally { mo.takeRecords(); busy = false; }
        }
        paintSwitchers();
        mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    window.t = tr;
    window.CCI18N = { setLang: setLang, t: tr, get lang() { return lang; } };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();