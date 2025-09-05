Baik, saya akan berikan kode lengkap untuk setiap file yang perlu diperbaiki, beserta penjelasan singkat mengenai perubahan yang dilakukan.

**Pastikan Anda membaca setiap komentar di dalam kode untuk memahami perubahan.**

---

### 1. `api.js`

**Perubahan:**

- **Error Handling `uploadFile`:** Sekarang akan mencoba membaca pesan error JSON dari server jika upload gagal, mirip dengan metode `request` generik.
- **Komentar Tambahan:** Menjelaskan inkonsistensi desain `uploadFile` yang tidak menggunakan `request` generik.

```javascript
// API Configuration
const API_CONFIG = {
  baseURL: "/api",
  timeout: 10000,
};

// API Class
class API {
  constructor() {
    this.baseURL = API_CONFIG.baseURL;
    this.timeout = API_CONFIG.timeout;
  }

  // Generic request method
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
    };

    // Jika method adalah GET atau HEAD, hapus body dari config
    if (["GET", "HEAD"].includes(config.method.toUpperCase())) {
      delete config.body;
      // Untuk GET/HEAD, headers Content-Type tidak terlalu relevan
      delete config.headers["Content-Type"];
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        ...config,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // Coba baca errorData dari JSON response, fallback ke pesan default
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
      }

      // Pastikan respons memiliki content-type application/json sebelum mencoba mengurai
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        return await response.json();
      } else {
        // Jika bukan JSON, mungkin itu response kosong atau text biasa
        return response.text();
      }
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("Request timeout");
      }
      // Tangani Network error
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        throw new Error("Network error or server is unreachable");
      }
      throw error;
    }
  }

  // GET request
  async get(endpoint) {
    return this.request(endpoint);
  }

  // POST request
  async post(endpoint, data) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // PUT request
  async put(endpoint, data) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // DELETE request
  async delete(endpoint) {
    return this.request(endpoint, {
      method: "DELETE",
    });
  }

  // Patient API methods
  async getPatients() {
    return this.get("/patients");
  }

  async getPatient(id) {
    return this.get(`/patients/${id}`);
  }

  async createPatient(patientData) {
    return this.post("/patients", patientData);
  }

  async updatePatient(id, patientData) {
    return this.put(`/patients/${id}`, patientData);
  }

  async deletePatient(id) {
    return this.delete(`/patients/${id}`);
  }

  async searchPatients(query) {
    return this.get(`/patients/search?q=${encodeURIComponent(query)}`);
  }

  // Consultation API methods
  async getConsultations(patientId) {
    return this.get(`/consultations?patientId=${patientId}`);
  }

  async getConsultation(id) {
    return this.get(`/consultations/${id}`);
  }

  async createConsultation(consultationData) {
    return this.post("/consultations", consultationData);
  }

  async updateConsultation(id, consultationData) {
    return this.put(`/consultations/${id}`, consultationData);
  }

  async deleteConsultation(id) {
    return this.delete(`/consultations/${id}`);
  }

  // File upload API methods
  // CATATAN: Metode ini tidak menggunakan metode 'request' generik
  // karena penanganan 'Content-Type' untuk FormData berbeda.
  // Ini berarti fitur seperti base URL dan timeout harus ditangani secara manual.
  async uploadFile(file, type, patientId) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type); // Backend mungkin tidak menggunakan ini, tergantung implementasi
    formData.append("patientId", patientId); // Backend mungkin tidak menggunakan ini

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseURL}/upload`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // Perbaikan: Coba baca respons JSON dari server untuk pesan error
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message ||
            `File upload failed with status: ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("Request timeout during file upload");
      }
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        throw new Error(
          "Network error or server is unreachable during file upload"
        );
      }
      throw error;
    }
  }

  async deleteFile(filename) {
    // Ini diasumsikan path delete adalah /files/:filename, bukan /uploads/:filename
    // Periksa server.js untuk endpoint yang benar.
    // Jika endpoint di server.js adalah DELETE /api/files/:filename, maka ini benar
    return this.delete(`/files/${filename}`);
  }

  // Statistics API methods
  async getStatistics() {
    return this.get("/statistics");
  }

  // Utility API methods
  async getNextCardNumber(letter) {
    return this.get(`/utils/next-card-number?letter=${letter}`);
  }

  async getProvinces() {
    return this.get("/utils/provinces");
  }

  async getRegencies(provinceId) {
    return this.get(`/utils/regencies?provinceId=${provinceId}`);
  }

  async getDistricts(regencyId) {
    return this.get(`/utils/districts?regencyId=${regencyId}`);
  }

  async getVillages(districtId) {
    return this.get(`/utils/villages?districtId=${districtId}`);
  }
}

// Export API instance
const api = new API();
window.api = api;
```

---

### 2. `app.js`

**Perubahan:**

- **Keyboard Shortcuts:**
  - Untuk `Ctrl/Cmd + S`, sekarang mencari form di halaman yang sedang aktif dengan class `active-form-page`. Ini memungkinkan targeting form yang lebih tepat.
  - Untuk `Escape`, sekarang menggunakan class `.modal.is-open` untuk menemukan modal yang terbuka, lebih robust daripada `[style*="block"]`.
- **Input Formatting - Phone Number:** Menambahkan logika untuk secara otomatis menambahkan prefix '0' jika pengguna memulai dengan '8' dan membatasi panjang input.
- **Input Formatting - Blood Pressure:** Logika yang disempurnakan untuk memungkinkan input yang lebih fleksibel dan membatasi digit.
- **Modal Handling:** Menggunakan class `is-open` saat membuka/menutup modal.
- **Tooltip Initialization:** Penambahan komentar untuk memastikan posisi tooltip dihitung dengan benar.

```javascript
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
```

---

### 3. `dashboard.js`

**Perubahan:**

- **Chart.js Instance Handling:** Sekarang menghancurkan instance Chart.js yang lama sebelum membuat yang baru, mencegah kebocoran memori atau rendering yang salah jika dashboard dimuat ulang.
- **`displayRecentPatients` Date Parsing:** Memastikan `tanggalDaftar` valid sebelum memparsingnya untuk sorting dan display.
- **Modal Opening:** Menambahkan class `is-open` saat membuka modal.
- **Edit Patient Logic:** Menambahkan `window.pendaftaranModule?.fillPatientForm(patient);` untuk mengisi form di halaman pendaftaran.

