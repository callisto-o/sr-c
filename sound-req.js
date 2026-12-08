/*
Shadowrocket Script: soundcloud-ads.js
Pattern: ^https?:\/\/api-mobile\.soundcloud\.com\/.*
*/

(function () {
    const url = $request.url || '';

    // Получаем только путь без query-параметров
    const path = url.replace(/^https?:\/\/[^\/]+/i, '').split('?')[0] || '/';

    function respondJson(data) {
        $done({
            response: {
                status: 200,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            }
        });
    }

    // ЭТАП 1: блокировка рекламных, promoted, телеметрических и checkout-путей
    const isBlockedPath =
        /\/ads(?:\/|\?|$)/i.test(path) ||
        /\/promoted(?:\/|\?|$)/i.test(path) ||
        /\/tpub(?:\/|\?|$)/i.test(path) ||
        /\/checkout(?:\/|\?|$)/i.test(path) ||
        /\/(?:telemetry|events|analytics|metrics|tracking)(?:\/|\?|$)/i.test(path);

    if (isBlockedPath) {
        // Для queue_start лучше отдавать похожую на валидную структуру
        if (/\/ads\/queue_start/i.test(path)) {
            return respondJson({
                queue: [],
                ads: []
            });
        }

        // Для /tracks/.../ads отдаем пустой список рекламы
        if (/\/tracks\/[^\/]+\/ads/i.test(path)) {
            return respondJson({
                ads: [],
                display_ads: []
            });
        }

        // Для promoted обычно безопаснее отдать пустую коллекцию
        if (/\/promoted/i.test(path)) {
            return respondJson({
                collection: []
            });
        }

        // Остальные заблокированные API-пути
        return respondJson({});
    }

    // ЭТАП 2: очистка URL
    let modifiedUrl = url;

    function stripParam(u, name) {
        // Удаляем параметр, если после него есть другой параметр
        u = u.replace(new RegExp('([?&])' + name + '=[^&]*&', 'gi'), '$1');

        // Удаляем параметр, если он находится в конце
        u = u.replace(new RegExp('([?&])' + name + '=[^&]*$', 'gi'), '$1');

        return u;
    }

    // Параметры, которые стоит вырезать
    const paramsToRemove = [
        'consent_string',
        'tcf_version',
        'experiments_device_id',
        'device_ad_id',
        'advertising_id',
        'adid'
    ];

    paramsToRemove.forEach(function (name) {
        modifiedUrl = stripParam(modifiedUrl, name);
    });

    // ЭТАП 3: чистим experiment_layers
    if (/experiment_layers=/i.test(modifiedUrl)) {
        modifiedUrl = modifiedUrl.replace(
            /(experiment_layers=)([^&]*)/gi,
            function (match, prefix, value) {
                const layers = String(value || '')
                    .split(/,|%2C/i)
                    .map(function (item) {
                        return item.trim();
                    })
                    .filter(function (item) {
                        // Удаляем все слои, где встречаются рекламные маркеры
                        return item && !/ads|promoted|advertis|monetiz|sponsored/i.test(item);
                    });

                return prefix + layers.join(',');
            }
        );

        // Если experiment_layers стал пустым, убираем его
        modifiedUrl = modifiedUrl.replace(/([?&])experiment_layers=(?=&|$)/gi, '$1');
    }

    // ЭТАП 4: убираем лишние ? и &
    modifiedUrl = modifiedUrl.replace(/[?&]$/, '');
    modifiedUrl = modifiedUrl.replace(/([?&])&+/g, '$1');

    if (modifiedUrl !== url) {
        $done({
            url: modifiedUrl
        });
        return;
    }

    // Обычные запросы пропускаем без изменений
    $done({});
})();