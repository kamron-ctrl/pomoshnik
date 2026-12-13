/* ==========================================
   1. ДАННЫЕ ПО УМОЛЧАНИЮ
========================================== */

const defaultData = {
  profileName: "",

  // Контакты по умолчанию не добавляем: номера-заглушки опасны.
  // Пользователь добавляет настоящие контакты сам.
  contacts: [],

  apps: [
    {
      name: "Telegram",
      url: "https://web.telegram.org/",
      words: ["телеграм", "телеграмм", "телега", "telegram"]
    },
    {
      name: "YouTube",
      url: "https://www.youtube.com/",
      words: ["ютуб", "ютьюб", "ютюб", "youtube", "you tube"]
    },
    {
      name: "Instagram",
      url: "https://www.instagram.com/",
      words: ["инстаграм", "инстаграмм", "инста", "instagram"]
    }
  ]
};

const STORAGE_KEY = "helper-data-v1";

// Поставьте true, когда подключите Google-вход и синхронизацию.
const SHOW_ACCOUNT_FEATURES = false;

const CALL_WORDS = [
  "позвони", "позвоните", "звони",
  "позвонить", "набери", "наберите", "вызови"
];

const OPEN_WORDS = [
  "открой", "открыть", "запусти", "запустить",
  "покажи", "включи"
];


/* ==========================================
   2. ЭЛЕМЕНТЫ HTML
========================================== */

const greeting = document.getElementById("greeting");
const appsBox = document.getElementById("apps");
const cameraBtn = document.getElementById("camera-btn");
const contactsBox = document.getElementById("contacts");

const mainScreen = document.getElementById("main-screen");

const callScreen = document.getElementById("call-screen");
const callName = document.getElementById("call-name");
const callNumber = document.getElementById("call-number");
const callLink = document.getElementById("call-link");

const statusBox = document.getElementById("status");
const micBtn = document.getElementById("mic");

const settings = document.getElementById("settings");
const settingsMsg = document.getElementById("settings-msg");
const profileInput = document.getElementById("profile-name");

const addScreen = document.getElementById("add-screen");
const manageList = document.getElementById("manage-list");

const accountStatus = document.getElementById("account-status");
const syncStatus = document.getElementById("sync-status");

const phoneInput = document.getElementById("c-number");

const requiredElements = [
  greeting,
  appsBox,
  cameraBtn,
  contactsBox,
  mainScreen,
  callScreen,
  callName,
  callNumber,
  callLink,
  statusBox,
  micBtn,
  settings,
  profileInput,
  addScreen,
  manageList,
  phoneInput
];

if (requiredElements.some(element => !element)) {
  console.error(
    "Ошибка: некоторые HTML-элементы не найдены. Проверьте ID."
  );
}


/* ==========================================
   3. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
========================================== */

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}


function wordsFrom(name, extra = "") {
  const list = [normalize(name)];

  extra.split(",").forEach(word => {
    const value = normalize(word);

    if (value) {
      list.push(value);
    }
  });

  return [...new Set(list.filter(Boolean))];
}


function cleanUrl(value) {
  let url = String(value || "").trim();

  if (!url) return "";

  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }

  try {
    const parsed = new URL(url);

    if (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:"
    ) {
      return parsed.href;
    }
  } catch (error) {
    console.error("Неправильная ссылка:", error);
  }

  return "";
}


function showAddMessage(message, isError = false) {
  if (!settingsMsg) return;

  settingsMsg.textContent = message;

  settingsMsg.style.color = isError
    ? "#d62a2a"
    : "#278044";
}


/* ==========================================
   4. ЗАГРУЗКА И СОХРАНЕНИЕ
========================================== */

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (raw) {
      const data = JSON.parse(raw);

      if (
        data &&
        Array.isArray(data.contacts) &&
        Array.isArray(data.apps)
      ) {
        return {
          profileName: data.profileName || "",

          contacts: data.contacts.map(contact => ({
            ...contact,

            words: Array.isArray(contact.words)
              ? contact.words
              : wordsFrom(contact.name || "")
          })),

          // Не добавляем удалённые приложения обратно.
          apps: data.apps.map(app => ({
            ...app,

            words: Array.isArray(app.words)
              ? app.words
              : wordsFrom(app.name || "")
          }))
        };
      }
    }
  } catch (error) {
    console.error("Ошибка загрузки данных:", error);
  }

  return JSON.parse(JSON.stringify(defaultData));
}


