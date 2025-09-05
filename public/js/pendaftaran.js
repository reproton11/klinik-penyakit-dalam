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
