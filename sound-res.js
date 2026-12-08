/*
Shadowrocket Script: soundcloud-response.js
Pattern: ^https?:\/\/(api-mobile\.soundcloud\.com|graph\.soundcloud\.com)\/.*
*/

(function () {
    if (!$response || !$response.body) {
        $done({});
        return;
    }

    try {
        const headers = $response.headers || {};
        const contentType = headers['Content-Type'] || headers['content-type'] || '';

        if (!/json/i.test(contentType)) {
            $done({});
            return;
        }

        let body = $response.body;

        if (typeof body !== 'string') {
            body = String(body);
        }

        let data = JSON.parse(body);

        // Ключи, которые относятся к рекламе, промо, монетизации и телеметрии
        const badKey = /^(ads?|ads_enabled|show_ads|is_ad|display_ads?|audio_ads?|video_ads?|promoted|promoted_.*|sponsored|sponsored_.*|monetization|monetization_.*|advertising|advertising_.*|tracking|telemetry|analytics)$/i;

        function neutralize(value) {
            if (value === null) {
                return null;
            }

            if (Array.isArray(value)) {
                return [];
            }

            if (typeof value === 'object') {
                return {};
            }

            if (typeof value === 'boolean') {
                return false;
            }

            if (typeof value === 'number') {
                return 0;
            }

            return '';
        }

        function walk(obj) {
            if (Array.isArray(obj)) {
                return obj.map(walk);
            }

            if (obj && typeof obj === 'object') {
                const keys = Object.keys(obj);

                for (let i = 0; i < keys.length; i++) {
                    const key = keys[i];

                    if (badKey.test(key)) {
                        obj[key] = neutralize(obj[key]);
                    } else {
                        obj[key] = walk(obj[key]);
                    }
                }
            }

            return obj;
        }

        data = walk(data);

        const newHeaders = Object.assign({}, headers);

        // После изменения тела ответа длина и кодировка могут стать неактуальными
        delete newHeaders['Content-Length'];
        delete newHeaders['content-length'];
        delete newHeaders['Content-Encoding'];
        delete newHeaders['content-encoding'];

        $done({
            response: {
                status: $response.status,
                headers: newHeaders,
                body: JSON.stringify(data)
            }
        });
    } catch (error) {
        // Если не смогли разобрать JSON, оставляем ответ как есть
        $done({});
    }
})();