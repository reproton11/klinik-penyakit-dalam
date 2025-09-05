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
