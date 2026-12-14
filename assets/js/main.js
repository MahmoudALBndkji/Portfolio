(function () {
  "use strict";
  // Easy selector helper function
  const select = (el, all = false) => {
    el = el.trim();
    if (all) {
      return [...document.querySelectorAll(el)];
    } else {
      return document.querySelector(el);
    }
  };
  // Easy event listener function
  const on = (type, el, listener, all = false) => {
    let selectEl = select(el, all);
    if (selectEl) {
      if (all) {
        selectEl.forEach((e) => e.addEventListener(type, listener));
      } else {
        selectEl.addEventListener(type, listener);
      }
    }
  };
  // English / Arabic string for text built here (see i18n.js)
  const tr = (en, ar) =>
    window.portfolioI18n ? window.portfolioI18n.pick(en, ar) : en;
  const isRtl = () => document.documentElement.getAttribute("dir") === "rtl";
  // One passive, rAF-throttled scroll listener for every scroll-driven update.
  // Sections are measured once, not on every scroll (that forced a re-layout).
  let measureNavSections = () => {};
  const scrollTasks = [];
  let scrollTicking = false;
  const runScrollTasks = () => {
    scrollTicking = false;
    for (let i = 0; i < scrollTasks.length; i++) scrollTasks[i]();
  };
  const onPageScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(runScrollTasks);
  };
  document.addEventListener("scroll", onPageScroll, { passive: true });
  window.addEventListener("resize", () => {
    measureNavSections();
    runScrollTasks();
  });
  // Lazy images and fonts change the page height after load: measure again then.
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => measureNavSections()).observe(document.documentElement);
  }
  // Navbar links active state on scroll (cached section positions)
  let navbarlinks = select("#navbar .scrollto", true);
  let navSections = [];
  measureNavSections = () => {
    navSections = [];
    navbarlinks.forEach((navbarlink) => {
      if (!navbarlink.hash) return;
      const section = select(navbarlink.hash);
      if (!section) return;
      navSections.push({
        link: navbarlink,
        top: section.offsetTop,
        bottom: section.offsetTop + section.offsetHeight,
      });
    });
  };
  const navbarlinksActive = () => {
    if (!navSections.length) measureNavSections();
    const position = window.scrollY + 200;
    navSections.forEach((item) => {
      if (position >= item.top && position <= item.bottom) {
        item.link.classList.add("active");
      } else {
        item.link.classList.remove("active");
      }
    });
  };
  window.addEventListener("load", () => {
    measureNavSections();
    navbarlinksActive();
  });
  scrollTasks.push(navbarlinksActive);
  // Scrolls to an element with header offset
  const scrollto = (el) => {
    let header = select("#header");
    let offset = header.offsetHeight;
    let elementPos = select(el).offsetTop;
    window.scrollTo({
      top: elementPos - offset,
      behavior: "smooth",
    });
  };
  // Toggle .header-scrolled class to #header when page is scrolled
  let selectHeader = select("#header");
  if (selectHeader) {
    const headerScrolled = () => {
      if (window.scrollY > 100) {
        selectHeader.classList.add("header-scrolled");
      } else {
        selectHeader.classList.remove("header-scrolled");
      }
    };
    window.addEventListener("load", headerScrolled);
    scrollTasks.push(headerScrolled);
  }

  const HERO_MOBILE_HEADER_EXIT_PX = 20;
  const updateHeroMobileHeaderHidden = () => {
    const body = document.body;
    if (!selectHeader) {
      body.classList.remove("hero-mobile-header-hidden");
      return;
    }
    if (window.innerWidth > 991) {
      body.classList.remove("hero-mobile-header-hidden");
      selectHeader.removeAttribute("aria-hidden");
      selectHeader.removeAttribute("inert");
      return;
    }
    if (body.classList.contains("mobile-nav-open")) {
      body.classList.remove("hero-mobile-header-hidden");
      selectHeader.removeAttribute("aria-hidden");
      selectHeader.removeAttribute("inert");
      return;
    }
    const hero = select("#hero");
    if (!hero) {
      body.classList.remove("hero-mobile-header-hidden");
      selectHeader.removeAttribute("aria-hidden");
      selectHeader.removeAttribute("inert");
      return;
    }
    const bottom = hero.getBoundingClientRect().bottom;
    const hide = bottom > HERO_MOBILE_HEADER_EXIT_PX;
    body.classList.toggle("hero-mobile-header-hidden", hide);
    if (hide) {
      selectHeader.setAttribute("aria-hidden", "true");
      selectHeader.setAttribute("inert", "");
    } else {
      selectHeader.removeAttribute("aria-hidden");
      selectHeader.removeAttribute("inert");
    }
  };

  window.addEventListener("load", updateHeroMobileHeaderHidden);
  window.addEventListener("resize", updateHeroMobileHeaderHidden);
  scrollTasks.push(updateHeroMobileHeaderHidden);

  // Back to top button
  let backtotop = select(".back-to-top");
  if (backtotop) {
    const toggleBacktotop = () => {
      if (window.scrollY > 100) {
        backtotop.classList.add("active");
      } else {
        backtotop.classList.remove("active");
      }
    };
    window.addEventListener("load", toggleBacktotop);
    scrollTasks.push(toggleBacktotop);
  }
  const closeMobileNav = () => {
    const navbar = select("#navbar");
    const toggle = select(".mobile-nav-toggle");
    if (!navbar || !navbar.classList.contains("navbar-mobile")) return;
    navbar.classList.remove("navbar-mobile");
    if (toggle) {
      toggle.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", tr("Open menu", "فتح القائمة"));
    }
    document.body.classList.remove("mobile-nav-open");
    updateHeroMobileHeaderHidden();
  };

  const openMobileNav = () => {
    const navbar = select("#navbar");
    const toggle = select(".mobile-nav-toggle");
    if (!navbar || !toggle) return;
    /* Body class first so #header drops backdrop-filter/transform before the drawer mounts (fixed positioning uses viewport). */
    document.body.classList.add("mobile-nav-open");
    navbar.classList.add("navbar-mobile");
    toggle.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", tr("Close menu", "إغلاق القائمة"));
    updateHeroMobileHeaderHidden();
  };

  const syncMobileToggleLabel = () => {
    const toggle = select(".mobile-nav-toggle");
    if (!toggle) return;
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute(
      "aria-label",
      open ? tr("Close menu", "إغلاق القائمة") : tr("Open menu", "فتح القائمة")
    );
  };
  syncMobileToggleLabel();

  window.portfolioCloseMobileNav = closeMobileNav;

  on("click", ".mobile-nav-toggle", function (e) {
    e.preventDefault();
    const navbar = select("#navbar");
    if (navbar.classList.contains("navbar-mobile")) closeMobileNav();
    else openMobileNav();
  });

  on("click", ".mobile-nav-backdrop", function () {
    closeMobileNav();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    closeMobileNav();
  });
  // Mobile nav dropdowns activate
  on(
    "click",
    ".navbar .dropdown > a",
    function (e) {
      if (select("#navbar").classList.contains("navbar-mobile")) {
        e.preventDefault();
        this.nextElementSibling.classList.toggle("dropdown-active");
      }
    },
    true
  );
  // Scrool with ofset on links with a class name .scrollto
  on(
    "click",
    ".scrollto",
    function (e) {
      if (select(this.hash)) {
        e.preventDefault();
        let navbar = select("#navbar");
        if (navbar.classList.contains("navbar-mobile")) {
          closeMobileNav();
        }
        scrollto(this.hash);
      }
    },
    true
  );
  // Scroll with ofset on page load with hash links in the url
  window.addEventListener("load", () => {
    if (window.location.hash) {
      if (select(window.location.hash)) {
        scrollto(window.location.hash);
      }
    }
  });
  // Preloader: remove when fully loaded; failsafe so slow assets never block UI forever
  let preloader = select("#preloader");
  if (preloader) {
    const hidePreloader = () => {
      if (preloader && preloader.parentNode) preloader.remove();
    };
    window.addEventListener("load", hidePreloader);
    window.setTimeout(hidePreloader, 10000);
  }
  // Lightbox: single instance for both selectors (saves work & memory)
  if (
    typeof GLightbox !== "undefined" &&
    (document.querySelector(".glightbox") ||
      document.querySelector(".portfolio-lightbox"))
  ) {
    const lightbox = GLightbox({
      selector: ".glightbox, .portfolio-lightbox",
    });
    // Captions come from the title attributes, which change with the language
    document.addEventListener("portfolio:langchange", () => lightbox.reload());
  }
  // Portfolio isotope and filter (home page only)
  window.addEventListener("load", () => {
    let portfolioContainer = select(".portfolio-container");
    if (portfolioContainer && typeof Isotope !== "undefined") {
      let portfolioIsotope = new Isotope(portfolioContainer, {
        itemSelector: ".portfolio-item",
        // Arabic (RTL): first card on the right
        originLeft: !isRtl(),
      });
      document.addEventListener("portfolio:langchange", () => {
        // Re-flow for the new direction without animating the cards across
        const duration = portfolioIsotope.options.transitionDuration;
        portfolioIsotope.options.originLeft = !isRtl();
        portfolioIsotope.options.transitionDuration = 0;
        portfolioIsotope.layout();
        portfolioIsotope.options.transitionDuration = duration;
      });
      let portfolioFilters = select("#portfolio-flters li", true);
      const reflowPortfolio = () => {
        portfolioIsotope.layout();
        if (typeof AOS !== "undefined") {
          AOS.refresh();
        }
      };
      portfolioContainer
        .querySelectorAll(".portfolio-item img")
        .forEach(function (img) {
          if (img.complete) return;
          img.addEventListener("load", reflowPortfolio, { once: true });
          img.addEventListener("error", reflowPortfolio, { once: true });
        });
      const syncFilterAria = (activeEl) => {
        portfolioFilters.forEach(function (el) {
          el.classList.remove("filter-active");
          el.setAttribute("aria-pressed", "false");
        });
        activeEl.classList.add("filter-active");
        activeEl.setAttribute("aria-pressed", "true");
      };
      on(
        "click",
        "#portfolio-flters li",
        function (e) {
          e.preventDefault();
          syncFilterAria(this);
          portfolioIsotope.arrange({
            filter: this.getAttribute("data-filter"),
          });
          portfolioIsotope.on("arrangeComplete", function () {
            AOS.refresh();
          });
        },
        true
      );
      on(
        "keydown",
        "#portfolio-flters li",
        function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          this.click();
        },
        true
      );
    }
  });
  // Portfolio details slider (project detail pages only)
  if (
    typeof Swiper !== "undefined" &&
    document.querySelector(".portfolio-details-slider")
  ) {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    new Swiper(".portfolio-details-slider", {
      speed: reduceMotion ? 0 : 400,
      loop: true,
      autoplay: reduceMotion
        ? false
        : {
            delay: 5000,
            disableOnInteraction: false,
          },
      pagination: {
        el: ".swiper-pagination",
        type: "bullets",
        clickable: true,
      },
    });
  }
  // AOS: start after DOM is ready (faster than waiting for full load)
  function initAOS() {
    if (typeof AOS !== "undefined") {
      AOS.init({
        duration: 750,
        easing: "ease-in-out",
        once: true,
        mirror: false,
        offset: 24,
      });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAOS);
  } else {
    initAOS();
  }

  // Language switch: Arabic text changes heights and the layout direction
  document.addEventListener("portfolio:langchange", () => {
    syncMobileToggleLabel();
    if (typeof AOS !== "undefined") AOS.refresh();
  });
})();