const state = loadData();


function saveData() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );

    return true;

  } catch (error) {
    console.error("Ошибка сохранения:", error);

    showAddMessage(
      "Не удалось сохранить данные. Возможно, закончилось место.",
      true
    );

    return false;
  }
}


/* ==========================================
   5. ОБРАБОТКА ФОТО
========================================== */

function readPhoto(file) {
  return new Promise(resolve => {
    if (!file) {
      resolve("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      resolve("");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const size = 128;

        const canvas = document.createElement("canvas");

        canvas.width = size;
        canvas.height = size;

        const context = canvas.getContext("2d");

        if (!context) {
          resolve("");
          return;
        }

        const min = Math.min(img.width, img.height);

        context.drawImage(
          img,
          (img.width - min) / 2,
          (img.height - min) / 2,
          min,
          min,
          0,
          0,
          size,
          size
        );

        resolve(
          canvas.toDataURL("image/jpeg", 0.7)
        );
      };

      img.onerror = () => resolve("");

      img.src = reader.result;
    };

    reader.onerror = () => resolve("");

    reader.readAsDataURL(file);
  });
}


/* ==========================================
   6. ПЕРЕКЛЮЧЕНИЕ ЭКРАНОВ
========================================== */

function closeAllScreens() {
  callScreen.classList.add("hidden");
  settings.classList.add("hidden");
  addScreen.classList.add("hidden");

  mainScreen.classList.remove("hidden");
}


function openSettings() {
  closeAllScreens();

  mainScreen.classList.add("hidden");
  settings.classList.remove("hidden");

  profileInput.value = state.profileName;

  if (settingsMsg) {
    settingsMsg.textContent = "";
  }
}


function openAddScreen() {
  closeAllScreens();

  mainScreen.classList.add("hidden");
  addScreen.classList.remove("hidden");

  if (settingsMsg) {
    settingsMsg.textContent = "";
  }

  renderManageList();
}


function goHome() {
  closeAllScreens();
}


// Открытие настроек
document.getElementById("settings-btn")
  ?.addEventListener("click", openSettings);


// Открытие управления
document.getElementById("open-add-contact")
  ?.addEventListener("click", openAddScreen);


// Закрытие настроек
document.getElementById("close-settings")
  ?.addEventListener("click", goHome);


// Закрытие управления
document.getElementById("close-add-screen")
  ?.addEventListener("click", goHome);


/* ==========================================
   6а. СКРЫТИЕ НЕГОТОВЫХ ФУНКЦИЙ
========================================== */

function hideUnfinishedFeatures() {

  // Кнопки «Тише / Громче / Микрофон / Пауза» ничего не делают,
  // потому что сайт не управляет обычным телефонным звонком.
  document.querySelector(".call-controls")?.remove();

  // Google-вход и синхронизация ещё не подключены.
  if (!SHOW_ACCOUNT_FEATURES) {

    [
      "google-signin",
      "google-signout",
      "sync-btn"
    ].forEach(id => {
      document.getElementById(id)
        ?.closest(".account-section")
        ?.classList.add("hidden");
    });

    settings
      ?.querySelectorAll("hr")
      .forEach(line => line.classList.add("hidden"));
  }
}


/* ==========================================
   7. ПРИВЕТСТВИЕ
========================================== */

function renderGreeting() {
  greeting.textContent = state.profileName
    ? "Здравствуйте, " + state.profileName + "!"
    : "Что открыть?";
}


/* ==========================================
   8. ОТОБРАЖЕНИЕ ПРИЛОЖЕНИЙ
========================================== */

function renderApps() {
  appsBox.querySelectorAll("a.big-btn")
    .forEach(element => element.remove());

  state.apps.forEach((app, index) => {
    if (!app || !app.name || !app.url) return;

    const link = document.createElement("a");

    link.className = "big-btn app-color-" + (index % 4);

    link.href = app.url;
    link.textContent = app.name;

    // Открываем в этой же вкладке, как и по голосовой команде.
    link.rel = "noopener noreferrer";

    appsBox.insertBefore(link, cameraBtn);
  });
}


/* ==========================================
   9. ОТОБРАЖЕНИЕ КОНТАКТОВ
========================================== */

