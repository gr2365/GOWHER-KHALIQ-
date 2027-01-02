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
      themeButton.textContent = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
      themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    }
  }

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

  function savePages(pages) {
    localStorage.setItem(savedPagesKey, JSON.stringify(pages));
  }

  function renderSavedPage() {
    const container = document.getElementById("app-saved-content");
    if (!container) return;

    let pages = readSavedPages();
    const params = new URLSearchParams(location.search);
    const requestedUrl = params.get("add");
    if (requestedUrl && requestedUrl.startsWith("/")) {
      const pageUrl = new URL(requestedUrl, location.origin);
      if (pageUrl.origin === location.origin && !pages.some(page => page.url === requestedUrl)) {
        pages = [...pages, {
          title: params.get("title") || "Saved page",
          url: requestedUrl
        }];
        savePages(pages);
      }
      history.replaceState(null, "", location.pathname);
    }

    container.replaceChildren();
    const heading = document.createElement("div");
    heading.className = "app-section-heading";
    const title = document.createElement("h2");
    title.textContent = "Your reading list";
    const pageCount = document.createElement("span");
    pageCount.className = "app-count";
    pageCount.textContent = `${pages.length} ${pages.length === 1 ? "page" : "pages"}`;
    heading.append(title, pageCount);
    container.append(heading);

    if (!pages.length) {
      const empty = document.createElement("div");
      empty.className = "app-empty-card";
      const icon = document.createElement("span");
      icon.className = "app-empty-icon";
      icon.textContent = "✦";
      const message = document.createElement("p");
      message.textContent = "Pages you save will be ready here whenever you want to return.";
      const explore = document.createElement("a");
      explore.className = "app-button app-button-primary";
      explore.href = "/explore.html";
      explore.textContent = "Explore learning tools";
      empty.append(icon, message, explore);
      container.append(empty);
      return;
    }

    const list = document.createElement("ul");
    list.className = "app-saved-list";
    pages.forEach(page => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "app-saved-link";
      link.href = page.url;
      const pageTitle = document.createElement("strong");
      pageTitle.textContent = page.title;
      const pageUrl = document.createElement("span");
      pageUrl.textContent = page.url;
      link.append(pageTitle, pageUrl);

      const remove = document.createElement("button");
      remove.className = "app-button app-button-quiet";
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${page.title} from saved pages`);
      remove.addEventListener("click", () => {
        savePages(pages.filter(savedPage => savedPage.url !== page.url));
        renderSavedPage();
      });
      item.append(link, remove);
      list.append(item);
    });
    container.append(list);
  }

  function renderAccountPage() {
    const container = document.getElementById("app-account-content");
    if (!container) return;

    const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let installPrompt;

    function renderSettings() {
      const settings = document.getElementById("app-settings");
      if (!settings) return;
      settings.replaceChildren();

      const themeButton = document.createElement("button");
      themeButton.className = "app-button app-button-secondary";
      themeButton.id = "app-theme-toggle";
      themeButton.type = "button";
      themeButton.textContent = document.body.dataset.appTheme === "dark" ? "Switch to light theme" : "Switch to dark theme";
      themeButton.setAttribute("aria-pressed", String(document.body.dataset.appTheme === "dark"));
      themeButton.addEventListener("click", () => {
        const nextTheme = document.body.dataset.appTheme === "dark" ? "light" : "dark";
        localStorage.setItem(themeKey, nextTheme);
        applyTheme(nextTheme);
      });
      settings.append(themeButton);

      const installButton = document.createElement("button");
      installButton.className = "app-button app-button-secondary";
      installButton.type = "button";
      installButton.textContent = isAppleMobile && !navigator.standalone ? "Add to Home Screen" : "Install app";
      installButton.hidden = !installPrompt && !(isAppleMobile && !navigator.standalone);
      installButton.addEventListener("click", async () => {
        const status = document.getElementById("app-account-status");
        if (!installPrompt) {
          status.textContent = isAppleMobile
            ? "In Safari, tap Share, then choose Add to Home Screen."
            : "Use your browser menu to install this app.";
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
      settings.append(installButton);

      const status = document.createElement("p");
      status.className = "app-status";
      status.id = "app-account-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.textContent = navigator.onLine
        ? "Online · public learning pages are available offline after loading."
        : "Offline · cached public learning pages are available.";
      settings.append(status);
    }

    function renderSignedOut(errorMessage = "") {
      container.replaceChildren();
      const card = document.createElement("section");
      card.className = "app-account-card";
      const avatar = document.createElement("div");
      avatar.className = "app-account-avatar";
      avatar.textContent = "✦";
      const title = document.createElement("h2");
      title.textContent = "Your learning space";
      const message = document.createElement("p");
      message.textContent = errorMessage || "Sign in to manage your account and continue your learning journey.";
      const actions = document.createElement("div");
      actions.className = "app-account-actions";
      const signIn = document.createElement("a");
      signIn.className = "app-button app-button-primary";
      signIn.href = "/login.html";
      signIn.textContent = "Sign in";
      const signUp = document.createElement("a");
      signUp.className = "app-button app-button-secondary";
      signUp.href = "/signup.html";
      signUp.textContent = "Create account";
      actions.append(signIn, signUp);
      card.append(avatar, title, message, actions);
      container.replaceChildren(card);
      renderSettings();
    }

    function renderSignedIn(user, auth) {
      container.replaceChildren();
      const card = document.createElement("section");
      card.className = "app-account-card";
      const avatar = document.createElement("div");
      avatar.className = "app-account-avatar";
      avatar.textContent = (user.displayName || user.email || "G").trim().charAt(0).toUpperCase();
      const title = document.createElement("h2");
      title.textContent = user.displayName || "Welcome back";
      const email = document.createElement("p");
      email.textContent = user.email || "Signed-in account";
      const badge = document.createElement("span");
      badge.className = "app-account-badge";
      badge.textContent = "Signed in";
      const signOut = document.createElement("button");
      signOut.className = "app-button app-button-secondary";
      signOut.type = "button";
      signOut.textContent = "Sign out";
      signOut.addEventListener("click", async () => {
        signOut.disabled = true;
        signOut.textContent = "Signing out…";
        try {
          await auth.signOut();
        } catch (error) {
          console.error("Could not sign out.", error);
          const status = document.getElementById("app-account-status");
          status.textContent = "Could not sign out. Check your connection and try again.";
          status.dataset.state = "error";
          signOut.disabled = false;
          signOut.textContent = "Sign out";
        }
      });
      card.append(avatar, badge, title, email, signOut);
      container.replaceChildren(card);
      renderSettings();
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

    renderSignedOut("Checking your account…");
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
      renderSettings();
    });
    window.addEventListener("appinstalled", () => {
      installPrompt = null;
      renderSettings();
    });
    window.addEventListener("online", renderSettings);
    window.addEventListener("offline", renderSettings);

    getFirebaseAuth().then(auth => {
      auth.onAuthStateChanged(user => {
        if (user) renderSignedIn(user, auth);
        else renderSignedOut();
      });
    }).catch(error => {
      console.error("Could not load account status.", error);
      renderSignedOut("Account details are unavailable right now. You can still sign in or create an account.");
    });
  }

  applyTheme(storedTheme === "dark" || storedTheme === "light" ? storedTheme : systemTheme);

  if (!immersivePaths.has(location.pathname)) {
    document.body.classList.add("has-app-tabs");
    const tabs = [
      { id: "home", label: "Home", href: "/", icon: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2v-9Z"/>' },
      { id: "explore", label: "Explore", href: "/explore.html", icon: '<circle cx="10.8" cy="10.8" r="7"/><path d="m16 16 5 5M10.8 7.5v6.6m-3.3-3.3h6.6"/>' },
      { id: "saved", label: "Saved", href: "/saved.html", icon: '<path d="M6 3.8h12a1.5 1.5 0 0 1 1.5 1.5v16L12 17l-7.5 4.3v-16A1.5 1.5 0 0 1 6 3.8Z"/>' },
      { id: "account", label: "Account", href: "/account.html", icon: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>' }
    ];
    const nav = document.createElement("nav");
    nav.className = "app-tabbar";
    nav.setAttribute("aria-label", "App navigation");
    tabs.forEach(tab => {
      const link = document.createElement("a");
      link.className = "app-tab";
      if (tab.id === "saved" && location.pathname !== "/saved.html") {
        const savedUrl = new URL(tab.href, location.origin);
        savedUrl.searchParams.set("add", location.pathname + location.search + location.hash);
        savedUrl.searchParams.set("title", document.title || "Saved page");
        link.href = savedUrl.pathname + savedUrl.search;
      } else {
        link.href = tab.href;
      }
      link.setAttribute("aria-label", tab.label);
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("fill", "none");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = tab.icon;
      icon.querySelectorAll("path,circle").forEach(shape => {
        shape.setAttribute("stroke", "currentColor");
        shape.setAttribute("stroke-width", "1.7");
        shape.setAttribute("stroke-linecap", "round");
        shape.setAttribute("stroke-linejoin", "round");
      });
      const label = document.createElement("span");
      label.textContent = tab.label;
      link.append(icon, label);

      const active = (tab.id === "home" && (location.pathname === "/" || location.pathname === "/index.html"))
        || (tab.id === "explore" && location.pathname === "/explore.html")
        || (tab.id === "saved" && location.pathname === "/saved.html")
        || (tab.id === "account" && location.pathname === "/account.html");
      if (active) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      }
      nav.append(link);
    });
    document.body.append(nav);
  }

  renderSavedPage();
  renderAccountPage();

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/sw.js").catch(error => {
      console.error("The offline app could not be started.", error);
    });
  }

  const search = document.getElementById("app-explore-search");
  const filterButtons = document.querySelectorAll("[data-explore-filter]");
  const cards = document.querySelectorAll("[data-explore-card]");
  const resultCount = document.getElementById("app-explore-count");
  if (search && cards.length) {
    let activeFilter = "all";
    function filterCards() {
      const query = search.value.trim().toLowerCase();
      let visibleCount = 0;
      cards.forEach(card => {
        const matchesQuery = card.textContent.toLowerCase().includes(query);
        const matchesCategory = activeFilter === "all" || card.dataset.category.split(" ").includes(activeFilter);
        const visible = matchesQuery && matchesCategory;
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      if (resultCount) resultCount.textContent = `${visibleCount} ${visibleCount === 1 ? "resource" : "resources"}`;
    }
    search.addEventListener("input", filterCards);
    filterButtons.forEach(button => {
      button.addEventListener("click", () => {
        activeFilter = button.dataset.exploreFilter;
        filterButtons.forEach(filter => {
          const active = filter === button;
          filter.classList.toggle("active", active);
          filter.setAttribute("aria-pressed", String(active));
        });
        filterCards();
      });
    });
    filterCards();
  }
})();