```javascript
// Dashboard functionality
document.addEventListener("DOMContentLoaded", function () {
  let patientChartInstance = null; // Variabel untuk menyimpan instance Chart.js

  // Initialize dashboard
  // Tidak langsung memanggil loadDashboardData() di sini karena akan dipanggil di app.js setelah DOMContentLoaded
  // Tapi pastikan updateDateTime tetap berjalan
  updateDateTime();

  // Update date and time every second
  setInterval(updateDateTime, 1000);

  // Load dashboard data
  async function loadDashboardData() {
    try {
      utils.showLoading();

      // Load statistics
      const stats = await api.getStatistics();
      updateStatistics(stats);

      // Load recent patients
      const patients = await api.getPatients();
      displayRecentPatients(patients);

      // Load chart data
      loadChartData(patients);
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      utils.showToast("Gagal memuat data dashboard", "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Update date and time
  function updateDateTime() {
    const now = new Date();
    const dateElement = document.getElementById("current-date");
    const timeElement = document.getElementById("current-time");

    if (dateElement) {
      dateElement.textContent = utils.formatDateOnly(now);
    }

    if (timeElement) {
      timeElement.textContent = utils.formatTimeOnly(now);
    }
  }

  // Update statistics
  function updateStatistics(stats) {
    const totalPasien = document.getElementById("total-pasien");
    const pasienHariIni = document.getElementById("pasien-hari-ini");
    const sesiKonsultasi = document.getElementById("sesi-konsultasi");
    const resepTerbit = document.getElementById("resep-terbit");

    if (totalPasien) totalPasien.textContent = stats.totalPatients || 0;
    if (pasienHariIni) pasienHariIni.textContent = stats.patientsToday || 0;
    if (sesiKonsultasi)
      sesiKonsultasi.textContent = stats.totalConsultations || 0;
    if (resepTerbit) resepTerbit.textContent = stats.totalPrescriptions || 0;
  }

  // Display recent patients
  function displayRecentPatients(patients) {
    const tbody = document.getElementById("recent-patients-tbody");

    if (!patients || patients.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="no-data">Tidak ada data pasien</td></tr>';
      return;
    }

    // Sort patients by registration date (newest first)
    const sortedPatients = patients.sort((a, b) => {
      // Pastikan tanggalDaftar adalah objek Date atau string yang bisa di-parse
      // Sekarang di backend sudah diset Date, jadi langsung new Date()
      const dateA = new Date(a.tanggalDaftar);
      const dateB = new Date(b.tanggalDaftar);
      return dateB - dateA; // Newest first
    });

    // Show only 10 most recent patients
    const recentPatients = sortedPatients.slice(0, 10);

    tbody.innerHTML = "";

    recentPatients.forEach((patient) => {
      const row = document.createElement("tr");

      // Sekarang tanggalDaftar seharusnya sudah Date object dari backend
      const registrationDate = patient.tanggalDaftar
        ? utils.formatDateOnly(new Date(patient.tanggalDaftar))
        : "-";

      row.innerHTML = `
                <td>${patient.noKartu}</td>
                <td>${patient.nama}</td>
                <td>${patient.umur}</td>
                <td>${patient.jenisKelamin}</td>
                <td>${registrationDate}</td>
                <td>
                    <button class="btn btn-sm btn-primary view-patient" data-id="${patient._id}" data-tooltip="Lihat Detail">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-secondary export-patient-pdf" data-id="${patient._id}" data-tooltip="Export PDF">
                        <i class="fas fa-file-pdf"></i>
                    </button>
                </td>
            `;

      tbody.appendChild(row);
    });

    // Add event listeners (perlu dipanggil ulang setiap kali tbody diperbarui)
    tbody.querySelectorAll(".view-patient").forEach((btn) => {
      btn.addEventListener("click", () => viewPatient(btn.dataset.id));
    });

    tbody.querySelectorAll(".export-patient-pdf").forEach((btn) => {
      btn.addEventListener("click", () => exportPatientPDF(btn.dataset.id));
    });
    // Re-initialize tooltips for new elements
    initializeTooltips();
  }

  // Load chart data
  function loadChartData(patients) {
    const ctx = document.getElementById("patient-chart");
    if (!ctx) return;

    // Hancurkan instance chart yang ada jika ada untuk mencegah kebocoran memori
    if (patientChartInstance) {
      patientChartInstance.destroy();
    }

    // Process data for chart
    const monthlyData = processMonthlyData(patients);

    patientChartInstance = new Chart(ctx, {
      // Simpan instance chart baru
      type: "line",
      data: {
        labels: monthlyData.labels,
        datasets: [
          {
            label: "Pasien Baru",
            data: monthlyData.data,
            borderColor: "#3498db",
            backgroundColor: "rgba(52, 152, 219, 0.1)",
            borderWidth: 2,
            fill: true,
            tension: 0.4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: "top",
          },
          title: {
            display: false,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              callback: function (value) {
                if (value % 1 === 0) {
                  // Hanya tampilkan integer
                  return value;
                }
              },
            },
          },
        },
      },
    });
  }

  // Process monthly data for chart
  function processMonthlyData(patients) {
    const monthlyCount = {};
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ];

    // Initialize current year months
    const currentYear = new Date().getFullYear();
    for (let i = 0; i < 12; i++) {
      const monthKey = `${currentYear}-${String(i + 1).padStart(2, "0")}`;
      monthlyCount[monthKey] = 0;
    }

    // Count patients by month
    if (patients) {
      patients.forEach((patient) => {
        if (patient.tanggalDaftar) {
          const date = new Date(patient.tanggalDaftar); // Sekarang sudah Date object
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const monthKey = `${year}-${month}`;

          if (monthlyCount.hasOwnProperty(monthKey)) {
            monthlyCount[monthKey]++;
          }
        }
      });
    }

    // Prepare chart data
    const labels = [];
    const data = [];

    for (let i = 0; i < 12; i++) {
      const monthKey = `${currentYear}-${String(i + 1).padStart(2, "0")}`;
      labels.push(monthNames[i]);
      data.push(monthlyCount[monthKey]);
    }

    return { labels, data };
  }

  // View patient details
  async function viewPatient(patientId) {
    try {
      utils.showLoading();

      const patient = await api.getPatient(patientId);
      showPatientModal(patient);
    } catch (error) {
      console.error("Error loading patient:", error);
      utils.showToast("Gagal memuat data pasien", "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Show patient modal
  function showPatientModal(patient) {
    const modal = document.getElementById("patient-modal");
    const modalBody = document.getElementById("patient-modal-body");

    if (!modal || !modalBody) return;

    // Tambahkan kelas 'is-open' saat modal dibuka
    modal.classList.add("is-open");
    modal.style.display = "block";

    const bmi = utils.calculateBMI(patient.bb, patient.tb);
    const bmiCategory = utils.getBMICategory(bmi);

    modalBody.innerHTML = `
            <div class="patient-detail">
                <div class="patient-info-section">
                    <h4>Informasi Umum</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <label>No. Kartu</label>
                            <span>${patient.noKartu || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Nama Lengkap</label>
                            <span>${patient.nama || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Jenis Kelamin</label>
                            <span>${patient.jenisKelamin || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Umur</label>
                            <span>${
                              patient.umur ? patient.umur + " tahun" : "-"
                            }</span>
                        </div>
                        <div class="info-item">
                            <label>No. HP</label>
                            <span>${patient.noHp || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Petugas Pendaftaran</label>
                            <span>${patient.petugas || "-"}</span>
                        </div>
                    </div>
                </div>
                
                <div class="patient-info-section">
                    <h4>Alamat</h4>
                    <div class="info-grid">
                        <div class="info-item full-width">
                            <label>Alamat Lengkap</label>
                            <span>${patient.alamat || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Kelurahan/Desa</label>
                            <span>${patient.kelurahan || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Kecamatan</label>
                            <span>${patient.kecamatan || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Kabupaten/Kota</label>
                            <span>${patient.kabupaten || "-"}</span>
                        </div>
                        <div class="info-item">
                            <label>Provinsi</label>
                            <span>${patient.provinsi || "-"}</span>
                        </div>
                    </div>
                </div>
                
                <div class="patient-info-section">
                    <h4>Data Kesehatan</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <label>Tensi</label>
                            <span>${
                              patient.tensi ? patient.tensi + " mmHg" : "-"
                            }</span>
                        </div>
                        <div class="info-item">
                            <label>Tinggi Badan</label>
                            <span>${
                              patient.tb ? patient.tb + " cm" : "-"
                            }</span>
                        </div>
                        <div class="info-item">
                            <label>Berat Badan</label>
                            <span>${
                              patient.bb ? patient.bb + " kg" : "-"
                            }</span>
                        </div>
                        <div class="info-item">
                            <label>BMI</label>
                            <span>${
                              bmi && bmiCategory
                                ? `${bmi} (${bmiCategory})`
                                : "-"
                            }</span>
                        </div>
                    </div>
                </div>
                
                <div class="patient-info-section">
                    <h4>Informasi Waktu</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <label>Tanggal Daftar</label>
                            <span>${
                              patient.tanggalDaftar
                                ? utils.formatDate(
                                    new Date(patient.tanggalDaftar)
                                  )
                                : "-"
                            }</span>
                        </div>
                        <div class="info-item">
                            <label>Terakhir Diupdate</label>
                            <span>${
                              patient.terakhirDiUpdate
                                ? utils.formatDate(
                                    new Date(patient.terakhirDiUpdate)
                                  )
                                : "-"
                            }</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

    // Setup modal buttons
    const editBtn = document.getElementById("edit-patient-btn");
    const deleteBtn = document.getElementById("delete-patient-btn");
    const exportBtn = document.getElementById("export-pdf-btn");

    // Edit button
    editBtn.onclick = () => {
      editPatient(patient);
      modal.style.display = "none";
      modal.classList.remove("is-open"); // Tambahkan ini
    };

    // Delete button
    deleteBtn.onclick = () => {
      if (confirm("Apakah Anda yakin ingin menghapus data pasien ini?")) {
        deletePatient(patient._id);
        modal.style.display = "none";
        modal.classList.remove("is-open"); // Tambahkan ini
      }
    };

    // Export button
    exportBtn.onclick = () => {
      utils.exportToPDF(patient, "patient");
    };

    // Close modal when clicking outside
    modal.onclick = (e) => {
      if (e.target === modal) {
        modal.style.display = "none";
        modal.classList.remove("is-open"); // Tambahkan ini
      }
    };

    // Close modal with close button
    modal.querySelector(".close-modal").onclick = () => {
      modal.style.display = "none";
      modal.classList.remove("is-open"); // Tambahkan ini
    };
  }

  // Edit patient
  function editPatient(patient) {
    // Switch to pendaftaran page
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.remove("active");
    });
    document.querySelector('[data-page="pendaftaran"]').classList.add("active");

    document.querySelectorAll(".page").forEach((page) => {
      page.classList.remove("active");
      // Hapus kelas active-form-page dari form yang tidak aktif
      const formOnPage = page.querySelector("form");
      if (formOnPage) {
        formOnPage.classList.remove("active-form-page");
      }
    });
    const pendaftaranPage = document.getElementById("pendaftaran");
    if (pendaftaranPage) {
      pendaftaranPage.classList.add("active");
      const pendaftaranForm = pendaftaranPage.querySelector("form");
      if (pendaftaranForm) {
        pendaftaranForm.classList.add("active-form-page"); // Pastikan form pendaftaran aktif
      }
    }

    // Fill form with patient data, menggunakan module pendaftaran
    if (window.pendaftaranModule) {
      window.pendaftaranModule.fillPatientForm(patient);
    } else {
      console.error("Pendaftaran module not loaded. Cannot fill patient form.");
      utils.showToast("Gagal memuat modul pendaftaran untuk edit", "error");
    }
  }

  // Delete patient
  async function deletePatient(patientId) {
    try {
      utils.showLoading();

      await api.deletePatient(patientId);

      utils.showToast("Data pasien berhasil dihapus", "success");

      // Reload dashboard data
      loadDashboardData();
    } catch (error) {
      console.error("Error deleting patient:", error);
      utils.showToast("Gagal menghapus data pasien", "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Export patient to PDF
  async function exportPatientPDF(patientId) {
    try {
      utils.showLoading();

      const patient = await api.getPatient(patientId);
      utils.exportToPDF(patient, "patient");
    } catch (error) {
      console.error("Error exporting patient:", error);
      utils.showToast("Gagal mengekspor data pasien", "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Export dashboard module for external use
  window.dashboardModule = {
    loadDashboardData,
    updateDateTime,
  };

  // Fungsi initializeTooltips() perlu diakses dari sini
  // Jika tidak di app.js, bisa dipanggil global jika sudah diwindow.utils
  // atau diinisialisasi ulang setelah elemen baru ditambahkan.
  function initializeTooltips() {
    // Menggunakan fungsi yang didefinisikan di app.js, pastikan tersedia
    if (
      window.appModule &&
      typeof window.appModule.initializeTooltips === "function"
    ) {
      window.appModule.initializeTooltips();
    } else {
      const tooltipElements = document.querySelectorAll("[data-tooltip]");

      tooltipElements.forEach((element) => {
        const tooltipText = element.getAttribute("data-tooltip");
        const tooltip = document.createElement("div");
        tooltip.className = "tooltip";
        tooltip.textContent = tooltipText;

        element.addEventListener("mouseenter", function (e) {
          document.body.appendChild(tooltip);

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
              tooltip.parentNode.removeChild(tooltip);
            }
          }, 300);
        });
      });
    }
  }
});
```

---

### 4. `konsultasi.js`

**Perubahan:**

- **File Upload Logic:** Ini adalah perbaikan paling signifikan. Sekarang menggunakan array `labFilesToUpload` dan `resepFilesToUpload` untuk menyimpan file-file yang dipilih (dari input atau drag-and-drop). File-file ini kemudian di-upload saat form disubmit.
- **Reset Form:** Array file juga di-reset saat form di-reset.
- **Modal Opening:** Menambahkan class `is-open` saat membuka modal detail konsultasi.
- **Module Export:** Mengekspor `loadPatients` agar bisa dipanggil dari `app.js` saat navigasi ke halaman konsultasi.

```javascript
// Konsultasi functionality
document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("search-patient");
  const patientList = document.getElementById("patient-list");
  const konsultasiFormContainer = document.getElementById(
    "konsultasi-form-container"
  );
  const searchButton = document.querySelector(".btn-search");

  let selectedPatient = null;
  let patients = [];
  let debounceTimer = null;

  // Array untuk menyimpan file-file yang akan diupload (dari input atau drag-and-drop)
  let labFilesToUpload = [];
  let resepFilesToUpload = [];

  // Initialize
  // loadPatients(); // Tidak perlu dipanggil di sini, akan dipanggil dari app.js

  // Event listeners
  searchInput.addEventListener("input", utils.debounce(handleSearchInput, 300)); // Gunakan debounce
  searchButton.addEventListener("click", handleSearch);
  searchInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      handleSearch();
      e.preventDefault(); // Mencegah form submit default jika ada
    }
  });

  // Handle search input
  function handleSearchInput(e) {
    const query = e.target.value.trim();
    if (query.length > 2) {
      // Minimum 3 karakter untuk memulai pencarian
      searchPatients(query);
    } else if (query.length === 0) {
      displayPatients(patients); // Tampilkan semua pasien lagi jika query kosong
    }
  }

  // Handle search button click
  function handleSearch() {
    const query = searchInput.value.trim();
    if (query && query.length > 0) {
      searchPatients(query);
    } else {
      loadPatients(); // Memuat semua pasien jika kolom pencarian kosong
    }
  }

  // Load all patients
  async function loadPatients() {
    try {
      utils.showLoading();
      patients = await api.getPatients();
      displayPatients(patients);
    } catch (error) {
      console.error("Error loading patients:", error);
      utils.showToast("Gagal memuat data pasien", "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Search patients
  async function searchPatients(query) {
    try {
      utils.showLoading();
      const searchResults = await api.searchPatients(query);
      displayPatients(searchResults);
    } catch (error) {
      console.error("Error searching patients:", error);
      utils.showToast("Gagal mencari pasien", "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Display patients in list
  function displayPatients(patientArray) {
    if (!patientArray || patientArray.length === 0) {
      patientList.innerHTML =
        '<div class="patient-item no-patient">Tidak ada data pasien</div>';
      return;
    }

    patientList.innerHTML = "";

    patientArray.forEach((patient) => {
      const patientItem = document.createElement("div");
      patientItem.className = "patient-item";
      patientItem.dataset.patientId = patient._id;

      // Tandai pasien yang sedang terpilih
      if (selectedPatient && selectedPatient._id === patient._id) {
        patientItem.classList.add("selected");
      }

      patientItem.innerHTML = `
                <div class="patient-info">
                    <div class="patient-name">${patient.nama}</div>
                    <div class="patient-details">
                        <span>No. Kartu: ${patient.noKartu}</span> | 
                        <span>${patient.umur} tahun</span> | 
                        <span>${patient.jenisKelamin}</span>
                    </div>
                </div>
            `;

      patientItem.addEventListener("click", () => selectPatient(patient));
      patientList.appendChild(patientItem);
    });
  }

  // Select patient
  function selectPatient(patient) {
    selectedPatient = patient;

    // Update UI
    document.querySelectorAll(".patient-item").forEach((item) => {
      item.classList.remove("selected");
    });

    const selectedItem = document.querySelector(
      `[data-patient-id="${patient._id}"]`
    );
    if (selectedItem) {
      selectedItem.classList.add("selected");
    }

    // Show consultation form
    showConsultationForm(patient);
  }

  // Show consultation form
  function showConsultationForm(patient) {
    // Reset file array saat form konsultasi baru ditampilkan
    labFilesToUpload = [];
    resepFilesToUpload = [];

    const bmi = utils.calculateBMI(patient.bb, patient.tb);
    const bmiCategory = utils.getBMICategory(bmi);

    konsultasiFormContainer.innerHTML = `
            <div class="konsultasi-content active">
                <div class="patient-info">
                    <h4>Informasi Pasien</h4>
                    <p><strong>No. Kartu:</strong> ${patient.noKartu}</p>
                    <p><strong>Nama:</strong> ${patient.nama}</p>
                    <p><strong>Umur:</strong> ${patient.umur} tahun</p>
                    <p><strong>Jenis Kelamin:</strong> ${patient.jenisKelamin}</p>
                    <p><strong>No. HP:</strong> ${patient.noHp}</p>
                    <p><strong>Alamat:</strong> ${patient.alamat}, ${patient.kelurahan}, ${patient.kecamatan}, ${patient.kabupaten}, ${patient.provinsi}</p>
                    <p><strong>Tensi:</strong> ${patient.tensi} mmHg</p>
                    <p><strong>Tinggi Badan:</strong> ${patient.tb} cm</p>
                    <p><strong>Berat Badan:</strong> ${patient.bb} kg</p>
                    <p><strong>BMI:</strong> ${bmi} (${bmiCategory})</p>
                </div>
                
                <form id="form-konsultasi" class="soap-form active-form-page"> <!-- Tambahkan kelas active-form-page -->
                    <input type="hidden" name="patientId" value="${patient._id}">
                    
                    <div class="form-section">
                        <h3>SOAP (Subjective, Objective, Assessment, Plan)</h3>
                        
                        <div class="form-group">
                            <label for="subjective">Subjective (Keluhan Pasien)</label>
                            <textarea id="subjective" name="subjective" rows="4" placeholder="Keluhan yang disampaikan pasien..." maxlength="1000"></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="objective">Objective (Hasil Pemeriksaan)</label>
                            <textarea id="objective" name="objective" rows="4" placeholder="Hasil pemeriksaan fisik dan penunjang..." maxlength="1000"></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="assessment">Assessment (Diagnosis)</label>
                            <textarea id="assessment" name="assessment" rows="4" placeholder="Diagnosis berdasarkan pemeriksaan..." maxlength="1000"></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="plan">Plan (Rencana Tindakan)</label>
                            <textarea id="plan" name="plan" rows="4" placeholder="Rencana tindakan dan pengobatan..." maxlength="1000"></textarea>
                        </div>
                    </div>
                    
                    <div class="form-section">
                        <h3>Therapy</h3>
                        <div class="form-group">
                            <label for="therapy">Terapi yang Diberikan</label>
                            <textarea id="therapy" name="therapy" rows="4" placeholder="Terapi yang diberikan kepada pasien..." maxlength="1000"></textarea>
                        </div>
                    </div>
                    
                    <div class="form-section">
                        <h3>Upload Dokumen</h3>
                        
                        <div class="file-upload">
                            <h4>Hasil Laboratorium</h4>
                            <div class="upload-area" id="upload-lab-area">
                                <i class="fas fa-cloud-upload-alt"></i>
                                <p>Klik atau drag & drop file hasil laboratorium di sini</p>
                                <input type="file" id="lab-file" accept=".pdf,.jpg,.jpeg,.png" style="display: none;" multiple>
                            </div>
                            <div class="file-list" id="lab-file-list"></div>
                        </div>
                        
                        <div class="file-upload">
                            <h4>Resep</h4>
                            <div class="upload-area" id="upload-resep-area">
                                <i class="fas fa-cloud-upload-alt"></i>
                                <p>Klik atau drag & drop file resep di sini</p>
                                <input type="file" id="resep-file" accept=".pdf,.jpg,.jpeg,.png" style="display: none;" multiple>
                            </div>
                            <div class="file-list" id="resep-file-list"></div>
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary" data-tooltip="Simpan (Ctrl+S)">Simpan Konsultasi</button>
                        <button type="button" class="btn btn-secondary" id="reset-konsultasi" data-tooltip="Reset Formulir">Reset Form</button>
                    </div>
                </form>
                
                <div class="previous-consultations">
                    <h3>Riwayat Konsultasi Sebelumnya</h3>
                    <div id="previous-consultations-list">
                        <!-- Will be loaded dynamically -->
                    </div>
                </div>
            </div>
        `;

    // Initialize form functionality
    initializeConsultationForm();

    // Load previous consultations
    loadPreviousConsultations(patient._id);

    // Enhance forms again for newly added elements
    if (
      window.appModule &&
      typeof window.appModule.enhanceForms === "function"
    ) {
      window.appModule.enhanceForms();
    }
    // Initialize tooltips for new elements
    if (
      window.appModule &&
      typeof window.appModule.initializeTooltips === "function"
    ) {
      window.appModule.initializeTooltips();
    }
  }

  // Initialize consultation form
  function initializeConsultationForm() {
    const form = document.getElementById("form-konsultasi");
    const resetButton = document.getElementById("reset-konsultasi");
    const uploadLabArea = document.getElementById("upload-lab-area");
    const uploadResepArea = document.getElementById("upload-resep-area");
    const labFileInput = document.getElementById("lab-file");
    const resepFileInput = document.getElementById("resep-file");

    // Form submission
    form.addEventListener("submit", handleConsultationSubmit);

    // Reset button
    resetButton.addEventListener("click", () => {
      form.reset();
      document.getElementById("lab-file-list").innerHTML = "";
      document.getElementById("resep-file-list").innerHTML = "";
      // Penting: Reset juga array file yang akan diupload
      labFilesToUpload = [];
      resepFilesToUpload = [];
      utils.showToast("Formulir konsultasi telah direset.", "info");
    });

    // File upload areas
    uploadLabArea.addEventListener("click", () => labFileInput.click());
    uploadResepArea.addEventListener("click", () => resepFileInput.click());

    // File input changes
    labFileInput.addEventListener("change", (e) => handleFileSelect(e, "lab"));
    resepFileInput.addEventListener("change", (e) =>
      handleFileSelect(e, "resep")
    );

    // Drag and drop
    setupDragAndDrop(uploadLabArea, labFileInput, "lab");
    setupDragAndDrop(uploadResepArea, resepFileInput, "resep");
  }

  // Setup drag and drop functionality
  function setupDragAndDrop(area, input, type) {
    area.addEventListener("dragover", (e) => {
      e.preventDefault();
      area.style.borderColor = "#3498db";
      area.style.backgroundColor = "rgba(52, 152, 219, 0.1)";
    });

    area.addEventListener("dragleave", () => {
      area.style.borderColor = "#ddd";
      area.style.backgroundColor = "transparent";
    });

    area.addEventListener("drop", (e) => {
      e.preventDefault();
      area.style.borderColor = "#ddd";
      area.style.backgroundColor = "transparent";

      const files = Array.from(e.dataTransfer.files);
      handleFiles(files, type);
    });
  }

  // Handle file selection (from input type="file")
  function handleFileSelect(e, type) {
    const files = Array.from(e.target.files);
    // Hapus file dari input element setelah diambil, agar bisa memilih file yang sama lagi
    e.target.value = "";
    handleFiles(files, type);
  }

  // Handle files (add to temporary array and display)
  function handleFiles(files, type) {
    const validTypes = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    files.forEach((file) => {
      if (!validTypes.includes(file.type)) {
        utils.showToast(
          "File tidak valid. Hanya PDF, JPG, dan PNG yang diperbolehkan",
          "error"
        );
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        // 10MB limit
        utils.showToast("Ukuran file terlalu besar. Maksimal 10MB", "error");
        return;
      }

      // Simpan file ke array yang sesuai
      if (type === "lab") {
        labFilesToUpload.push(file);
      } else if (type === "resep") {
        resepFilesToUpload.push(file);
      }

      // Display file in list
      displayFile(file, type);
    });
  }

  // Display file in list
  function displayFile(file, type) {
    const fileList = document.getElementById(`${type}-file-list`);
    const fileItem = document.createElement("div");
    fileItem.className = "file-item";

    // Gunakan nama file dan ukuran sebagai identifikasi unik sementara
    const fileId = `${type}-${file.name}-${file.size}-${Math.random()
      .toString(36)
      .substring(2, 9)}`;
    fileItem.dataset.fileId = fileId;

    const fileIcon = utils.isImageFile(file.name) ? "fa-image" : "fa-file-pdf";

    fileItem.innerHTML = `
            <div class="file-info">
                <i class="fas ${fileIcon}"></i>
                <span>${file.name}</span>
                <small>(${utils.formatFileSize(file.size)})</small>
            </div>
            <button type="button" class="remove-file" data-file-id="${fileId}" data-tooltip="Hapus File">
                <i class="fas fa-times"></i>
            </button>
        `;

    fileList.appendChild(fileItem);

    // Remove file button
    fileItem.querySelector(".remove-file").addEventListener("click", () => {
      // Hapus dari DOM
      fileItem.remove();

      // Hapus dari array yang akan diupload
      if (type === "lab") {
        labFilesToUpload = labFilesToUpload.filter(
          (f) =>
            `${type}-${f.name}-${f.size}-${Math.random()
              .toString(36)
              .substring(2, 9)}` !== fileId
        );
      } else if (type === "resep") {
        resepFilesToUpload = resepFilesToUpload.filter(
          (f) =>
            `${type}-${f.name}-${f.size}-${Math.random()
              .toString(36)
              .substring(2, 9)}` !== fileId
        );
      }
      utils.showToast(`File ${file.name} dihapus dari daftar.`, "info");
    });

    // Re-initialize tooltips for new elements
    if (
      window.appModule &&
      typeof window.appModule.initializeTooltips === "function"
    ) {
      window.appModule.initializeTooltips();
    }
  }

  // Handle consultation form submission
  async function handleConsultationSubmit(e) {
    e.preventDefault();

    if (!selectedPatient) {
      utils.showToast("Silakan pilih pasien terlebih dahulu", "error");
      return;
    }

    utils.showLoading();

    try {
      const formData = new FormData(e.target);
      const consultationData = {
        patientId: formData.get("patientId"),
        subjective: formData.get("subjective"),
        objective: formData.get("objective"),
        assessment: formData.get("assessment"),
        plan: formData.get("plan"),
        therapy: formData.get("therapy"),
        // tanggalKonsultasi akan diset di backend sebagai Date objek
        files: {
          lab: [],
          resep: [],
        },
      };

      // Upload files dari array labFilesToUpload
      for (const file of labFilesToUpload) {
        const uploadResult = await api.uploadFile(
          file,
          "lab",
          selectedPatient._id
        );
        consultationData.files.lab.push(uploadResult);
      }

      // Upload files dari array resepFilesToUpload
      for (const file of resepFilesToUpload) {
        const uploadResult = await api.uploadFile(
          file,
          "resep",
          selectedPatient._id
        );
        consultationData.files.resep.push(uploadResult);
      }

      // Save consultation
      const response = await api.createConsultation(consultationData);

      utils.showToast("Data konsultasi berhasil disimpan", "success");

      // Reset form
      e.target.reset();
      document.getElementById("lab-file-list").innerHTML = "";
      document.getElementById("resep-file-list").innerHTML = "";

      // Penting: Reset array file setelah upload berhasil
      labFilesToUpload = [];
      resepFilesToUpload = [];

      // Reload previous consultations
      loadPreviousConsultations(selectedPatient._id);
    } catch (error) {
      console.error("Error saving consultation:", error);
      utils.showToast(
        "Gagal menyimpan data konsultasi: " + error.message,
        "error"
      );
    } finally {
      utils.hideLoading();
    }
  }

  // Load previous consultations
  async function loadPreviousConsultations(patientId) {
    try {
      const consultations = await api.getConsultations(patientId);
      displayPreviousConsultations(consultations);
    } catch (error) {
      console.error("Error loading consultations:", error);
      document.getElementById("previous-consultations-list").innerHTML =
        '<p class="no-data">Gagal memuat riwayat konsultasi</p>';
    }
  }

  // Display previous consultations
  function displayPreviousConsultations(consultations) {
    const container = document.getElementById("previous-consultations-list");

    if (!consultations || consultations.length === 0) {
      container.innerHTML =
        '<p class="no-data">Belum ada riwayat konsultasi</p>';
      return;
    }

    // Sort consultations by date (newest first)
    const sortedConsultations = consultations.sort((a, b) => {
      const dateA = new Date(a.tanggalKonsultasi);
      const dateB = new Date(b.tanggalKonsultasi);
      return dateB - dateA;
    });

    container.innerHTML = "";

    sortedConsultations.forEach((consultation) => {
      const consultationItem = document.createElement("div");
      consultationItem.className = "consultation-item";

      consultationItem.innerHTML = `
                <div class="consultation-header">
                    <h4>Konsultasi - ${utils.formatDateOnly(
                      new Date(consultation.tanggalKonsultasi)
                    )}</h4>
                    <div class="consultation-actions">
                        <button class="btn btn-sm btn-primary view-consultation" data-id="${
                          consultation._id
                        }" data-tooltip="Lihat Detail">
                            <i class="fas fa-eye"></i> Lihat
                        </button>
                        <button class="btn btn-sm btn-secondary export-consultation-pdf" data-id="${
                          consultation._id
                        }" data-tooltip="Export PDF">
                            <i class="fas fa-file-pdf"></i> PDF
                        </button>
                        <button class="btn btn-sm btn-danger delete-consultation" data-id="${
                          consultation._id
                        }" data-tooltip="Hapus Konsultasi">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="consultation-summary">
                    <p><strong>Subjective:</strong> ${
                      consultation.subjective
                        ? consultation.subjective.substring(0, 100) +
                          (consultation.subjective.length > 100 ? "..." : "")
                        : "-"
                    }</p>
                    <p><strong>Assessment:</strong> ${
                      consultation.assessment
                        ? consultation.assessment.substring(0, 100) +
                          (consultation.assessment.length > 100 ? "..." : "")
                        : "-"
                    }</p>
                </div>
            `;

      container.appendChild(consultationItem);
    });

    // Add event listeners (perlu dipanggil ulang setiap kali list diperbarui)
    container.querySelectorAll(".view-consultation").forEach((btn) => {
      btn.addEventListener("click", () => viewConsultation(btn.dataset.id));
    });

    container.querySelectorAll(".export-consultation-pdf").forEach((btn) => {
      btn.addEventListener("click", () =>
        exportConsultationPDF(btn.dataset.id)
      );
    });

    container.querySelectorAll(".delete-consultation").forEach((btn) => {
      btn.addEventListener("click", () => deleteConsultation(btn.dataset.id));
    });

    // Re-initialize tooltips for new elements
    if (
      window.appModule &&
      typeof window.appModule.initializeTooltips === "function"
    ) {
      window.appModule.initializeTooltips();
    }
  }

  // View consultation details
  async function viewConsultation(consultationId) {
    try {
      utils.showLoading();
      const consultation = await api.getConsultation(consultationId);
      utils.hideLoading();

      // Create modal to show consultation details
      const modal = document.createElement("div");
      modal.className = "modal";
      modal.classList.add("is-open"); // Tambahkan kelas 'is-open'
      modal.style.display = "block";

      modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Detail Konsultasi</h3>
                        <span class="close-modal">&times;</span>
                    </div>
                    <div class="modal-body">
                        <div class="consultation-detail">
                            <h4>Informasi Konsultasi</h4>
                            <p><strong>Tanggal:</strong> ${utils.formatDate(
                              new Date(consultation.tanggalKonsultasi)
                            )}</p>
                            
                            <h4>SOAP</h4>
                            <div class="soap-section">
                                <h5>Subjective:</h5>
                                <p>${consultation.subjective || "-"}</p>
                                
                                <h5>Objective:</h5>
                                <p>${consultation.objective || "-"}</p>
                                
                                <h5>Assessment:</h5>
                                <p>${consultation.assessment || "-"}</p>
                                
                                <h5>Plan:</h5>
                                <p>${consultation.plan || "-"}</p>
                            </div>
                            
                            <h4>Therapy</h4>
                            <p>${consultation.therapy || "-"}</p>
                            
                            ${
                              consultation.files &&
                              consultation.files.lab &&
                              consultation.files.lab.length > 0
                                ? `
                                <h4>Hasil Laboratorium</h4>
                                <div class="file-list">
                                    ${consultation.files.lab
                                      .map(
                                        (file) => `
                                        <div class="file-item">
                                            <a href="/uploads/${
                                              file.filename
                                            }" target="_blank" data-tooltip="Lihat File">
                                                <i class="fas ${
                                                  utils.isImageFile(
                                                    file.filename
                                                  )
                                                    ? "fa-image"
                                                    : "fa-file-pdf"
                                                }"></i>
                                                ${file.originalname}
                                            </a>
                                        </div>
                                    `
                                      )
                                      .join("")}
                                </div>
                            `
                                : ""
                            }
                            
                            ${
                              consultation.files &&
                              consultation.files.resep &&
                              consultation.files.resep.length > 0
                                ? `
                                <h4>Resep</h4>
                                <div class="file-list">
                                    ${consultation.files.resep
                                      .map(
                                        (file) => `
                                        <div class="file-item">
                                            <a href="/uploads/${
                                              file.filename
                                            }" target="_blank" data-tooltip="Lihat File">
                                                <i class="fas ${
                                                  utils.isImageFile(
                                                    file.filename
                                                  )
                                                    ? "fa-image"
                                                    : "fa-file-pdf"
                                                }"></i>
                                                ${file.originalname}
                                            </a>
                                        </div>
                                    `
                                      )
                                      .join("")}
                                </div>
                            `
                                : ""
                            }
                        </div>
                    </div>
                </div>
            `;

      document.body.appendChild(modal);

      // Close modal
      modal.querySelector(".close-modal").addEventListener("click", () => {
        modal.remove();
      });

      // Close modal when clicking outside
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.remove();
        }
      });

      // Re-initialize tooltips for new elements
      if (
        window.appModule &&
        typeof window.appModule.initializeTooltips === "function"
      ) {
        window.appModule.initializeTooltips();
      }
    } catch (error) {
      console.error("Error loading consultation:", error);
      utils.showToast("Gagal memuat detail konsultasi", "error");
      utils.hideLoading();
    }
  }

  // Delete consultation
  async function deleteConsultation(consultationId) {
    if (!confirm("Apakah Anda yakin ingin menghapus data konsultasi ini?")) {
      return;
    }

    try {
      utils.showLoading();
      await api.deleteConsultation(consultationId);
      utils.showToast("Konsultasi berhasil dihapus", "success");

      // Hapus file terkait jika ada
      const consultationToDelete = await api.getConsultation(consultationId);
      if (consultationToDelete.files) {
        const allFiles = [
          ...consultationToDelete.files.lab,
          ...consultationToDelete.files.resep,
        ];
        for (const file of allFiles) {
          await api.deleteFile(file.filename).catch((fileError) => {
            console.warn(`Failed to delete file ${file.filename}:`, fileError);
            // Lanjutkan meskipun ada error menghapus file
          });
        }
      }

      // Muat ulang riwayat konsultasi
      if (selectedPatient) {
        loadPreviousConsultations(selectedPatient._id);
      }
    } catch (error) {
      console.error("Error deleting consultation:", error);
      utils.showToast("Gagal menghapus konsultasi: " + error.message, "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Export consultation to PDF
  async function exportConsultationPDF(consultationId) {
    try {
      utils.showLoading();

      const consultation = await api.getConsultation(consultationId);
      // Patient data sudah ada di object consultation karena populasi di backend
      const patient = consultation.patientId; // Ini sudah objek pasien

      if (!patient) {
        throw new Error("Data pasien tidak ditemukan untuk konsultasi ini.");
      }

      const dataToExport = {
        ...consultation,
        patient: patient, // Pastikan menggunakan objek patient yang sudah dipopulasi
      };

      utils.exportToPDF(dataToExport, "consultation");
      utils.showToast("Export PDF konsultasi berhasil.", "success");
    } catch (error) {
      console.error("Error exporting consultation:", error);
      utils.showToast(
        "Gagal mengekspor konsultasi ke PDF: " + error.message,
        "error"
      );
    } finally {
      utils.hideLoading();
    }
  }

  // Export module functions for app.js
  window.konsultasiModule = {
    loadPatients, // Agar bisa dipanggil dari app.js saat pindah halaman
    searchPatients,
    selectPatient,
  };
});
```

---

### 5. `pendaftaran.js`

**Perubahan:**

- **Form Reset:** Menambahkan `utils.showToast` saat form di-reset.
- **Error Handling Card Number:** Menampilkan pesan error yang lebih spesifik jika gagal generate nomor kartu.
- **Module Export:** Mengekspor `fillPatientForm` dan `triggerCardNumberGeneration` agar bisa dipanggil dari `dashboard.js` dan `app.js` untuk fitur edit.

```javascript
// Pendaftaran functionality
document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("form-pendaftaran");
  const namaInput = document.getElementById("nama");
  const noKartuInput = document.getElementById("no-kartu");
  const provinsiSelect = document.getElementById("provinsi");
  const kabupatenSelect = document.getElementById("kabupaten");
  const kecamatanSelect = document.getElementById("kecamatan");
  const kelurahanSelect = document.getElementById("kelurahan");
  const noHpInput = document.getElementById("no-hp");
  const tensiInput = document.getElementById("tensi");

  let isGeneratingCardNumber = false;
  let currentPatientId = null; // Untuk menyimpan ID pasien saat mode edit

  // Pastikan form pendaftaran memiliki kelas 'active-form-page' saat halaman ini aktif
  // Ini akan ditangani oleh app.js saat navigasi.
  // form.classList.add('active-form-page');

  // Load provinces on page load
  loadProvinces();

  // Event listeners
  namaInput.addEventListener("input", utils.debounce(handleNamaInput, 500));
  provinsiSelect.addEventListener("change", handleProvinsiChange);
  kabupatenSelect.addEventListener("change", handleKabupatenChange);
  kecamatanSelect.addEventListener("change", handleKecamatanChange);

  // Form validation on input
  form.addEventListener("input", handleFormInput);

  // Form submission
  form.addEventListener("submit", handleFormSubmit);

  // Form reset
  form.addEventListener("reset", handleFormReset);

  // Load provinces
  async function loadProvinces() {
    try {
      const provinces = await api.getProvinces();
      populateSelect(provinsiSelect, provinces, "id", "name", "Pilih Provinsi");
    } catch (error) {
      console.error("Error loading provinces:", error);
      utils.showToast("Gagal memuat data provinsi", "error");
    }
  }

  // Handle nama input to generate card number
  async function handleNamaInput(e) {
    const nama = e.target.value.trim();

    // Hanya generate jika bukan mode edit dan nomor kartu belum ada
    if (
      nama &&
      !isGeneratingCardNumber &&
      !currentPatientId &&
      !noKartuInput.value
    ) {
      isGeneratingCardNumber = true;

      try {
        const cardNumber = await utils.generateCardNumber(nama);
        if (cardNumber) {
          noKartuInput.value = cardNumber;
        }
      } catch (error) {
        console.error("Error generating card number:", error);
        utils.showToast(
          "Gagal generate nomor kartu: " + error.message,
          "error"
        );
      } finally {
        isGeneratingCardNumber = false;
      }
    } else if (!nama && !currentPatientId) {
      // Jika nama kosong dan bukan mode edit
      noKartuInput.value = "";
    }
  }

  // Fungsi untuk memicu generasi nomor kartu secara eksternal (misal dari app.js)
  function triggerCardNumberGeneration() {
    handleNamaInput({ target: namaInput });
  }

  // Handle provinsi change
  async function handleProvinsiChange(e) {
    const provinsiId = e.target.value;

    // Reset dependent selects
    kabupatenSelect.innerHTML =
      '<option value="">Pilih Kabupaten/Kota</option>';
    kecamatanSelect.innerHTML = '<option value="">Pilih Kecamatan</option>';
    kelurahanSelect.innerHTML =
      '<option value="">Pilih Kelurahan/Desa</option>';

    kabupatenSelect.disabled = true;
    kecamatanSelect.disabled = true;
    kelurahanSelect.disabled = true;

    if (provinsiId) {
      try {
        const regencies = await api.getRegencies(provinsiId);
        populateSelect(
          kabupatenSelect,
          regencies,
          "id",
          "name",
          "Pilih Kabupaten/Kota"
        );
        kabupatenSelect.disabled = false;
      } catch (error) {
        console.error("Error loading regencies:", error);
        utils.showToast("Gagal memuat data kabupaten/kota", "error");
      }
    }
  }

  // Handle kabupaten change
  async function handleKabupatenChange(e) {
    const kabupatenId = e.target.value;

    // Reset dependent selects
    kecamatanSelect.innerHTML = '<option value="">Pilih Kecamatan</option>';
    kelurahanSelect.innerHTML =
      '<option value="">Pilih Kelurahan/Desa</option>';

    kecamatanSelect.disabled = true;
    kelurahanSelect.disabled = true;

    if (kabupatenId) {
      try {
        const districts = await api.getDistricts(kabupatenId);
        populateSelect(
          kecamatanSelect,
          districts,
          "id",
          "name",
          "Pilih Kecamatan"
        );
        kecamatanSelect.disabled = false;
      } catch (error) {
        console.error("Error loading districts:", error);
        utils.showToast("Gagal memuat data kecamatan", "error");
      }
    }
  }

  // Handle kecamatan change
  async function handleKecamatanChange(e) {
    const kecamatanId = e.target.value;

    // Reset dependent select
    kelurahanSelect.innerHTML =
      '<option value="">Pilih Kelurahan/Desa</option>';
    kelurahanSelect.disabled = true;

    if (kecamatanId) {
      try {
        const villages = await api.getVillages(kecamatanId);
        populateSelect(
          kelurahanSelect,
          villages,
          "id",
          "name",
          "Pilih Kelurahan/Desa"
        );
        kelurahanSelect.disabled = false;
      } catch (error) {
        console.error("Error loading villages:", error);
        utils.showToast("Gagal memuat data kelurahan/desa", "error");
      }
    }
  }

  // Populate select element
  function populateSelect(
    selectElement,
    data,
    valueKey,
    textKey,
    defaultOptionText = "Pilih..."
  ) {
    selectElement.innerHTML = `<option value="">${defaultOptionText}</option>`;

    data.forEach((item) => {
      const option = document.createElement("option");
      option.value = item[valueKey];
      option.textContent = item[textKey];
      selectElement.appendChild(option);
    });
  }

  // Handle form input validation
  function handleFormInput(e) {
    const target = e.target;
    const value = target.value.trim();
    const fieldName = target.name;

    // Clear previous error
    const errorElement = document.getElementById(`error-${fieldName}`);
    if (errorElement) {
      errorElement.textContent = "";
      errorElement.style.display = "none";
    }

    // Validate based on input type
    if (target.hasAttribute("required") && !value) {
      showFieldError(fieldName, "Field ini wajib diisi");
      return; // Hentikan validasi lebih lanjut jika field wajib kosong
    }

    switch (fieldName) {
      case "nama":
        if (value && !utils.validateName(value)) {
          showFieldError(
            fieldName,
            "Nama hanya boleh mengandung huruf dan karakter umum seperti (spasi, ' . -)"
          );
        }
        break;

      case "noHp":
        if (value && !utils.validatePhoneNumber(value)) {
          showFieldError(
            fieldName,
            "Format nomor HP tidak valid (contoh: 081234567890 atau 6281234567890)"
          );
        }
        break;

      case "tensi":
        if (value && !utils.validateBloodPressure(value)) {
          showFieldError(
            fieldName,
            "Format tensi tidak valid (contoh: 120/80, 70-250/40-150)"
          );
        }
        break;

      case "umur":
        if (
          value &&
          (parseInt(value) < 1 ||
            parseInt(value) > 120 ||
            isNaN(parseInt(value)))
        ) {
          showFieldError(fieldName, "Umur harus antara 1-120 tahun");
        }
        break;

      case "tb":
        if (
          value &&
          (parseInt(value) < 50 ||
            parseInt(value) > 250 ||
            isNaN(parseInt(value)))
        ) {
          showFieldError(fieldName, "Tinggi badan harus antara 50-250 cm");
        }
        break;

      case "bb":
        if (
          value &&
          (parseFloat(value) < 10 ||
            parseFloat(value) > 300 ||
            isNaN(parseFloat(value)))
        ) {
          showFieldError(fieldName, "Berat badan harus antara 10-300 kg");
        }
        break;
      case "provinsi":
      case "kabupaten":
      case "kecamatan":
      case "kelurahan":
      case "jenisKelamin":
      case "petugas":
        if (!value) {
          showFieldError(fieldName, "Silakan pilih salah satu opsi");
        }
        break;
    }
  }

  // Show field error
  function showFieldError(fieldName, message) {
    const errorElement = document.getElementById(`error-${fieldName}`);
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.style.display = "block";
    }
  }

  // Handle form submission
  async function handleFormSubmit(e) {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      utils.showToast("Silakan periksa kembali input Anda", "error");
      return;
    }

    // Show loading
    utils.showLoading();

    try {
      // Get form data
      const formData = new FormData(form);
      const patientData = {
        noKartu: formData.get("noKartu"),
        nama: formData.get("nama"),
        jenisKelamin: formData.get("jenisKelamin"),
        umur: parseInt(formData.get("umur")),
        noHp: formData.get("noHp"),
        alamat: formData.get("alamat"),
        provinsi: provinsiSelect.options[provinsiSelect.selectedIndex].text,
        kabupaten: kabupatenSelect.options[kabupatenSelect.selectedIndex].text,
        kecamatan: kecamatanSelect.options[kecamatanSelect.selectedIndex].text,
        kelurahan: kelurahanSelect.options[kelurahanSelect.selectedIndex].text,
        tensi: formData.get("tensi"),
        tb: parseInt(formData.get("tb")),
        bb: parseFloat(formData.get("bb")),
        // tanggalDaftar dan terakhirDiUpdate akan diset di backend sebagai Date objek
        petugas: formData.get("petugas"),
      };

      let response;
      if (currentPatientId) {
        // Mode edit
        response = await api.updatePatient(currentPatientId, patientData);
        utils.showToast("Data pasien berhasil diupdate", "success");
      } else {
        // Mode buat baru
        response = await api.createPatient(patientData);
        utils.showToast("Data pasien berhasil disimpan", "success");
      }

      // Reset form
      form.reset();
      handleFormReset(); // Panggil juga fungsi reset custom

      // Update dashboard if active
      if (document.getElementById("dashboard").classList.contains("active")) {
        window.dashboardModule?.loadDashboardData();
      }
    } catch (error) {
      console.error("Error saving patient data:", error);
      utils.showToast("Gagal menyimpan data pasien: " + error.message, "error");
    } finally {
      utils.hideLoading();
    }
  }

  // Handle form reset
  function handleFormReset() {
    // Clear all error messages
    const errorElements = document.querySelectorAll(".error-message");
    errorElements.forEach((element) => {
      element.textContent = "";
      element.style.display = "none";
    });

    // Reset dependent selects
    kabupatenSelect.innerHTML =
      '<option value="">Pilih Kabupaten/Kota</option>';
    kecamatanSelect.innerHTML = '<option value="">Pilih Kecamatan</option>';
    kelurahanSelect.innerHTML =
      '<option value="">Pilih Kelurahan/Desa</option>';

    kabupatenSelect.disabled = true;
    kecamatanSelect.disabled = true;
    kelurahanSelect.disabled = true;

    currentPatientId = null; // Keluar dari mode edit
    noKartuInput.value = ""; // Kosongkan nomor kartu
    // Reload provinces untuk memastikan opsi default
    loadProvinces();
    utils.showToast("Formulir pendaftaran telah direset.", "info");
  }

  // Validate entire form
  function validateForm() {
    let isValid = true;
    const requiredFields = form.querySelectorAll("[required]");

    requiredFields.forEach((field) => {
      const value = field.value.trim();
      const fieldName = field.name;

      // Clear previous error for this field before re-validation
      const errorElement = document.getElementById(`error-${fieldName}`);
      if (errorElement) {
        errorElement.textContent = "";
        errorElement.style.display = "none";
      }

      if (!value) {
        showFieldError(fieldName, "Field ini wajib diisi");
        isValid = false;
        return;
      }

      // Additional validation
      switch (fieldName) {
        case "nama":
          if (!utils.validateName(value)) {
            showFieldError(
              fieldName,
              "Nama hanya boleh mengandung huruf dan karakter umum seperti (spasi, ' . -)"
            );
            isValid = false;
          }
          break;

        case "noHp":
          if (!utils.validatePhoneNumber(value)) {
            showFieldError(
              fieldName,
              "Format nomor HP tidak valid (contoh: 081234567890 atau 6281234567890)"
            );
            isValid = false;
          }
          break;

        case "tensi":
          if (!utils.validateBloodPressure(value)) {
            showFieldError(
              fieldName,
              "Format tensi tidak valid (contoh: 120/80, 70-250/40-150)"
            );
            isValid = false;
          }
          break;

        case "umur":
          if (
            parseInt(value) < 1 ||
            parseInt(value) > 120 ||
            isNaN(parseInt(value))
          ) {
            showFieldError(fieldName, "Umur harus antara 1-120 tahun");
            isValid = false;
          }
          break;

        case "tb":
          if (
            parseInt(value) < 50 ||
            parseInt(value) > 250 ||
            isNaN(parseInt(value))
          ) {
            showFieldError(fieldName, "Tinggi badan harus antara 50-250 cm");
            isValid = false;
          }
          break;

        case "bb":
          if (
            parseFloat(value) < 10 ||
            parseFloat(value) > 300 ||
            isNaN(parseFloat(value))
          ) {
            showFieldError(fieldName, "Berat badan harus antara 10-300 kg");
            isValid = false;
          }
          break;
        case "provinsi":
        case "kabupaten":
        case "kecamatan":
        case "kelurahan":
        case "jenisKelamin":
        case "petugas":
          if (!value) {
            showFieldError(fieldName, "Silakan pilih salah satu opsi");
            isValid = false;
          }
          break;
      }
    });

    return isValid;
  }

  // Fungsi untuk mengisi form dengan data pasien (untuk edit)
  async function fillPatientForm(patient) {
    currentPatientId = patient._id; // Set ID pasien untuk mode edit

    // Isi data dasar
    noKartuInput.value = patient.noKartu || "";
    namaInput.value = patient.nama || "";
    document.getElementById("jenis-kelamin").value = patient.jenisKelamin || "";
    document.getElementById("umur").value = patient.umur || "";
    document.getElementById("no-hp").value = patient.noHp || "";
    document.getElementById("alamat").value = patient.alamat || "";
    document.getElementById("tensi").value = patient.tensi || "";
    document.getElementById("tb").value = patient.tb || "";
    document.getElementById("bb").value = patient.bb || "";
    document.getElementById("petugas").value = patient.petugas || "";

    // Load data lokasi dan pilih yang sesuai
    await loadLocationDataForEdit(patient);

    utils.showToast(
      `Formulir diisi untuk edit pasien ${patient.nama}.`,
      "info"
    );
    // Pastikan counter karakter dan formatting input diperbarui
    form
      .querySelectorAll("textarea[maxlength]")
      .forEach((textarea) => textarea.dispatchEvent(new Event("input")));
    form
      .querySelectorAll("input")
      .forEach((input) => input.dispatchEvent(new Event("input")));
  }

  async function loadLocationDataForEdit(patient) {
    try {
      // Load provinces
      const provinces = await api.getProvinces();
      populateSelect(provinsiSelect, provinces, "id", "name", "Pilih Provinsi");
      const selectedProvince = provinces.find(
        (p) => p.name === patient.provinsi
      );
      if (selectedProvince) {
        provinsiSelect.value = selectedProvince.id;
        provinsiSelect.dispatchEvent(new Event("change")); // Memicu loading kabupaten
      }

      // Tunggu sebentar agar event change selesai diproses dan kabupaten terisi
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Load regencies
      const regencies = await api.getRegencies(provinsiSelect.value);
      populateSelect(
        kabupatenSelect,
        regencies,
        "id",
        "name",
        "Pilih Kabupaten/Kota"
      );
      const selectedRegency = regencies.find(
        (r) => r.name === patient.kabupaten
      );
      if (selectedRegency) {
        kabupatenSelect.value = selectedRegency.id;
        kabupatenSelect.dispatchEvent(new Event("change")); // Memicu loading kecamatan
      }

      await new Promise((resolve) => setTimeout(resolve, 100));

      // Load districts
      const districts = await api.getDistricts(kabupatenSelect.value);
      populateSelect(
        kecamatanSelect,
        districts,
        "id",
        "name",
        "Pilih Kecamatan"
      );
      const selectedDistrict = districts.find(
        (d) => d.name === patient.kecamatan
      );
      if (selectedDistrict) {
        kecamatanSelect.value = selectedDistrict.id;
        kecamatanSelect.dispatchEvent(new Event("change")); // Memicu loading kelurahan
      }

      await new Promise((resolve) => setTimeout(resolve, 100));

      // Load villages
      const villages = await api.getVillages(kecamatanSelect.value);
      populateSelect(
        kelurahanSelect,
        villages,
        "id",
        "name",
        "Pilih Kelurahan/Desa"
      );
      const selectedVillage = villages.find(
        (v) => v.name === patient.kelurahan
      );
      if (selectedVillage) {
        kelurahanSelect.value = selectedVillage.id;
      }
    } catch (error) {
      console.error("Error loading location data for edit:", error);
      utils.showToast("Gagal memuat data lokasi untuk edit", "error");
    }
  }

  // Export modul pendaftaran agar bisa diakses dari dashboard.js
  window.pendaftaranModule = {
    fillPatientForm,
    triggerCardNumberGeneration, // Untuk memicu generate nomor kartu dari app.js
  };
});
```

---

### 6. `server.js`

**Perubahan:**

- **MongoDB Schema - Date Type:** Mengubah `tanggalDaftar`, `terakhirDiUpdate` (Patient), dan `tanggalKonsultasi` (Consultation) dari `String` menjadi `Date`. Ini adalah praktik terbaik untuk menyimpan tanggal di database, memungkinkan query yang lebih mudah dan akurat.
- **API `POST` Pasien & Konsultasi:** Mengatur `tanggalDaftar`, `terakhirDiUpdate`, dan `tanggalKonsultasi` menggunakan `new Date()` di backend. Ini memastikan konsistensi data.
- **API `PUT` Pasien:** Mengupdate `terakhirDiUpdate` dengan `new Date()`.
- **API `GET` Statistik (`patientsToday`):** Logika query `patientsToday` diubah untuk memanfaatkan tipe `Date` dengan operator `$gte` dan `$lt`, sehingga lebih akurat dalam menghitung pasien yang terdaftar hari ini.
- **Multer Error Handling:** Menambahkan middleware error handling khusus untuk `multer.MulterError` dan error dari `fileFilter` Multer, sehingga respons ke frontend lebih spesifik dan HTTP status code yang benar (400 Bad Request) dapat dikirim.
- **File Delete Endpoint:** Memastikan endpoint delete file `DELETE /api/files/:filename` memiliki path yang konsisten.

```javascript
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// MongoDB Connection
mongoose
  .connect(
    process.env.MONGODB_URI ||
      "mongodb://localhost:27017/klinik-penyakit-dalam",
    {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    }
  )
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      // Meneruskan error ke middleware dengan pesan spesifik
      cb(new Error("Only .png, .jpg, .jpeg and .pdf format allowed!"), false);
    }
  },
});

// Schemas
const patientSchema = new mongoose.Schema(
  {
    noKartu: { type: String, required: true, unique: true },
    nama: { type: String, required: true },
    jenisKelamin: { type: String, required: true },
    umur: { type: Number, required: true },
    noHp: { type: String, required: true },
    alamat: { type: String, required: true },
    provinsi: { type: String, required: true },
    kabupaten: { type: String, required: true },
    kecamatan: { type: String, required: true },
    kelurahan: { type: String, required: true },
    tensi: { type: String, required: true },
    tb: { type: Number, required: true },
    bb: { type: Number, required: true },
    // Mengubah tipe menjadi Date
    tanggalDaftar: { type: Date, required: true },
    terakhirDiUpdate: { type: Date, required: true },
    petugas: { type: String, required: true },
  },
  { timestamps: true }
);

const consultationSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    subjective: { type: String },
    objective: { type: String },
    assessment: { type: String },
    plan: { type: String },
    therapy: { type: String },
    // Mengubah tipe menjadi Date
    tanggalKonsultasi: { type: Date, required: true },
    files: {
      lab: [
        {
          filename: String,
          originalname: String,
          path: String,
          size: Number,
          mimetype: String,
        },
      ],
      resep: [
        {
          filename: String,
          originalname: String,
          path: String,
          size: Number,
          mimetype: String,
        },
      ],
    },
  },
  { timestamps: true }
);

const cardNumberSchema = new mongoose.Schema({
  letter: { type: String, required: true, unique: true },
  lastNumber: { type: Number, required: true, default: 0 },
});

// Models
const Patient = mongoose.model("Patient", patientSchema);
const Consultation = mongoose.model("Consultation", consultationSchema);
const CardNumber = mongoose.model("CardNumber", cardNumberSchema);

// API Routes

// Patient routes
app.get("/api/patients", async (req, res) => {
  try {
    const patients = await Patient.find().sort({ createdAt: -1 });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/patients/:id", async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }
    res.json(patient);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/patients", async (req, res) => {
  try {
    const patientData = {
      ...req.body,
      tanggalDaftar: new Date(), // Set tanggal daftar di backend
      terakhirDiUpdate: new Date(), // Set tanggal update di backend
    };
    const patient = new Patient(patientData);
    const savedPatient = await patient.save();
    res.status(201).json(savedPatient);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put("/api/patients/:id", async (req, res) => {
  try {
    const patientData = {
      ...req.body,
      terakhirDiUpdate: new Date(), // Update tanggal terakhir diupdate
    };
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      patientData,
      { new: true, runValidators: true }
    );
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }
    res.json(patient);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete("/api/patients/:id", async (req, res) => {
  try {
    const patient = await Patient.findByIdAndDelete(req.params.id);
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }
    res.json({ message: "Patient deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/patients/search", async (req, res) => {
  try {
    const query = req.query.q;
    const patients = await Patient.find({
      $or: [
        { nama: { $regex: query, $options: "i" } },
        { noKartu: { $regex: query, $options: "i" } },
      ],
    });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Consultation routes
app.get("/api/consultations", async (req, res) => {
  try {
    const { patientId } = req.query;
    const filter = patientId ? { patientId } : {};
    const consultations = await Consultation.find(filter)
      .populate("patientId")
      .sort({ createdAt: -1 }); // Menggunakan createdAt dari timestamps mongoose
    res.json(consultations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/consultations/:id", async (req, res) => {
  try {
    const consultation = await Consultation.findById(req.params.id).populate(
      "patientId"
    );
    if (!consultation) {
      return res.status(404).json({ message: "Consultation not found" });
    }
    res.json(consultation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/consultations", async (req, res) => {
  try {
    const consultationData = {
      ...req.body,
      tanggalKonsultasi: new Date(), // Set tanggal konsultasi di backend
    };
    const consultation = new Consultation(consultationData);
    const savedConsultation = await consultation.save();
    res.status(201).json(savedConsultation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put("/api/consultations/:id", async (req, res) => {
  try {
    const consultation = await Consultation.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!consultation) {
      return res.status(404).json({ message: "Consultation not found" });
    }
    res.json(consultation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete("/api/consultations/:id", async (req, res) => {
  try {
    const consultation = await Consultation.findByIdAndDelete(req.params.id);
    if (!consultation) {
      return res.status(404).json({ message: "Consultation not found" });
    }
    res.json({ message: "Consultation deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// File upload routes
app.post("/api/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      // Ini seharusnya ditangani oleh Multer error handling middleware
      return res.status(400).json({ message: "No file uploaded" });
    }

    const fileInfo = {
      filename: req.file.filename,
      originalname: req.file.originalname,
      path: req.file.path,
      size: req.file.size,
      mimetype: req.file.mimetype,
    };

    res.json(fileInfo);
  } catch (error) {
    // Ini akan menangkap error lain selain dari Multer itu sendiri
    res.status(500).json({ message: error.message });
  }
});

app.delete("/api/files/:filename", async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, "uploads", filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ message: "File deleted successfully" });
    } else {
      res.status(404).json({ message: "File not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Statistics routes
app.get("/api/statistics", async (req, res) => {
  try {
    const totalPatients = await Patient.countDocuments();

    const today = new Date();
    today.setHours(0, 0, 0, 0); // Atur ke awal hari (00:00:00)
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1); // Atur ke awal hari berikutnya

    const patientsToday = await Patient.countDocuments({
      tanggalDaftar: { $gte: today, $lt: tomorrow },
    });

    const totalConsultations = await Consultation.countDocuments();

    const totalPrescriptions = await Consultation.countDocuments({
      "files.resep.0": { $exists: true }, // Cek jika ada setidaknya satu resep
    });

    res.json({
      totalPatients,
      patientsToday,
      totalConsultations,
      totalPrescriptions,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Utility routes
app.get("/api/utils/next-card-number", async (req, res) => {
  try {
    const letter = req.query.letter.toUpperCase();

    let cardNumber = await CardNumber.findOne({ letter });

    if (!cardNumber) {
      cardNumber = new CardNumber({ letter, lastNumber: 0 });
    }

    cardNumber.lastNumber += 1;
    await cardNumber.save();

    const cardNumberString = `${letter}-${cardNumber.lastNumber
      .toString()
      .padStart(5, "0")}`;

    res.json({ cardNumber: cardNumberString });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Indonesian regions data (simplified)
const provinces = [
  { id: "11", name: "Aceh" },
  { id: "12", name: "Sumatera Utara" },
  { id: "13", name: "Sumatera Barat" },
  { id: "14", name: "Riau" },
  { id: "15", name: "Jambi" },
  { id: "16", name: "Sumatera Selatan" },
  { id: "17", name: "Bengkulu" },
  { id: "18", name: "Lampung" },
  { id: "19", name: "Kepulauan Bangka Belitung" },
  { id: "21", name: "Kepulauan Riau" },
  { id: "31", name: "DKI Jakarta" },
  { id: "32", name: "Jawa Barat" },
  { id: "33", name: "Jawa Tengah" },
  { id: "34", name: "DI Yogyakarta" },
  { id: "35", name: "Jawa Timur" },
  { id: "36", name: "Banten" },
  { id: "51", name: "Bali" },
  { id: "52", name: "Nusa Tenggara Barat" },
  { id: "53", name: "Nusa Tenggara Timur" },
  { id: "61", name: "Kalimantan Barat" },
  { id: "62", name: "Kalimantan Tengah" },
  { id: "63", name: "Kalimantan Selatan" },
  { id: "64", name: "Kalimantan Timur" },
  { id: "65", name: "Kalimantan Utara" },
  { id: "71", name: "Sulawesi Utara" },
  { id: "72", name: "Sulawesi Tengah" },
  { id: "73", name: "Sulawesi Selatan" },
  { id: "74", name: "Sulawesi Tenggara" },
  { id: "75", name: "Gorontalo" },
  { id: "76", name: "Sulawesi Barat" },
  { id: "81", name: "Maluku" },
  { id: "82", name: "Maluku Utara" },
  { id: "91", name: "Papua Barat" },
  { id: "94", name: "Papua" },
];

const regencies = [
  // DKI Jakarta
  { id: "3171", name: "Kota Jakarta Selatan", provinceId: "31" },
  { id: "3172", name: "Kota Jakarta Timur", provinceId: "31" },
  { id: "3173", name: "Kota Jakarta Pusat", provinceId: "31" },
  { id: "3174", name: "Kota Jakarta Barat", provinceId: "31" },
  { id: "3175", name: "Kota Jakarta Utara", provinceId: "31" },
  { id: "3166", name: "Kepulauan Seribu", provinceId: "31" },
  // Jawa Barat
  { id: "3201", name: "Kabupaten Bogor", provinceId: "32" },
  { id: "3202", name: "Kabupaten Sukabumi", provinceId: "32" },
  { id: "3203", name: "Kabupaten Cianjur", provinceId: "32" },
  { id: "3204", name: "Kabupaten Bandung", provinceId: "32" },
  { id: "3205", name: "Kabupaten Garut", provinceId: "32" },
  { id: "3206", name: "Kabupaten Tasikmalaya", provinceId: "32" },
  { id: "3207", name: "Kabupaten Ciamis", provinceId: "32" },
  { id: "3208", name: "Kabupaten Kuningan", provinceId: "32" },
  { id: "3209", name: "Kabupaten Cirebon", provinceId: "32" },
  { id: "3210", name: "Kabupaten Majalengka", provinceId: "32" },
  { id: "3211", name: "Kabupaten Sumedang", provinceId: "32" },
  { id: "3212", name: "Kabupaten Indramayu", provinceId: "32" },
  { id: "3213", name: "Kabupaten Subang", provinceId: "32" },
  { id: "3214", name: "Kabupaten Purwakarta", provinceId: "32" },
  { id: "3215", name: "Kabupaten Karawang", provinceId: "32" },
  { id: "3216", name: "Kabupaten Bekasi", provinceId: "32" },
  { id: "3217", name: "Kabupaten Bandung Barat", provinceId: "32" },
  { id: "3218", name: "Kabupaten Pangandaran", provinceId: "32" },
  { id: "3271", name: "Kota Bogor", provinceId: "32" },
  { id: "3272", name: "Kota Sukabumi", provinceId: "32" },
  { id: "3273", name: "Kota Bandung", provinceId: "32" },
  { id: "3274", name: "Kota Cirebon", provinceId: "32" },
  { id: "3275", name: "Kota Bekasi", provinceId: "32" },
  { id: "3276", name: "Kota Depok", provinceId: "32" },
  { id: "3277", name: "Kota Cimahi", provinceId: "32" },
  { id: "3278", name: "Kota Tasikmalaya", provinceId: "32" },
  { id: "3279", name: "Kota Banjar", provinceId: "32" },
];

const districts = [
  // Jakarta Selatan
  { id: "317101", name: "Kecamatan Kebayoran Baru", regencyId: "3171" },
  { id: "317102", name: "Kecamatan Kebayoran Lama", regencyId: "3171" },
  { id: "317103", name: "Kecamatan Pesanggrahan", regencyId: "3171" },
  { id: "317104", name: "Kecamatan Cilandak", regencyId: "3171" },
  { id: "317105", name: "Kecamatan Pasar Minggu", regencyId: "3171" },
  { id: "317106", name: "Kecamatan Jagakarsa", regencyId: "3171" },
  { id: "317107", name: "Kecamatan Mampang Prapatan", regencyId: "3171" },
  { id: "317108", name: "Kecamatan Pancoran", regencyId: "3171" },
  { id: "317109", name: "Kecamatan Tebet", regencyId: "3171" },
  { id: "317110", name: "Kecamatan Setiabudi", regencyId: "3171" },
  // Jakarta Timur
  { id: "317201", name: "Kecamatan Matraman", regencyId: "3172" },
  { id: "317202", name: "Kecamatan Pulogadung", regencyId: "3172" },
  { id: "317203", name: "Kecamatan Jatinegara", regencyId: "3172" },
  { id: "317204", name: "Kecamatan Duren Sawit", regencyId: "3172" },
  { id: "317205", name: "Kecamatan Kramat Jati", regencyId: "3172" },
  { id: "317206", name: "Kecamatan Pasar Rebo", regencyId: "3172" },
  { id: "317207", name: "Kecamatan Ciracas", regencyId: "3172" },
  { id: "317208", name: "Kecamatan Cipayung", regencyId: "3172" },
  { id: "317209", name: "Kecamatan Makasar", regencyId: "3172" },
  { id: "317210", name: "Kecamatan Cakung", regencyId: "3172" },
];

const villages = [
  // Kebayoran Baru
  { id: "3171011001", name: "Kelurahan Selong", districtId: "317101" },
  { id: "3171011002", name: "Kelurahan Gunung", districtId: "317101" },
  { id: "3171011003", name: "Kelurahan Kramat Pela", districtId: "317101" },
  { id: "3171011004", name: "Kelurahan Gandaria Utara", districtId: "317101" },
  { id: "3171011005", name: "Kelurahan Cipete Utara", districtId: "317101" },
  { id: "3171011006", name: "Kelurahan Pulo", districtId: "317101" },
  { id: "3171011007", name: "Kelurahan Melawai", districtId: "317101" },
  { id: "3171011008", name: "Kelurahan Petogogan", districtId: "317101" },
  { id: "3171011009", name: "Kelurahan Rawa Barat", districtId: "317101" },
  { id: "3171011010", name: "Kelurahan Senayan", districtId: "317101" },
  // Kebayoran Lama
  { id: "3171021001", name: "Kelurahan Grogol Utara", districtId: "317102" },
  { id: "3171021002", name: "Kelurahan Grogol Selatan", districtId: "317102" },
  { id: "3171021003", name: "Kelurahan Cipulir", districtId: "317102" },
  {
    id: "3171021004",
    name: "Kelurahan Kebayoran Lama Selatan",
    districtId: "317102",
  },
  {
    id: "3171021005",
    name: "Kelurahan Kebayoran Lama Utara",
    districtId: "317102",
  },
  { id: "3171021006", name: "Kelurahan Pondok Pinang", districtId: "317102" },
];

app.get("/api/utils/provinces", (req, res) => {
  res.json(provinces);
});

app.get("/api/utils/regencies", (req, res) => {
  const provinceId = req.query.provinceId;
  const filteredRegencies = regencies.filter(
    (r) => r.provinceId === provinceId
  );
  res.json(filteredRegencies);
});

app.get("/api/utils/districts", (req, res) => {
  const regencyId = req.query.regencyId;
  const filteredDistricts = districts.filter((d) => d.regencyId === regencyId);
  res.json(filteredDistricts);
});

app.get("/api/utils/villages", (req, res) => {
  const districtId = req.query.districtId;
  const filteredVillages = villages.filter((v) => v.districtId === districtId);
  res.json(filteredVillages);
});

// Serve the main HTML file
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Error handling middleware untuk Multer dan error lainnya sebelum error handler umum
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ message: "Ukuran file terlalu besar. Maksimal 10MB." });
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res
        .status(400)
        .json({ message: "Terlalu banyak file yang diupload." });
    }
    return res.status(400).json({ message: err.message });
  } else if (
    err.message === "Only .png, .jpg, .jpeg and .pdf format allowed!"
  ) {
    return res.status(400).json({ message: err.message });
  } else if (err.name === "ValidationError") {
    // Mongoose validation errors
    const errors = Object.values(err.errors).map((el) => el.message);
    const errorMessage = `Data tidak valid: ${errors.join(", ")}`;
    return res.status(400).json({ message: errorMessage });
  }
  next(err); // Lanjutkan ke middleware error handling umum
});

// Error handling middleware umum
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Terjadi kesalahan pada server!" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

---

### 7. `utils.js`

**Perubahan:**

- **Timestamp Functions:** Menghapus `getCurrentTimestamp()` dan `parseTimestamp()` karena di backend sekarang menggunakan objek `Date` standar. Jika Anda _benar-benar_ masih membutuhkan format string `d,m,Y,H,i,s` di frontend, Anda bisa membuat ulang fungsi yang mengonversi dari/ke objek `Date`. Untuk saat ini, diasumsikan tidak diperlukan lagi untuk komunikasi backend.
- **`generateCardNumber`:** Menambahkan `throw new Error()` dengan pesan yang lebih spesifik untuk error.
- **Global `appModule`:** Menambahkan `window.appModule = { initializeTooltips, enhanceForms };` di `app.js` agar fungsi-fungsi tersebut bisa dipanggil secara modular di tempat lain (misalnya, di `dashboard.js` dan `konsultasi.js` setelah elemen DOM baru ditambahkan). Ini adalah alternatif yang lebih baik daripada membuat fungsi global sepenuhnya.
- **`exportToPDF`:** Menggunakan `new Date()` langsung untuk data tanggal karena backend sudah menyimpan sebagai Date.

```javascript
// Utility functions

// Global window.appModule for modular access to app.js functions
// Pastikan ini juga didefinisikan di app.js untuk mencegah undefined
window.appModule = window.appModule || {};

// Format date to Indonesian format
function formatDate(date) {
  const options = {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  };
  // Pastikan input adalah objek Date yang valid
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleDateString("id-ID", options);
}

// Format date only (without time)
function formatDateOnly(date) {
  const options = {
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  // Pastikan input adalah objek Date yang valid
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleDateString("id-ID", options);
}

// Format time only
function formatTimeOnly(date) {
  const options = {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  };
  // Pastikan input adalah objek Date yang valid
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleTimeString("id-ID", options);
}

// --- Fungsi timestamp d,m,Y,H,i,s tidak lagi relevan jika backend menggunakan Date objek ---
// Jika Anda benar-benar masih memerlukannya untuk format string tertentu di frontend,
// Anda bisa membuat fungsi konversi dari/ke Date.
// Namun, untuk interoperabilitas dengan backend yang sudah Date, lebih baik hindari ini.
// function getCurrentTimestamp() { ... }
// function parseTimestamp(timestamp) { ... }
// ---------------------------------------------------------------------------------------

// Validate phone number (Indonesian format)
function validatePhoneNumber(phone) {
  // Memperbarui regex untuk lebih akurat mencocokkan format Indo
  // Bisa dimulai dengan 08 atau 628, diikuti 6-10 digit angka
  const phoneRegex = /^(08|628)\d{6,10}$/;
  // Hapus spasi atau dash sebelum validasi
  return phoneRegex.test(phone.replace(/[-\s]/g, ""));
}

// Validate name (letters, spaces, dots, dashes, apostrophes)
function validateName(name) {
  const nameRegex = /^[a-zA-Z\s'.-]+$/;
  return nameRegex.test(name.trim());
}

// Validate blood pressure
function validateBloodPressure(bp) {
  // Memperbarui regex dan logika validasi: min 70/40, max 250/150
  const bpRegex = /^(\d{2,3})\/(\d{2,3})$/;
  const match = bp.match(bpRegex);

  if (!match) return false;

  const systolic = parseInt(match[1]);
  const diastolic = parseInt(match[2]);

  return (
    systolic >= 70 && systolic <= 250 && diastolic >= 40 && diastolic <= 150
  );
}

// Calculate BMI
function calculateBMI(weight, height) {
  if (isNaN(weight) || isNaN(height) || height <= 0) return 0;
  const heightInMeters = height / 100;
  return (weight / (heightInMeters * heightInMeters)).toFixed(1);
}

// Get BMI category
function getBMICategory(bmi) {
  if (isNaN(bmi) || bmi === 0) return "Tidak terhitung";
  if (bmi < 18.5) return "Kurus";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Gemuk";
  return "Obesitas";
}

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
  }).format(amount);
}

// Show loading overlay
function showLoading() {
  const loadingOverlay = document.getElementById("loading-overlay");
  if (loadingOverlay) {
    loadingOverlay.classList.add("active");
  }
}

// Hide loading overlay
function hideLoading() {
  const loadingOverlay = document.getElementById("loading-overlay");
  if (loadingOverlay) {
    loadingOverlay.classList.remove("active");
  }
}

// Show toast notification
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  // Bersihkan kelas tipe sebelumnya
  toast.className = "toast";
  toast.textContent = message;
  toast.classList.add(type);
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// Generate card number based on name
async function generateCardNumber(name) {
  try {
    if (!name || name.trim() === "") {
      throw new Error("Nama pasien tidak boleh kosong.");
    }

    // Get first letter of name
    const firstLetter = name.trim().charAt(0).toUpperCase();

    // Get next card number from API
    const response = await api.getNextCardNumber(firstLetter);
    if (!response || !response.cardNumber) {
      throw new Error("Respon API untuk nomor kartu tidak valid.");
    }
    return response.cardNumber;
  } catch (error) {
    console.error("Error generating card number:", error);
    // Lempar error agar pendaftaran.js bisa menangkapnya
    throw new Error(
      error.message ||
        "Gagal terhubung ke server untuk mendapatkan nomor kartu."
    );
  }
}

// Format file size
function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Get file extension
function getFileExtension(filename) {
  return filename.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2);
}

// Check if file is image
function isImageFile(filename) {
  const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp", "webp"];
  return imageExtensions.includes(getFileExtension(filename).toLowerCase());
}

// Check if file is PDF
function isPDFFile(filename) {
  return getFileExtension(filename).toLowerCase() === "pdf";
}

// Create download link (sudah tidak begitu digunakan jika langsung ke /uploads)
function createDownloadLink(filename, url) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename; // Ini akan mengunduh dengan nama asli
  link.target = "_blank";
  return link;
}

// Debounce function
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func.apply(this, args); // Gunakan .apply untuk mempertahankan konteks
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Throttle function
function throttle(func, limit) {
  let inThrottle;
  let lastFunc;
  let lastRan;
  return function () {
    const context = this;
    const args = arguments;
    if (!inThrottle) {
      func.apply(context, args);
      lastRan = Date.now();
      inThrottle = true;
    } else {
      clearTimeout(lastFunc);
      lastFunc = setTimeout(function () {
        if (Date.now() - lastRan >= limit) {
          func.apply(context, args);
          lastRan = Date.now();
        }
      }, limit - (Date.now() - lastRan));
    }
  };
}

// Local storage helpers
const storage = {
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Error saving to localStorage:", error);
      showToast("Gagal menyimpan data ke penyimpanan lokal.", "error");
    }
  },

  get: (key) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error("Error reading from localStorage:", error);
      showToast("Gagal membaca data dari penyimpanan lokal.", "error");
      return null;
    }
  },

  remove: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error("Error removing from localStorage:", error);
      showToast("Gagal menghapus data dari penyimpanan lokal.", "error");
    }
  },

  clear: () => {
    try {
      localStorage.clear();
    } catch (error) {
      console.error("Error clearing localStorage:", error);
      showToast("Gagal membersihkan penyimpanan lokal.", "error");
    }
  },
};