// Tools section swiper (home page only; .slides-1 removed — was unused in markup)
if (typeof Swiper !== "undefined" && document.querySelector(".slides-3")) {
  const reduceMotion3 = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  new Swiper(".slides-3", {
    speed: reduceMotion3 ? 0 : 800,
    loop: true,
    autoplay: reduceMotion3
      ? false
      : {
          delay: 1500,
          disableOnInteraction: false,
        },
    slidesPerView: "auto",
    pagination: {
      el: ".swiper-pagination",
      type: "bullets",
      clickable: true,
    },
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    breakpoints: {
      320: {
        slidesPerView: 1,
        spaceBetween: 40,
      },
      1200: {
        slidesPerView: 3,
      },
    },
  });
}

window.matchMedia("(min-width: 992px)").addEventListener("change", (e) => {
  if (e.matches && typeof window.portfolioCloseMobileNav === "function") {
    window.portfolioCloseMobileNav();
  }
});

// // PreLoader
// onload = () => {
//   vanish();
// };
// let vanish = () => {
//   document.querySelector(".loader-container").classList.add("fade-out");
// };

// Header Component Details Project
// document.querySelector(".header").innerHTML = `
// <div class="container d-flex align-items-center">
//   <a href="main_page.html">
//     <h1 class="logo me-auto" title="logo">
//       <img src="assets/img/hero_scetion/leftTag.webp" alt="" />
//       <a href="main_page.html" style="color: #209dd8">Mahmoud</a>
//       <a href="main_page.html">
//         <img src="assets/img/hero_scetion/rightTag.webp" alt="" />
//       </a>
//     </h1>
//   </a>
//   <nav id="navbar" class="navbar" aria-label="Navbar">
//     <ul>
//       <li title="Home" onclick="buttonAudio.play();">
//         <a class="nav-link scrollto active" href="main_page.html#hero"
//           >Home</a
//         >
//       </li>
//       <li title="About" onclick="buttonAudio.play();">
//         <a
//           class="nav-link scrollto"
//           href="main_page.html#about"
//           style="color: #209dd8"
//           >About</a
//         >
//       </li>
//       <li title="Projects" onclick="buttonAudio.play();">
//         <a
//           class="nav-link scrollto"
//           href="main_page.html#portfolio"
//           style="color: #209dd8"
//           >Projects</a
//         >
//       </li>
//       <li title="Tools" onclick="buttonAudio.play();">
//         <a
//           class="nav-link scrollto"
//           href="main_page.html#tools"
//           style="color: #209dd8"
//           >Tools</a
//         >
//       </li>
//       <li title="Contact" onclick="buttonAudio.play();">
//         <a
//           class="nav-link scrollto"
//           href="main_page.html#contact"
//           style="color: #209dd8"
//           >Contact</a
//         >
//       </li>
//       <li title="Download CV" id="list-download-cv">
//         <a
//           class="nav-link scrollto"
//           href="https://www.mediafire.com/file/6zcf96vqyeoiw22/CV_-_Mahmoud_AL_Bndkji.pdf/file"
//           target="_blank"
//           >Download CV</a
//         >
//       </li>
//     </ul>
//     <i class="bi bi-list mobile-nav-toggle" style="color: #209dd8"></i>
//   </nav>
// </div>`;

