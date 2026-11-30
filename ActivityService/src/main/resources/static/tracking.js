(function () {
    "use strict";

    var collectorUrl = window.RealtimeEchoConfig && window.RealtimeEchoConfig.collectorUrl
        ? window.RealtimeEchoConfig.collectorUrl
        : "http://localhost:8081/activities";

    function randomId(prefix) {
        var bytes = new Uint8Array(16);
        if (window.crypto && window.crypto.getRandomValues) {
            window.crypto.getRandomValues(bytes);
        } else {
            for (var i = 0; i < bytes.length; i++) {
                bytes[i] = Math.floor(Math.random() * 256);
            }
        }
        return prefix + "-" + Array.from(bytes, function (byte) {
            return byte.toString(16).padStart(2, "0");
        }).join("");
    }

    function getOrCreate(storage, key, factory) {
        var value = storage.getItem(key);
        if (!value) {
            value = factory();
            storage.setItem(key, value);
        }
        return value;
    }

    var visitorId = getOrCreate(localStorage, "realtime_echo_visitor_id", function () {
        return randomId("visitor");
    });
    var sessionId = getOrCreate(sessionStorage, "realtime_echo_session_id", function () {
        return randomId("session");
    });

    function track(action, extra) {
        var metadata = Object.assign({
            pageUrl: window.location.href,
            referrer: document.referrer,
            pageTitle: document.title,
            screenWidth: window.screen.width,
            screenHeight: window.screen.height,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            device: /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop",
            language: navigator.language,
            timestamp: new Date().toISOString()
        }, extra || {});

        var payload = {
            anonymousVisitorId: visitorId,
            sessionId: sessionId,
            action: action,
            page: window.location.pathname,
            pageUrl: window.location.href,
            metadata: metadata
        };

        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
            navigator.sendBeacon(collectorUrl, new Blob([body], { type: "application/json" }));
        } else {
            fetch(collectorUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: body,
                keepalive: true
            }).catch(function () {});
        }
    }

    window.RealtimeEcho = {
        track: track,
        visitorId: visitorId,
        sessionId: sessionId
    };

    track("PAGE_VIEW");

    document.addEventListener("click", function (event) {
        var target = event.target.closest("[data-track]");
        if (target) {
            track(target.getAttribute("data-track"), {
                elementId: target.id || null,
                elementText: (target.textContent || "").trim().slice(0, 200),
                elementTag: target.tagName.toLowerCase()
            });
        }
    });
})();
