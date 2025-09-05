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
