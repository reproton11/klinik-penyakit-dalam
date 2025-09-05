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
