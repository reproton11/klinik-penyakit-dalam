// Main application JavaScript
document.addEventListener("DOMContentLoaded", function () {
  // Navigation handling
  const navLinks = document.querySelectorAll(".nav-link");
  const pages = document.querySelectorAll(".page");

  // Add click event listeners to navigation links
  navLinks.forEach((link) => {
    link.addEventListener("click", function (e) {
      e.preventDefault();

      const targetPage = this.getAttribute("data-page");

      // Update active navigation
      navLinks.forEach((navLink) => {
        navLink.classList.remove("active");
      });
      this.classList.add("active");

      // Show target page
      pages.forEach((page) => {
        page.classList.remove("active");
        // Hapus kelas active-form-page dari form yang tidak aktif
        const formOnPage = page.querySelector("form");
        if (formOnPage) {
          formOnPage.classList.remove("active-form-page");
        }
      });

      const targetElement = document.getElementById(targetPage);
      if (targetElement) {
        targetElement.classList.add("active");
        // Tambahkan kelas active-form-page ke form di halaman aktif
        const formOnActivePage = targetElement.querySelector("form");
        if (formOnActivePage) {
          formOnActivePage.classList.add("active-form-page");
        }

        // Load page-specific data
        loadPageData(targetPage);
      }
    });
  });

  // Load page-specific data
  function loadPageData(pageName) {
    switch (pageName) {
      case "dashboard":
        if (window.dashboardModule) {
          window.dashboardModule.loadDashboardData();
        }
        break;
      case "pendaftaran":
        // Pendaftaran page data is loaded in pendaftaran.js
        // Pastikan form pendaftaran mendapatkan nomor kartu jika nama sudah ada
        if (
          window.pendaftaranModule &&
          document.getElementById("nama").value.trim() !== ""
        ) {
          window.pendaftaranModule.triggerCardNumberGeneration();
        }
        break;
      case "konsultasi":
        // Konsultasi page data is loaded in konsultasi.js
        // Perlu memuat ulang daftar pasien untuk konsultasi
        if (window.konsultasiModule) {
          window.konsultasiModule.loadPatients();
        }
        break;
    }
  }

  // Modal handling
  const modals = document.querySelectorAll(".modal");
  const closeButtons = document.querySelectorAll(".close-modal");

  // Close modal when clicking the close button
  closeButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const modal = this.closest(".modal");
      if (modal) {
        modal.style.display = "none";
        modal.classList.remove("is-open"); // Tambahkan ini
      }
    });
  });

  // Close modal when clicking outside the modal content
  modals.forEach((modal) => {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) {
        modal.style.display = "none";
        modal.classList.remove("is-open"); // Tambahkan ini
      }
    });
  });

  // Toast notification auto-hide
  const toast = document.getElementById("toast");
  if (toast) {
    toast.addEventListener("click", function () {
      this.classList.remove("show");
    });
  }

  // Form enhancement
  enhanceForms();

  // Keyboard shortcuts
  setupKeyboardShortcuts();

  // Check for browser compatibility
  checkBrowserCompatibility();

  // Initialize tooltips
  initializeTooltips();

  // Setup responsive behavior
  setupResponsiveBehavior();

  // Handle window resize
  let resizeTimeout;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(function () {
      handleWindowResize();
    }, 250);
  });

  // Handle window resize
  function handleWindowResize() {
    // Update any responsive elements
    updateResponsiveElements();
  }

  // Enhance forms
  function enhanceForms() {
    const forms = document.querySelectorAll("form");

    forms.forEach((form) => {
      // Add character counter for textareas
      const textareas = form.querySelectorAll("textarea[maxlength]");
      textareas.forEach((textarea) => {
        addCharacterCounter(textarea);
      });

      // Add input formatting
      const inputs = form.querySelectorAll("input");
      inputs.forEach((input) => {
        addInputFormatting(input);
      });
    });
  }

  // Add character counter
  function addCharacterCounter(textarea) {
    const maxLength = textarea.getAttribute("maxlength");
    if (!maxLength) return; // Hanya tambahkan jika ada maxlength

    const counter = document.createElement("div");
    counter.className = "character-counter";
    counter.textContent = `0 / ${maxLength}`;

    textarea.parentNode.appendChild(counter);

    textarea.addEventListener("input", function () {
      const currentLength = this.value.length;
      counter.textContent = `${currentLength} / ${maxLength}`;

      if (currentLength > maxLength * 0.9) {
        counter.style.color = "#e74c3c";
      } else if (currentLength > maxLength * 0.7) {
        counter.style.color = "#f1c40f";
      } else {
        counter.style.color = "#7f8c8d";
      }
    });

    // Inisialisasi counter jika textarea sudah ada isinya
    textarea.dispatchEvent(new Event("input"));
  }

  // Add input formatting
  function addInputFormatting(input) {
    // Format phone numbers
    if (input.type === "tel" || input.name === "noHp") {
      input.addEventListener("input", function (e) {
        let value = e.target.value.replace(/\D/g, ""); // Hapus semua non-digit

        if (value.length > 0) {
          // Jika dimulai dengan 8 dan belum ada '0' atau '62'
          if (
            value.startsWith("8") &&
            !value.startsWith("0") &&
            !value.startsWith("62")
          ) {
            value = "0" + value;
          }

          // Batasi panjang
          if (value.startsWith("0")) {
            value = value.substring(0, 13); // Misal: 081234567890 (13 digit)
          } else if (value.startsWith("62")) {
            value = value.substring(0, 14); // Misal: 6281234567890 (14 digit)
          } else {
            value = value.substring(0, 13); // Default max 13 jika tidak ada prefix
          }
        }

        e.target.value = value;
      });
    }

    // Format blood pressure
    if (input.name === "tensi") {
      input.addEventListener("input", function (e) {
        let value = e.target.value.replace(/[^0-9/]/g, ""); // Hanya izinkan angka dan '/'
        let parts = value.split("/");

        // Pastikan hanya ada satu '/'
        if (parts.length > 2) {
          value = parts[0] + "/" + parts.slice(1).join("");
          parts = value.split("/"); // Update parts
        }

        // Batasi panjang bagian sistolik (sebelum '/')
        if (parts[0] && parts[0].length > 3) {
          parts[0] = parts[0].substring(0, 3);
          value = parts.join("/");
        }
        // Batasi panjang bagian diastolik (setelah '/')
        if (parts[1] && parts[1].length > 3) {
          parts[1] = parts[1].substring(0, 3);
          value = parts.join("/");
        }

        e.target.value = value;
      });
    }

    // Format numbers only for numeric inputs
    if (input.type === "number") {
      input.addEventListener("input", function (e) {
        const min = parseFloat(input.min);
        const max = parseFloat(input.max);
        let value = parseFloat(e.target.value);

        if (!isNaN(value)) {
          if (min && value < min) {
            e.target.value = min;
          } else if (max && value > max) {
            e.target.value = max;
          }
        }
      });
    }
  }

  // Setup keyboard shortcuts
  function setupKeyboardShortcuts() {
    document.addEventListener("keydown", function (e) {
      // Ctrl/Cmd + S to save forms
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        // Cari form di halaman aktif yang memiliki kelas 'active-form-page'
        const activePage = document.querySelector(".page.active");
        if (activePage) {
          const activeForm = activePage.querySelector("form.active-form-page");
          if (activeForm) {
            activeForm.dispatchEvent(new Event("submit"));
            utils.showToast("Formulir disimpan via shortcut!", "info");
          } else {
            utils.showToast(
              "Tidak ada formulir aktif untuk disimpan.",
              "warning"
            );
          }
        }
      }

      // Escape to close modals
      if (e.key === "Escape") {
        // Cari modal yang memiliki kelas 'is-open'
        const openModal = document.querySelector(".modal.is-open");
        if (openModal) {
          openModal.style.display = "none";
          openModal.classList.remove("is-open");
        }
      }

      // Alt + D for dashboard
      if (e.altKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        document.querySelector('[data-page="dashboard"]').click();
      }

      // Alt + R for pendaftaran
      if (e.altKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        document.querySelector('[data-page="pendaftaran"]').click();
      }

      // Alt + K for konsultasi
      if (e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector('[data-page="konsultasi"]').click();
      }
    });
  }

  // Check browser compatibility
  function checkBrowserCompatibility() {
    const incompatibleFeatures = [];

    // Check for localStorage
    if (typeof localStorage === "undefined") {
      incompatibleFeatures.push("localStorage");
    }

    // Check for fetch API
    if (typeof fetch === "undefined") {
      incompatibleFeatures.push("fetch API");
    }

    // Check for ES6 features (minimal check)
    try {
      eval("class Test {}");
      eval("const test = () => {}");
      eval('let test = "test"');
    } catch (e) {
      incompatibleFeatures.push(
        "ES6 features (classes, arrow functions, let/const)"
      );
    }

    // Show warning if incompatible
    if (incompatibleFeatures.length > 0) {
      console.warn(
        "Browser compatibility issues detected:",
        incompatibleFeatures
      );

      const warningDiv = document.createElement("div");
      warningDiv.className = "browser-warning";
      warningDiv.innerHTML = `
                <div class="warning-content">
                    <h4>Peringatan Kompatibilitas Browser</h4>
                    <p>Browser Anda mungkin tidak mendukung semua fitur aplikasi ini karena kekurangan:</p>
                    <ul>
                        ${incompatibleFeatures
                          .map((feature) => `<li>${feature}</li>`)
                          .join("")}
                    </ul>
                    <p>Silakan gunakan browser modern seperti Chrome, Firefox, Safari, atau Edge.</p>
                    <button class="btn btn-primary close-warning">Tutup</button>
                </div>
            `;

      document.body.appendChild(warningDiv);

      warningDiv
        .querySelector(".close-warning")
        .addEventListener("click", function () {
          warningDiv.remove();
        });
    }
  }

  // Initialize tooltips
  function initializeTooltips() {
    const tooltipElements = document.querySelectorAll("[data-tooltip]");

    tooltipElements.forEach((element) => {
      const tooltipText = element.getAttribute("data-tooltip");
      const tooltip = document.createElement("div");
      tooltip.className = "tooltip";
      tooltip.textContent = tooltipText;

      element.addEventListener("mouseenter", function (e) {
        document.body.appendChild(tooltip);

        // Perhitungan posisi tooltip perlu mempertimbangkan scrolling dan ukuran tooltip
        // Agar lebih akurat, hitung posisi setelah tooltip ditambahkan ke DOM
        const rect = element.getBoundingClientRect();
        tooltip.style.top =
          rect.top + window.scrollY - tooltip.offsetHeight - 10 + "px";
        tooltip.style.left =
          rect.left + rect.width / 2 - tooltip.offsetWidth / 2 + "px";
        tooltip.style.opacity = "1";
      });

      element.addEventListener("mouseleave", function () {
        tooltip.style.opacity = "0";
        setTimeout(() => {
          if (tooltip.parentNode) {
            tooltip.parentNode.parentNode.removeChild(tooltip); // Hapus dari body
          }
        }, 300);
      });
    });
  }

  // Setup responsive behavior
  function setupResponsiveBehavior() {
    // Add mobile menu toggle if needed
    if (window.innerWidth <= 768) {
      setupMobileMenu();
    }

    // Initialize responsive elements
    updateResponsiveElements();
  }

  // Setup mobile menu
  function setupMobileMenu() {
    const header = document.querySelector(".header");
    const nav = document.querySelector(".nav");

    if (!header || !nav) return;

    // Pastikan menu toggle belum ada
    if (!document.querySelector(".mobile-menu-toggle")) {
      const menuToggle = document.createElement("button");
      menuToggle.className = "mobile-menu-toggle";
      menuToggle.innerHTML = '<i class="fas fa-bars"></i>';

      header.insertBefore(menuToggle, nav); // Masukkan sebelum nav

      menuToggle.addEventListener("click", function () {
        nav.classList.toggle("mobile-menu-open");
      });

      // Tutup menu mobile saat link diklik
      nav.querySelectorAll(".nav-link").forEach((link) => {
        link.addEventListener("click", () => {
          nav.classList.remove("mobile-menu-open");
        });
      });
    }
  }

  // Update responsive elements
  function updateResponsiveElements() {
    // Update chart containers
    const chartContainers = document.querySelectorAll(".chart-container");
    chartContainers.forEach((container) => {
      if (window.innerWidth <= 768) {
        container.style.height = "300px";
      } else {
        container.style.height = "400px";
      }
    });

    // Update table containers
    const tableContainers = document.querySelectorAll(".table-container");
    tableContainers.forEach((container) => {
      if (window.innerWidth <= 768) {
        container.classList.add("mobile-scroll");
      } else {
        container.classList.remove("mobile-scroll");
      }
    });
  }

  // Add CSS for dynamic elements
  const style = document.createElement("style");
  style.textContent = `
        .character-counter {
            font-size: 0.8rem;
            color: #7f8c8d;
            text-align: right;
            margin-top: 0.25rem;
        }
        
        .browser-warning {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background-color: #f39c12;
            color: white;
            padding: 1rem;
            z-index: 9999;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
        }
        
        .browser-warning .warning-content {
            max-width: 1200px;
            margin: 0 auto;
            text-align: center;
        }
        
        .browser-warning h4 {
            margin-bottom: 0.5rem;
        }
        
        .browser-warning ul {
            list-style: inside;
            padding: 0;
            margin: 0.5rem 0;
            text-align: left;
            display: inline-block; /* Agar bisa di-center */
        }

        .browser-warning li {
            margin-left: 1rem;
        }
        
        .browser-warning button {
            margin-top: 1rem;
        }
        
        .tooltip {
            position: absolute;
            background-color: #2c3e50;
            color: white;
            padding: 0.5rem 1rem;
            border-radius: 4px;
            font-size: 0.9rem;
            white-space: nowrap;
            z-index: 1000;
            opacity: 0;
            transition: opacity 0.3s ease;
            pointer-events: none;
        }
        
        .tooltip::after {
            content: '';
            position: absolute;
            top: 100%;
            left: 50%;
            margin-left: -5px;
            border-width: 5px;
            border-style: solid;
            border-color: #2c3e50 transparent transparent transparent;
        }
        
        .mobile-menu-toggle {
            display: none;
            background: none;
            border: none;
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            padding: 0.5rem;
        }
        
        .mobile-scroll {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
        }
        
        @media (max-width: 768px) {
            .mobile-menu-toggle {
                display: block;
                order: 2; /* Posisi di header */
            }

            .logo {
                order: 1;
            }
            
            .nav {
                display: none;
                width: 100%;
                margin-top: 1rem;
                order: 3; /* Pindah ke bawah toggle */
            }
            
            .nav.mobile-menu-open {
                display: block;
            }
            
            .nav ul {
                flex-direction: column;
                gap: 0.5rem;
            }
            
            .nav-link {
                display: block;
                text-align: center;
                padding: 0.75rem;
                background-color: rgba(255, 255, 255, 0.1);
                border-radius: 4px;
            }
        }
    `;

  document.head.appendChild(style);

  // Initialize application
  console.log("Klinik Penyakit Dalam Application Initialized");

  // Show welcome message for first-time users
  if (!localStorage.getItem("klinik-visited")) {
    setTimeout(() => {
      utils.showToast(
        "Selamat datang di Klinik Spesialis Penyakit Dalam",
        "info"
      );
      localStorage.setItem("klinik-visited", "true");
    }, 1000);
  }

  // Check for service worker (for PWA support)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function (error) {
        console.log("ServiceWorker registration failed:", error);
      });
    });
  }

  // Aktifkan halaman dashboard secara default saat aplikasi pertama kali dimuat
  // agar data dashboard langsung ditampilkan.
  document.querySelector('[data-page="dashboard"]').click();
});