// Footer (pages without <footer class="footer"> skip safely)
(function () {
  var footer = document.querySelector(".footer");
  if (!footer) return;
  footer.innerHTML =
    '<div class="container footer-bottom clearfix">' +
    '<nav class="footer-nav" aria-label="Quick links" data-ar-aria-label="روابط سريعة">' +
    '<a href="index.html#hero" data-ar="الرئيسية">Home</a>' +
    '<span class="footer-nav__sep" aria-hidden="true">·</span>' +
    '<a href="index.html#portfolio" data-ar="المشاريع">Projects</a>' +
    '<span class="footer-nav__sep" aria-hidden="true">·</span>' +
    '<a href="index.html#contact" data-ar="تواصل">Contact</a>' +
    "</nav>" +
    '<div class="copyright">' +
    '<span class="reserved" data-ar=" &copy; جميع الحقوق محفوظة "> &copy; Copyright </span>' +
    "<strong><span>Mahmoud AL-Bndkji</span></strong>" +
    "</div>" +
    '<div class="developed">' +
    '<span class="developed__label" data-ar="صُنع بـ">Developed with</span> ' +
    '<span title="Thanks For Browsing" data-ar-title="شكرًا لزيارتك">&#10084;</span>' +
    "</div>" +
    "</div>";
  if (window.portfolioI18n) window.portfolioI18n.apply(footer);
})();