function renderContacts() {
  contactsBox.innerHTML = "";

  state.contacts.forEach(contact => {
    const button = document.createElement("button");

    button.className = "contact";
    button.type = "button";

    if (contact.photo) {
      const img = document.createElement("img");

      img.src = contact.photo;
      img.alt = "";

      button.appendChild(img);
    }

    const label = document.createElement("span");

    label.textContent =
      contact.name + " " + contact.number;

    button.appendChild(label);

    button.addEventListener("click", () => {
      openCall(contact);
    });

    contactsBox.appendChild(button);
  });
}


/* ==========================================
   10. СПИСОК ДОБАВЛЕННЫХ ЭЛЕМЕНТОВ
========================================== */

function renderManageList() {
  manageList.innerHTML = "";


  function addRow(text, onDelete) {
    const row = document.createElement("div");

    row.className = "manage-item";

    const label = document.createElement("span");

    label.textContent = text;

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.textContent = "Удалить";

    deleteButton.addEventListener("click", () => {
      if (confirm("Удалить " + text + "?")) {
        onDelete();
      }
    });

    row.appendChild(label);
    row.appendChild(deleteButton);

    manageList.appendChild(row);
  }


  // Контакты
  const contactsTitle = document.createElement("h3");

  contactsTitle.textContent = "👤 Контакты";

  manageList.appendChild(contactsTitle);


  state.contacts.forEach((contact, index) => {
    addRow("📞 " + contact.name, () => {
      const deleted = state.contacts.splice(index, 1);

      if (!saveData()) {
        state.contacts.splice(index, 0, ...deleted);
        return;
      }

      renderAll();

      showAddMessage("Контакт удалён.");
    });
  });


  // Приложения
  const appsTitle = document.createElement("h3");

  appsTitle.textContent = "📱 Приложения и сайты";

  manageList.appendChild(appsTitle);


  state.apps.forEach((app, index) => {
    addRow(app.name, () => {
      const deleted = state.apps.splice(index, 1);

      if (!saveData()) {
        state.apps.splice(index, 0, ...deleted);
        return;
      }

      renderAll();

      showAddMessage("Приложение удалено.");
    });
  });
}


/* ==========================================
   11. ОБНОВЛЕНИЕ СТРАНИЦЫ
========================================== */

function renderAll() {
  renderGreeting();
  renderApps();
  renderContacts();
  renderManageList();
}


/* ==========================================
   12. ЭКРАН ЗВОНКА
========================================== */

function openCall(contact) {
  closeAllScreens();

  mainScreen.classList.add("hidden");

  callName.textContent = contact.name;
  callNumber.textContent = contact.number;

  callLink.href = "tel:" + contact.number;

  callScreen.classList.remove("hidden");
}


function closeCall() {
  goHome();
}


document.getElementById("hang-up")
  ?.addEventListener("click", closeCall);


/* ==========================================
   13. ПРОФИЛЬ
========================================== */

profileInput.addEventListener("input", () => {
  const previousName = state.profileName;

  state.profileName = profileInput.value.trim();

  if (!saveData()) {
    state.profileName = previousName;
  }

  renderGreeting();
});


/* ==========================================
   14. НОМЕР ТЕЛЕФОНА
========================================== */

phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value
    .replace(/\D/g, "")
    .slice(0, 9);
});


/* ==========================================
   15. ДОБАВЛЕНИЕ КОНТАКТА
========================================== */

const addContactBtn = document.getElementById("add-contact");


addContactBtn?.addEventListener("click", async () => {

  const nameInput = document.getElementById("c-name");
  const wordsInput = document.getElementById("c-words");
  const photoInput = document.getElementById("c-photo");

  const name = nameInput.value.trim();

  const digits = phoneInput.value
    .replace(/\D/g, "")
    .slice(0, 9);

  const extra = wordsInput.value;

  const file = photoInput.files[0];


  if (!name) {
    showAddMessage("Введите имя контакта.", true);

    nameInput.focus();
    return;
  }


  if (digits.length !== 9) {
    showAddMessage(
      "Введите ровно 9 цифр после +998.",
      true
    );

    phoneInput.focus();
    return;
  }


  const number = "+998" + digits;


  const exists = state.contacts.some(contact =>
    contact.number === number ||
    normalize(contact.name) === normalize(name)
  );


  if (exists) {
    showAddMessage(
      "Такой контакт уже существует.",
      true
    );

    return;
  }


  addContactBtn.disabled = true;
  addContactBtn.textContent = "Сохраняю...";


  try {
    const photo = await readPhoto(file);

    const newContact = {
      name: name,
      number: number,
      photo: photo,
      words: wordsFrom(name, extra)
    };


    state.contacts.push(newContact);


    if (!saveData()) {
      state.contacts.pop();
      return;
    }


    renderAll();

    nameInput.value = "";
    phoneInput.value = "";
    wordsInput.value = "";
    photoInput.value = "";

    showAddMessage(
      "Контакт «" + name + "» добавлен."
    );

  } catch (error) {
    console.error(error);

    showAddMessage(
      "Ошибка добавления контакта.",
      true
    );

  } finally {
    addContactBtn.disabled = false;
    addContactBtn.textContent = "Добавить контакт";
  }
});


