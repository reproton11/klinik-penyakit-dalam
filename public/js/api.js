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
