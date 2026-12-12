(() => {
  const immersivePaths = new Set([
    "/planet-tracker.html",
    "/rock-detector.html",
    "/solar-system-game.html",
    "/space-game.html"
  ]);
  const themeKey = "gk-space-theme";
  const savedPagesKey = "gk-space-saved-pages";
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const storedTheme = localStorage.getItem(themeKey);

  function applyTheme(theme) {
    document.body.dataset.appTheme = theme;
    const themeButton = document.getElementById("app-theme-toggle");
    if (themeButton) {
      themeButton.textContent = theme === "dark" ? "Use light theme" : "Use dark theme";
      themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    }
  }

  applyTheme(storedTheme === "dark" || storedTheme === "light" ? storedTheme : systemTheme);

  if (!immersivePaths.has(location.pathname)) {
    const dock = document.createElement("details");
    dock.className = "app-dock";
    dock.innerHTML = `
      <summary aria-label="Open app tools">✦ <span>App tools</span></summary>
      <div class="app-panel">
        <h2>Make it yours</h2>
        <button id="app-save-page" type="button" aria-pressed="false">Save this page</button>
        <button id="app-theme-toggle" type="button">Use dark theme</button>
        <button id="app-install" type="button" hidden>Install app</button>
        <p id="app-connection" role="status" aria-live="polite"></p>
        <h3>Saved pages</h3>
        <ul id="app-saved-pages"></ul>
      </div>
    `;
    document.body.append(dock);

    const saveButton = document.getElementById("app-save-page");
    const savedList = document.getElementById("app-saved-pages");
    const installButton = document.getElementById("app-install");
    const connectionStatus = document.getElementById("app-connection");
    let installPrompt;
    const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    function readSavedPages() {
      const stored = localStorage.getItem(savedPagesKey);
      if (!stored) return [];

      try {
        const pages = JSON.parse(stored);
        return Array.isArray(pages)
          ? pages.filter(page => {
            if (!page || typeof page.title !== "string" || typeof page.url !== "string" || !page.url.startsWith("/")) return false;
            return new URL(page.url, location.origin).origin === location.origin;
          })
          : [];
      } catch {
        return [];
      }
    }

    let savedPages = readSavedPages();
    const currentUrl = location.pathname + location.search + location.hash;

    function savePages() {
      localStorage.setItem(savedPagesKey, JSON.stringify(savedPages));
    }

    function renderSavedPages() {
      savedList.replaceChildren();
      const isSaved = savedPages.some(page => page.url === currentUrl);
      saveButton.textContent = isSaved ? "Remove saved page" : "Save this page";
      saveButton.setAttribute("aria-pressed", String(isSaved));

      if (!savedPages.length) {
        const empty = document.createElement("li");
        empty.textContent = "No saved pages yet.";
        savedList.append(empty);
        return;
      }

      savedPages.forEach(page => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const removeButton = document.createElement("button");
        link.href = page.url;
        link.textContent = page.title;
        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.setAttribute("aria-label", `Remove ${page.title} from saved pages`);
        removeButton.addEventListener("click", () => {
          savedPages = savedPages.filter(savedPage => savedPage.url !== page.url);
          savePages();
          renderSavedPages();
        });
        item.append(link, removeButton);
        savedList.append(item);
      });
    }

    saveButton.addEventListener("click", () => {
      if (savedPages.some(page => page.url === currentUrl)) {
        savedPages = savedPages.filter(page => page.url !== currentUrl);
      } else {
        savedPages.push({ title: document.title || "Saved page", url: currentUrl });
      }
      savePages();
      renderSavedPages();
    });

    document.getElementById("app-theme-toggle").addEventListener("click", () => {
      const nextTheme = document.body.dataset.appTheme === "dark" ? "light" : "dark";
      localStorage.setItem(themeKey, nextTheme);
      applyTheme(nextTheme);
    });

    function updateConnectionStatus() {
      connectionStatus.textContent = navigator.onLine
        ? "Online · public study pages are available offline after they load."
        : "Offline · saved study pages are still available.";
    }
    window.addEventListener("online", updateConnectionStatus);
    window.addEventListener("offline", updateConnectionStatus);
    updateConnectionStatus();
    renderSavedPages();
    if (isAppleMobile && !navigator.standalone) {
      installButton.textContent = "Install instructions";
      installButton.hidden = false;
    }

    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
      installButton.hidden = false;
    });
    installButton.addEventListener("click", async () => {
      if (!installPrompt) {
        connectionStatus.textContent = "In Safari, tap Share, then choose Add to Home Screen.";
        return;
      }
      await installPrompt.prompt();
      installPrompt = null;
      installButton.hidden = true;
    });
    window.addEventListener("appinstalled", () => {
      installPrompt = null;
      installButton.hidden = true;
    });
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/sw.js").catch(error => {
      console.error("The offline app could not be started.", error);
    });
  }
})();