/* ==========================================
   16. ДОБАВЛЕНИЕ ПРИЛОЖЕНИЯ
========================================== */

const addAppBtn = document.getElementById("add-app");


addAppBtn?.addEventListener("click", () => {

  const nameInput = document.getElementById("a-name");
  const urlInput = document.getElementById("a-url");
  const wordsInput = document.getElementById("a-words");

  const name = nameInput.value.trim();

  const url = cleanUrl(urlInput.value);

  const extra = wordsInput.value;


  if (!name) {
    showAddMessage(
      "Введите название приложения.",
      true
    );

    nameInput.focus();
    return;
  }


  if (!url) {
    showAddMessage(
      "Введите правильную ссылку.",
      true
    );

    urlInput.focus();
    return;
  }


  const exists = state.apps.some(app =>
    normalize(app.name) === normalize(name) ||
    app.url === url
  );


  if (exists) {
    showAddMessage(
      "Это приложение уже добавлено.",
      true
    );

    return;
  }


  const newApp = {
    name: name,
    url: url,
    words: wordsFrom(name, extra)
  };


  state.apps.push(newApp);


  if (!saveData()) {
    state.apps.pop();
    return;
  }


  renderAll();

  nameInput.value = "";
  urlInput.value = "";
  wordsInput.value = "";

  showAddMessage(
    "Приложение «" + name + "» добавлено."
  );
});


/* ==========================================
   17. GOOGLE И СИНХРОНИЗАЦИЯ
   (скрыты, пока SHOW_ACCOUNT_FEATURES = false)
========================================== */

document.getElementById("google-signin")
  ?.addEventListener("click", () => {

    accountStatus.textContent =
      "Для входа через Google необходимо подключить Firebase Authentication.";

  });


document.getElementById("google-signout")
  ?.addEventListener("click", () => {

    accountStatus.textContent =
      "Google Authentication пока не подключён.";

  });


document.getElementById("sync-btn")
  ?.addEventListener("click", () => {

    syncStatus.textContent =
      "Облачная синхронизация пока не настроена. Данные хранятся на этом устройстве.";

  });


/* ==========================================
   18. ПОИСК ПО ПОХОЖЕСТИ СЛОВ
========================================== */

function distance(a, b) {
  const dp = Array.from(
    { length: a.length + 1 },
    (_, i) => [i]
  );


  for (let j = 1; j <= b.length; j++) {
    dp[0][j] = j;
  }


  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {

      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] +
          (a[i - 1] === b[j - 1] ? 0 : 1)
      );

    }
  }


  return dp[a.length][b.length];
}


function matches(phrase, word) {
  phrase = normalize(phrase);
  word = normalize(word);

  if (!phrase || !word) return false;

  if (phrase === word) return true;

  const parts = phrase.split(" ");

  if (parts.includes(word)) return true;

  if (phrase.includes(word) && word.length >= 4) {
    return true;
  }


  const limit =
    word.length <= 4 ? 0 :
    word.length <= 7 ? 1 : 2;


  if (limit === 0) return false;


  return parts.some(part =>
    distance(part, word) <= limit
  );
}


// Есть ли в фразе одно из слов списка.
// Вместо \b, который не работает с русскими буквами.
function hasAnyWord(phrase, list) {
  return phrase
    .split(" ")
    .some(word => list.includes(word));
}


/* ==========================================
   19. ГОЛОСОВОЙ ОТВЕТ
========================================== */

