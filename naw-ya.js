/*
  Shadowrocket Script: yandex-navi-v15.js
  Pattern: ^https?:\/\/(?:[^\/]*maps\.yandex(?:-net)?\.(?:net|ru)|yandex\.ru|avatars\.mds\.yandex\.net)(:\d+)?\/.*
*/

(function () {
    const url = $request.url;

    // Список шаблонов для блокировки
    const blockedPaths = [
        '/an/',
        '/ads/',
        '/maps-reviews-widget/',
        '/sprav/widget/',
        '/poi/direct_ads',
        '/get-direct/'
    ];

    if (blockedPaths.some(path => url.includes(path))) {
        $done({
            response: {
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: "{}"
            }
        });
        return;
    }

    // Подготовка адреса для дальнейших проверок
    const urlLower = url.toLowerCase();
    const path = urlLower.split("?")[0];
    const query = urlLower;

    // ЭТАП 0: ОЧИСТКА И МОДИФИКАЦИЯ ПАРАМЕТРОВ
    //let modifiedUrl = url;

    // 0.1 Удаляем рекламные метки из URL
    //    modifiedUrl = modifiedUrl
    //        .replace(/([?&])advert_page_id=[^&]*&?/gi, '$1')
    //        .replace(/([?&])direct_page_id=[^&]*&?/gi, '$1');

    // 0.2 Подменяем класс производительности на минимальный (убирает тяжелую графику)
    //modifiedUrl = modifiedUrl.replace(/([?&])ram_class=\d+/gi, '$1ram_class=1');

    // 0.3 Удаляем висящие знаки ? или & в конце строки
    //modifiedUrl = modifiedUrl.replace(/[?&]$/, '');

    // Если URL изменился — отправляем модифицированный запрос
    //if (modifiedUrl !== url) {
    //$done({ url: modifiedUrl });
    //return;
    //}

    // ЭТАП 1: АБСОЛЮТНЫЙ ИММУНИТЕТ (Белый список)
    // 1.1 Навигация, Ведение, Общественный транспорт
    if (path.includes('/navigation/') ||
        path.includes('/driving/') ||
        path.includes('/masstransit/') ||
        path.includes('/route_calc') ||
        path.includes('conditions') ||
        path.includes('summary')) {
        $done({});
        return;
    }

    // 1.2 Карта, Пробки, Слои
    if (path.includes('/vtrf') ||
        path.includes('/vmap') ||
        path.includes('/layers/') ||
        path.includes('/graph/') ||
        path.includes('roadevents')) {
        $done({});
        return;
    }

    // 1.3 Системные вызовы (Сердце приложения)
    // Внимание: datacollect удален отсюда, чтобы работать в Черном списке
    if (path.includes('/startup') ||
        path.includes('/config') ||
        path.includes('/handshake') ||
        path.includes('/auth') ||
        path.includes('/attestation') ||
        path.includes('datasync') ||
        path.includes('check_updates')) {
        $done({});
        return;
    }

    // 1.4 Полезные сервисы и поиск
    if (path.includes('/bookmarks/') ||
        path.includes('/search/2.x/reverse') ||
        path.includes('/search/2.x/suggest') ||
        path.includes('/panoramas/') ||

        // доработка
        path.includes('/search/2.x/uri') ||      // Выбор объекта из списка (дом, АЗС, магазин)
        path.includes('/search/2.x/text') ||     // Текстовый поиск (Магнолия, Пятерочка, конкретные запросы)

        //path.includes('/search/2.x/search') ||   // Основной поиск объектов и категорий (Временно отключен по тесту).
        // конец доработки

        path.includes('/user_events')) {
        $done({});
        return;
    }

    // ЭТАП 2: ТОТАЛЬНАЯ БЛОКИРКА (Черный список)
    var blockPaths = [
        '/billboards',                    // 3D Билборды
        '/mapkit2/search/2.x/billboards', // 3D Билборды
        '/mapkit2/search/2.x/banner/',    // Реклама на остановке
        '/banner/',                       // Любые баннеры
        '/poi/direct_ads',                // Точки "По пути"
        '/v1/care/',                      // КАСКО
        '/showcase/',                     // Витрина
        '/events/advert',                 // Реклама внутри событий

        '/route-page/',                   // NEW параметр из-за каско (но не точно)
        //'/route-page/build-state',      // Не пробовал (надо затестить)
        '/v1/discovery/search/intro',     // Реклама на старте поиска
        '/search/intro',                  // Реклама на старте поиска

        '/taxi/ride_offer',               // Такси
        'scooters/promo',                 // Самокаты
        'monetization',                   // Монетизация
        'geoadv',                         // Иконки и картинки рекламы

        // Блокировка сбора ошибок и телеметрии
        'services=issues',
        'datacollect',
        'telemetry'
    ];

    for (var i = 0; i < blockPaths.length; i++) {
        var item = blockPaths[i];
        // Проверяем и путь (path), и параметры (query)
        if (path.includes(item) || query.includes(item)) {
            $done({
                response: {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                    body: "{}"
                }
            });
            return;
        }
    }

    // ЭТАП 3: ФИНАЛЬНАЯ ПРОВЕРКА (Catch-all)
    if (query.includes('route_branding') ||
        query.includes('overview_banner') ||

        // Дополнение для тестирования
        query.includes('/v1/search/categories') ||
        query.includes('/v1/booking') ||
        query.includes('/search/tooltips') ||
        query.includes('/v1/showcase/v3/search/tooltips') ||
        //


        // этот параметр ломает важные функци (не работает поиск: АЗС, конкретного адреса дома, магазины, торговые центры - но при этом пропадает отображение любой рекламы которая просачивается через этот скрипт)
        query.includes('advert_page_id=') ||

        // этот параметр не ломает то, что делает в свою очередь "query.includes('advert_page_id=')"
        query.includes('menu_use_separate_advert_list=1')) {

        $done({
            response: {
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: "{}"
            }
        });
        return;
    }

    $done({});
})();