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