function speak(text, onDone) {
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;

    if (onDone) onDone();
  };

  if (!("speechSynthesis" in window)) {
    finish();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = "ru-RU";
  utterance.rate = 0.9;

  utterance.onend = finish;
  utterance.onerror = finish;

  window.speechSynthesis.speak(utterance);

  // Запасной вариант, если озвучка зависла.
  if (onDone) {
    setTimeout(finish, 3000);
  }
}



/* ==========================================
   20. УЛУЧШЕННАЯ ОБРАБОТКА ГОЛОСОВЫХ КОМАНД
========================================== */

// Дополнительные варианты произношения приложений.
const APP_ALIASES = {
  "youtube": [
    "ютуб",
    "ютюб",
    "ютьюб",
    "ю туб",
    "ю тьюб",
    "youtube",
    "you tube"
  ],

  "telegram": [
    "телеграм",
    "телеграмм",
    "телега",
    "телегу",
    "телеграмма",
    "telegram"
  ],

  "instagram": [
    "инстаграм",
    "инстаграмм",
    "инста",
    "инсту",
    "instagram"
  ]
};


// Оцениваем совпадение произнесённого слова.
function getMatchScore(phrase, word) {
  phrase = normalize(phrase);
  word = normalize(word);

  if (!phrase || !word) return 0;

  if (phrase === word) return 100;

  if (phrase.includes(word) && word.length >= 4) {
    return 90;
  }

  const parts = phrase.split(" ");

  if (parts.includes(word)) return 95;

  const limit =
    word.length <= 4 ? 0 :
    word.length <= 7 ? 1 : 2;

  if (limit === 0) return 0;

  const similar = parts.some(part =>
    distance(part, word) <= limit
  );

  return similar ? 60 : 0;
}


// Поиск контакта.
function findContact(phrases) {
  for (const phrase of phrases) {
    const person = state.contacts.find(contact =>
      contact.words.some(word =>
        matches(phrase, word)
      )
    );

    if (person) return person;
  }

  return null;
}


// Поиск приложения с учётом вариантов произношения.
function findApp(phrases) {
  let bestApp = null;
  let bestScore = 0;

  for (const phrase of phrases) {
    for (const app of state.apps) {

      const aliases = [
        app.name,
        ...(app.words || []),
        ...(APP_ALIASES[normalize(app.name)] || [])
      ];

      for (const alias of aliases) {
        const score = getMatchScore(phrase, alias);

        if (score > bestScore) {
          bestScore = score;
          bestApp = app;
        }
      }
    }
  }

  // Не открываем приложение при слишком слабом совпадении.
  return bestScore >= 60 ? bestApp : null;
}


// Поиск слова или фразы в команде.
function containsCommand(phrases, commands) {
  return phrases.some(phrase =>
    commands.some(command => {
      const normalized = normalize(command);

      return phrase === normalized ||
        phrase.includes(normalized);
    })
  );
}


// Попытка позвонить контакту.
function tryContact(phrases) {
  const person = findContact(phrases);

  if (!person) return false;

  openCall(person);

  speak(
    "Позвонить " + person.name +
    "? Нажмите зелёную кнопку."
  );

  return true;
}


// Попытка открыть приложение.
function tryApp(phrases) {
  const app = findApp(phrases);

  if (!app) return false;

  statusBox.textContent = "Открываю " + app.name;

  speak("Открываю " + app.name, () => {
    window.location.href = app.url;
  });

  return true;
}


// Подсказка, если команда не распознана.
function notFoundHint() {
  const examples = [
    state.apps[0]?.name,
    state.contacts[0]?.name
  ].filter(Boolean).join(" или ");

  return examples
    ? "Не поняла. Скажите, например: " + examples + "."
    : "Не поняла команду. Попробуйте ещё раз.";
}