// Export to PDF
function exportToPDF(data, type = "patient") {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  // Add font support for Indonesian characters (jika diperlukan, perlu diunduh/ditempelkan)
  // jsPDF-Autotable sudah mendukung karakter Unicode jika font yang sesuai dimuat.
  // Default font Helvetica mungkin tidak mendukung semua karakter.
  // doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal'); // Perlu memastikan font ini tersedia
  // doc.setFont('Roboto');

  if (type === "patient") {
    doc.setFontSize(20);
    doc.text("Data Pasien", 20, 20);

    doc.setFontSize(12);
    let yPosition = 40;

    // Patient information
    doc.text(`No. Kartu: ${data.noKartu || "-"}`, 20, yPosition);
    yPosition += 8; // Mengurangi jarak antar baris
    doc.text(`Nama: ${data.nama || "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(`Jenis Kelamin: ${data.jenisKelamin || "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(`Umur: ${data.umur ? data.umur + " tahun" : "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(`No. HP: ${data.noHp || "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(
      `Tensi: ${data.tensi ? data.tensi + " mmHg" : "-"}`,
      20,
      yPosition
    );
    yPosition += 8;
    doc.text(`Tinggi Badan: ${data.tb ? data.tb + " cm" : "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(`Berat Badan: ${data.bb ? data.bb + " kg" : "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(
      `BMI: ${calculateBMI(data.bb, data.tb)} (${getBMICategory(
        calculateBMI(data.bb, data.tb)
      )})`,
      20,
      yPosition
    );
    yPosition += 8;
    doc.text(
      `Tanggal Daftar: ${
        data.tanggalDaftar ? formatDate(new Date(data.tanggalDaftar)) : "-"
      }`,
      20,
      yPosition
    );
    yPosition += 8;
    doc.text(`Petugas: ${data.petugas || "-"}`, 20, yPosition);

    // Address information
    yPosition += 15;
    doc.setFontSize(14);
    doc.text("Alamat", 20, yPosition);
    yPosition += 8;
    doc.setFontSize(12);
    doc.text(`${data.alamat || "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(
      `${data.kelurahan || "-"}, ${data.kecamatan || "-"}`,
      20,
      yPosition
    );
    yPosition += 8;
    doc.text(
      `${data.kabupaten || "-"}, ${data.provinsi || "-"}`,
      20,
      yPosition
    );
  } else if (type === "consultation") {
    doc.setFontSize(20);
    doc.text("Data Konsultasi Pasien", 20, 20);

    doc.setFontSize(12);
    let yPosition = 40;

    // Patient information
    doc.text(`No. Kartu: ${data.patient.noKartu || "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(`Nama: ${data.patient.nama || "-"}`, 20, yPosition);
    yPosition += 8;
    doc.text(
      `Tanggal Konsultasi: ${
        data.tanggalKonsultasi
          ? formatDate(new Date(data.tanggalKonsultasi))
          : "-"
      }`,
      20,
      yPosition
    );

    // SOAP information
    yPosition += 15;
    doc.setFontSize(14);
    doc.text("SOAP", 20, yPosition);
    yPosition += 8;
    doc.setFontSize(12);

    // Subjective
    doc.text("Subjective:", 20, yPosition);
    yPosition += 5;
    const subjectiveLines = doc.splitTextToSize(data.subjective || "-", 170);
    doc.text(subjectiveLines, 20, yPosition);
    yPosition += subjectiveLines.length * 5 + 8;

    // Objective
    doc.text("Objective:", 20, yPosition);
    yPosition += 5;
    const objectiveLines = doc.splitTextToSize(data.objective || "-", 170);
    doc.text(objectiveLines, 20, yPosition);
    yPosition += objectiveLines.length * 5 + 8;

    // Assessment
    doc.text("Assessment:", 20, yPosition);
    yPosition += 5;
    const assessmentLines = doc.splitTextToSize(data.assessment || "-", 170);
    doc.text(assessmentLines, 20, yPosition);
    yPosition += assessmentLines.length * 5 + 8;

    // Plan
    doc.text("Plan:", 20, yPosition);
    yPosition += 5;
    const planLines = doc.splitTextToSize(data.plan || "-", 170);
    doc.text(planLines, 20, yPosition);
    yPosition += planLines.length * 5 + 8;

    // Therapy
    yPosition += 10;
    doc.setFontSize(14);
    doc.text("Therapy", 20, yPosition);
    yPosition += 8;
    doc.setFontSize(12);
    const therapyLines = doc.splitTextToSize(data.therapy || "-", 170);
    doc.text(therapyLines, 20, yPosition);

    // Files
    if (
      data.files &&
      (data.files.lab.length > 0 || data.files.resep.length > 0)
    ) {
      yPosition += therapyLines.length * 5 + 15;
      doc.setFontSize(14);
      doc.text("Dokumen Terlampir", 20, yPosition);
      yPosition += 8;
      doc.setFontSize(10); // Lebih kecil untuk daftar file

      if (data.files.lab && data.files.lab.length > 0) {
        doc.text("Hasil Laboratorium:", 20, yPosition);
        yPosition += 5;
        data.files.lab.forEach((file) => {
          doc.text(`- ${file.originalname}`, 25, yPosition);
          yPosition += 5;
        });
      }
      if (data.files.resep && data.files.resep.length > 0) {
        if (data.files.lab.length > 0) yPosition += 5; // Spasi antar kategori file
        doc.text("Resep:", 20, yPosition);
        yPosition += 5;
        data.files.resep.forEach((file) => {
          doc.text(`- ${file.originalname}`, 25, yPosition);
          yPosition += 5;
        });
      }
    }
  }

  // Save the PDF
  const fileName =
    type === "patient"
      ? `Data_Pasien_${data.nama.replace(/\s+/g, "_")}_${
          new Date().toISOString().split("T")[0]
        }.pdf`
      : `Konsultasi_${data.patient.nama.replace(/\s+/g, "_")}_${
          new Date().toISOString().split("T")[0]
        }.pdf`;

  doc.save(fileName);
  showToast("File PDF berhasil dibuat dan diunduh!", "success");
}

// Export utilities to global scope
window.utils = {
  formatDate,
  formatDateOnly,
  formatTimeOnly,
  // getCurrentTimestamp, // Dihapus
  // parseTimestamp,    // Dihapus
  validatePhoneNumber,
  validateName,
  validateBloodPressure,
  calculateBMI,
  getBMICategory,
  formatCurrency,
  showLoading,
  hideLoading,
  showToast,
  generateCardNumber,
  formatFileSize,
  getFileExtension,
  isImageFile,
  isPDFFile,
  createDownloadLink,
  debounce,
  throttle,
  storage,
  exportToPDF,
};
```

---

### Langkah Selanjutnya Setelah Copy-Paste:

1.  **Hapus `sw.js` dan `manifest.json` (sementara):** Untuk meminimalkan masalah _caching_ saat Anda mengimplementasikan perubahan besar ini, saya sarankan untuk sementara menghapus atau mengganti nama `sw.js` dan `manifest.json` dari folder `public`. Setelah semua berjalan lancar, Anda bisa mengembalikannya.
2.  **Clear Browser Cache:** Sangat penting untuk membersihkan _cache_ browser Anda sepenuhnya (atau gunakan _incognito mode_) setelah memperbarui file. Service worker yang lama mungkin masih melayani file lama.
3.  **Restart Server:** Pastikan Anda menghentikan server Node.js (`Ctrl+C`) dan menjalankannya lagi (`npm run dev` atau `npm start`) agar perubahan di `server.js` diterapkan.
4.  **Tes Semua Fitur:**
    - **Pendaftaran:** Buat pasien baru, edit pasien (dari dashboard), reset form, dan pastikan validasi berfungsi.
    - **Konsultasi:** Pilih pasien, isi form, upload file (dengan drag-and-drop dan klik), simpan konsultasi, dan lihat riwayat. Pastikan file terupload dengan benar dan bisa dilihat/diunduh.
    - **Dashboard:** Pastikan statistik dan chart diperbarui dengan benar. Lihat detail pasien dan export PDF.
    - **Keyboard Shortcuts:** Coba `Ctrl+S`, `Escape`, `Alt+D/R/K`.

Jika ada masalah setelah ini, beritahu saya. Saya akan bantu mendiagnosis dan memperbaikinya. Selamat mencoba!
