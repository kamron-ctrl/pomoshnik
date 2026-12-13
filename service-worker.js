
const CACHE_NAME = "pomoshnik-cache-v2";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Установка Service Worker
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Активация и очистка старого кэша
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Обработка загрузки файлов
self.addEventListener("fetch", event => {
  const request = event.request;

  // Не обрабатываем запросы, кроме GET
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Не кэшируем сторонние сайты
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(cachedResponse => {
      // Если файл уже есть в кэше
      if (cachedResponse) {
        return cachedResponse;
      }

      // Если файла нет — загружаем из интернета
      return fetch(request)
        .then(response => {
          if (
            response &&
            response.status === 200 &&
            response.type === "basic"
          ) {
            const copy = response.clone();

            caches.open(CACHE_NAME).then(cache => {
              cache.put(request, copy);
            });
          }

          return response;
        })
        .catch(() => {
          // Если нет интернета, открываем главную страницу
          if (request.mode === "navigate") {
            return caches.match("./index.html");
          }

          return new Response("Нет подключения к интернету", {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          });
        });
    })
  );
});