// Главная обработка команд.
function handleSpeech(options) {

  const phrases = [
    ...new Set(
      options
        .map(normalize)
        .filter(Boolean)
    )
  ];

  if (phrases.length === 0) {
    speak("Повторите, пожалуйста.");
    return;
  }


  // 1. Открытие настроек.
  const settingsCommand = containsCommand(
    phrases,
    [
      "настройки",
      "настройку",
      "настройках",
      "параметры"
    ]
  );

  if (settingsCommand) {
    openSettings();

    speak("Открываю настройки.");
    return;
  }


  // 2. Возвращение на главный экран.
  const homeCommand = containsCommand(
    phrases,
    [
      "домой",
      "главный экран",
      "вернись домой",
      "вернись на главный экран",
      "назад"
    ]
  );

  if (homeCommand) {
    goHome();

    speak("Возвращаюсь на главный экран.");
    return;
  }


  // 3. Определяем намерение пользователя.
  const callIntent = phrases.some(phrase =>
    hasAnyWord(phrase, CALL_WORDS)
  );

  const openIntent = phrases.some(phrase =>
    hasAnyWord(phrase, OPEN_WORDS)
  );


  // Если пользователь говорит «открой»,
  // сначала ищем приложение.
  const steps = openIntent && !callIntent
    ? [tryApp, tryContact]
    : [tryContact, tryApp];


  for (const step of steps) {
    if (step(phrases)) return;
  }


  // 4. Если ничего не найдено.
  statusBox.textContent = notFoundHint();

  speak("Не удалось найти. Повторите команду.");
}



/* ==========================================
   21. УЛУЧШЕННОЕ РАСПОЗНАВАНИЕ РЕЧИ
========================================== */

const Recognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;


if (!Recognition) {

  statusBox.textContent =
    "Голос не работает в этом браузере. Откройте Chrome.";

  micBtn.disabled = true;

  micBtn.setAttribute(
    "aria-label",
    "Голосовое управление недоступно"
  );

} else {

  const rec = new Recognition();

  // Распознавание на русском языке.
  rec.lang = "ru-RU";

  rec.continuous = false;
  rec.interimResults = false;

  // Запрашиваем больше вариантов распознавания.
  rec.maxAlternatives = 10;

  let listening = false;


  statusBox.textContent =
    "Нажмите микрофон и произнесите команду.";


  micBtn.setAttribute(
    "aria-label",
    "Начать голосовое управление"
  );


  // Нажатие на микрофон.
  micBtn.addEventListener("click", () => {

    if (listening) {
      rec.stop();
      return;
    }


    // Останавливаем голос помощника.
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }


    try {
      rec.start();

    } catch (error) {

      statusBox.textContent =
        "Не удалось включить микрофон. Попробуйте ещё раз.";

      console.error("Ошибка запуска:", error);
    }
  });


  // Начало прослушивания.
  rec.addEventListener("start", () => {

    listening = true;

    micBtn.classList.add("is-listening");

    micBtn.setAttribute(
      "aria-label",
      "Идёт прослушивание. Нажмите, чтобы остановить."
    );

    statusBox.textContent =
      "Я вас слушаю. Говорите.";

  });


  // Завершение прослушивания.
  rec.addEventListener("end", () => {

    listening = false;

    micBtn.classList.remove("is-listening");

    micBtn.setAttribute(
      "aria-label",
      "Начать голосовое управление"
    );

  });


  // Получение вариантов распознавания.
  rec.addEventListener("result", event => {

    const result = event.results[event.resultIndex];

    const options = Array.from(result)
      .map(item => normalize(item.transcript))
      .filter(Boolean);


    if (options.length === 0) {
      statusBox.textContent =
        "Не удалось разобрать речь. Попробуйте ещё раз.";

      return;
    }


    statusBox.textContent =
      "Вы сказали: " + options[0];


    console.log("Все варианты распознавания:", options);

    handleSpeech(options);

  });


  // Обработка ошибок.
  rec.addEventListener("error", event => {

    listening = false;

    micBtn.classList.remove("is-listening");


    if (event.error === "not-allowed") {

      statusBox.textContent =
        "Разрешите доступ к микрофону.";

    } else if (event.error === "no-speech") {

      statusBox.textContent =
        "Я не услышала команду. Попробуйте ещё раз.";

    } else if (event.error === "network") {

      statusBox.textContent =
        "Проблема с распознаванием. Проверьте интернет.";

    } else {

      statusBox.textContent =
        "Не удалось распознать речь. Попробуйте ещё раз.";

    }


    console.error("Ошибка распознавания:", event.error);

  });

}



/* ==========================================
   22. ЗАПУСК ПОМОЩНИКА
========================================== */

hideUnfinishedFeatures();

renderAll();


/* ==========================================
   23. РЕГИСТРАЦИЯ SERVICE WORKER
========================================== */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then(registration => {
        console.log(
          "PWA успешно подключено:",
          registration.scope
        );
      })
      .catch(error => {
        console.error(
          "Ошибка Service Worker:",
          error
        );
      });
  });
}
