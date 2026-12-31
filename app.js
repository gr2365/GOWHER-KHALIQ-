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
    const app = document.createElement("div");
    app.className = "app-shell";
    app.innerHTML = `
      <section class="app-panel" id="app-panel" aria-label="App tools" hidden>
        <div class="app-panel-header">
          <div><span class="app-panel-eyebrow">GOWHER KHALIQ SPACE</span><h2 id="app-panel-title">Saved pages</h2></div>
          <button class="app-panel-close" id="app-panel-close" type="button" aria-label="Close app panel">×</button>
        </div>
        <div id="app-panel-content"></div>
      </section>
      <nav class="app-tabbar" aria-label="App navigation">
        <a class="app-tab" data-tab="home" href="/" aria-label="Home">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2v-9Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Home</span>
        </a>
        <a class="app-tab" data-tab="explore" href="/#sheets" aria-label="Explore">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7" stroke="currentColor" stroke-width="1.7"/><path d="m16 16 5 5M10.8 7.5v6.6m-3.3-3.3h6.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>Explore</span>
        </a>
        <button class="app-tab" data-tab="saved" type="button" aria-label="Saved pages" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 3.8h12a1.5 1.5 0 0 1 1.5 1.5v16L12 17l-7.5 4.3v-16A1.5 1.5 0 0 1 6 3.8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span>Saved</span>
        </button>
        <button class="app-tab" data-tab="account" type="button" aria-label="Account" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.5" stroke="currentColor" stroke-width="1.7"/><path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>Account</span>
          <span class="account-indicator" id="app-account-indicator" hidden></span>
        </button>
      </nav>
    `;
    document.body.append(app);

    const panel = document.getElementById("app-panel");
    const panelTitle = document.getElementById("app-panel-title");
    const panelContent = document.getElementById("app-panel-content");
    const savedTab = app.querySelector('[data-tab="saved"]');
    const accountTab = app.querySelector('[data-tab="account"]');
    const closeButton = document.getElementById("app-panel-close");
    const installButton = document.createElement("button");
    const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let installPrompt;
    let currentUser = null;
    let currentAuth = null;
    let authFailure = "";
    let selectedTab = "";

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

    function setTabState(tab) {
      [savedTab, accountTab].forEach(button => {
        const active = button.dataset.tab === tab && !panel.hidden;
        button.classList.toggle("active", active);
        button.setAttribute("aria-expanded", String(active));
      });
    }

    function closePanel() {
      panel.hidden = true;
      selectedTab = "";
      setTabState("");
    }

    function makeButton(label, className, onClick) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.textContent = label;
      button.addEventListener("click", onClick);
      return button;
    }

    function makeLink(title, url, description) {
      const link = document.createElement("a");
      link.className = "app-quick-link";
      link.href = url;
      const heading = document.createElement("strong");
      heading.textContent = title;
      const text = document.createElement("span");
      text.textContent = description;
      link.append(heading, text);
      return link;
    }

    function addQuickLinks(container, links) {
      const grid = document.createElement("div");
      grid.className = "app-quick-links";
      links.forEach(item => grid.append(makeLink(...item)));
      container.append(grid);
    }

    function renderSavedPages() {
      panelContent.replaceChildren();
      const heading = document.createElement("div");
      heading.className = "app-section-heading";
      const title = document.createElement("h3");
      title.textContent = "Your reading list";
      const saveCurrent = makeButton(
        savedPages.some(page => page.url === currentUrl) ? "Remove this page" : "Save this page",
        "app-secondary-button",
        () => {
          if (savedPages.some(page => page.url === currentUrl)) {
            savedPages = savedPages.filter(page => page.url !== currentUrl);
          } else {
            savedPages.push({ title: document.title || "Saved page", url: currentUrl });
          }
          savePages();
          renderSavedPages();
        }
      );
      heading.append(title, saveCurrent);
      panelContent.append(heading);

      if (!savedPages.length) {
        const empty = document.createElement("p");
        empty.className = "app-empty-state";
        empty.textContent = "Save notes, activities, and other pages to find them here.";
        panelContent.append(empty);
        return;
      }

      const list = document.createElement("ul");
      list.className = "app-saved-list";
      savedPages.forEach(page => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const remove = makeButton("Remove", "app-remove-button", () => {
          savedPages = savedPages.filter(savedPage => savedPage.url !== page.url);
          savePages();
          renderSavedPages();
        });
        link.href = page.url;
        link.textContent = page.title;
        item.append(link, remove);
        list.append(item);
      });
      panelContent.append(list);
    }

    function updateAccountIndicator() {
      document.getElementById("app-account-indicator").hidden = !currentUser;
    }

    function renderAccount() {
      panelContent.replaceChildren();
      updateAccountIndicator();

      if (currentUser) {
        const profile = document.createElement("div");
        profile.className = "app-profile-card";
        const avatar = document.createElement("div");
        avatar.className = "app-avatar";
        avatar.textContent = (currentUser.displayName || currentUser.email || "G").trim().charAt(0).toUpperCase();
        const details = document.createElement("div");
        details.className = "app-profile-details";
        const name = document.createElement("strong");
        name.textContent = currentUser.displayName || "Welcome back";
        const email = document.createElement("span");
        email.textContent = currentUser.email || "Signed-in account";
        details.append(name, email);
        profile.append(avatar, details);
        panelContent.append(profile);

        const signOut = makeButton("Sign out", "app-secondary-button app-signout-button", async () => {
          signOut.disabled = true;
          signOut.textContent = "Signing out…";
          try {
            await currentAuth.signOut();
          } catch (error) {
            console.error("Could not sign out.", error);
            const status = panelContent.querySelector(".app-account-status");
            status.textContent = "Could not sign out. Check your connection and try again.";
            status.dataset.state = "error";
            signOut.disabled = false;
            signOut.textContent = "Sign out";
          }
        });
        panelContent.append(signOut);
      } else {
        const message = document.createElement("p");
        message.className = "app-empty-state";
        message.textContent = authFailure || "Sign in to see your account and access member features.";
        panelContent.append(message);
        const authLinks = document.createElement("div");
        authLinks.className = "app-auth-actions";
        authLinks.append(
          makeLink("Sign in", "/login.html", "Continue to your account"),
          makeLink("Create account", "/signup.html", "Join the learning space")
        );
        panelContent.append(authLinks);
      }

      const settingsTitle = document.createElement("h3");
      settingsTitle.className = "app-settings-title";
      settingsTitle.textContent = "App settings";
      panelContent.append(settingsTitle);

      const settings = document.createElement("div");
      settings.className = "app-settings";
      const themeButton = makeButton(
        document.body.dataset.appTheme === "dark" ? "Use light theme" : "Use dark theme",
        "app-secondary-button",
        () => {
          const nextTheme = document.body.dataset.appTheme === "dark" ? "light" : "dark";
          localStorage.setItem(themeKey, nextTheme);
          applyTheme(nextTheme);
          themeButton.textContent = nextTheme === "dark" ? "Use light theme" : "Use dark theme";
        }
      );
      themeButton.id = "app-theme-toggle";
      themeButton.setAttribute("aria-pressed", String(document.body.dataset.appTheme === "dark"));
      settings.append(themeButton);

      if (isAppleMobile && !navigator.standalone) {
        installButton.textContent = "Add to Home Screen";
        installButton.hidden = false;
      }
      if (!installButton.hidden) settings.append(installButton);

      const status = document.createElement("p");
      status.className = "app-account-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.textContent = navigator.onLine
        ? "Online · public study pages are available offline after loading."
        : "Offline · cached study pages are available.";
      settings.append(status);
      panelContent.append(settings);
    }

    function openPanel(tab) {
      selectedTab = tab;
      panel.hidden = false;
      panelTitle.textContent = tab === "account" ? "Your account" : "Saved pages";
      setTabState(tab);
      if (tab === "account") renderAccount();
      else renderSavedPages();
    }

    function loadScript(src) {
      return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load authentication service."));
        document.head.append(script);
      });
    }

    async function getFirebaseAuth() {
      if (!window.firebase) {
        await loadScript("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
      }
      if (!window.firebase.auth) {
        await loadScript("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js");
      }
      const config = {
        apiKey: "AIzaSyBGsr9puGVC1qXOl2VAllIDP__hjSIuS2o",
        authDomain: "space-f58de.firebaseapp.com",
        projectId: "space-f58de",
        storageBucket: "space-f58de.firebasestorage.app",
        messagingSenderId: "1025061659875",
        appId: "1:1025061659875:web:e5546d3b89d6e90a8dd1d6",
        measurementId: "G-64V1MSL3FX"
      };
      const firebaseApp = window.firebase.apps.length
        ? window.firebase.app()
        : window.firebase.initializeApp(config);
      return firebaseApp.auth();
    }

    app.querySelectorAll("[data-tab]").forEach(button => {
      if (button.tagName === "A") return;
      button.addEventListener("click", () => {
        if (!panel.hidden && selectedTab === button.dataset.tab) {
          closePanel();
          return;
        }
        openPanel(button.dataset.tab);
      });
    });

    closeButton.addEventListener("click", closePanel);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) closePanel();
    });

    installButton.type = "button";
    installButton.className = "app-secondary-button";
    installButton.hidden = true;
    installButton.addEventListener("click", async () => {
      const status = panelContent.querySelector(".app-account-status");
      if (!installPrompt) {
        if (isAppleMobile) status.textContent = "In Safari, tap Share, then choose Add to Home Screen.";
        return;
      }
      try {
        await installPrompt.prompt();
        installPrompt = null;
        installButton.hidden = true;
      } catch (error) {
        console.error("Could not start app installation.", error);
        status.textContent = "Could not open the install prompt. Use your browser menu to install this app.";
      }
    });

    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
      if (selectedTab === "account") renderAccount();
    });
    window.addEventListener("appinstalled", () => {
      installPrompt = null;
      installButton.hidden = true;
      if (selectedTab === "account") renderAccount();
    });
    window.addEventListener("online", () => {
      if (selectedTab === "account") renderAccount();
    });
    window.addEventListener("offline", () => {
      if (selectedTab === "account") renderAccount();
    });

    getFirebaseAuth().then(auth => {
      currentAuth = auth;
      auth.onAuthStateChanged(user => {
        currentUser = user;
        authFailure = "";
        updateAccountIndicator();
        if (selectedTab === "account") renderAccount();
      });
    }).catch(error => {
      console.error("Could not load account status.", error);
      authFailure = "Account details are unavailable right now. You can still open sign in or create an account.";
      if (selectedTab === "account") renderAccount();
    });

    if (location.hash === "#sheets") {
      app.querySelector('[data-tab="explore"]').classList.add("active");
    } else if (location.pathname === "/" || location.pathname === "/index.html") {
      app.querySelector('[data-tab="home"]').classList.add("active");
    }
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/sw.js").catch(error => {
      console.error("The offline app could not be started.", error);
    });
  }
})();
