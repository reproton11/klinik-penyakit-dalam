# Klinik Spesialis Penyakit Dalam

Sistem informasi untuk klinik spesialis penyakit dalam yang dibangun dengan HTML, CSS, JavaScript vanilla, dan MongoDB.

## Fitur

### 1. Pendaftaran Pasien
- Form pendaftaran pasien lengkap dengan validasi
- Generate nomor kartu otomatis berdasarkan huruf awal nama
- Dropdown untuk provinsi, kabupaten, kecamatan, dan kelurahan
- Validasi input untuk nomor HP (hanya angka) dan nama (hanya huruf)
- Timestamp otomatis untuk tanggal daftar dan terakhir update
- Pilihan petugas pendaftaran

### 2. Konsultasi Pasien
- Form SOAP (Subjective, Objective, Assessment, Plan)
- Form untuk terapi
- Upload file hasil laboratorium
- Upload file resep
- Tampilan file yang sudah diupload
- Riwayat konsultasi sebelumnya

### 3. Dashboard
- Statistik total pasien, pasien hari ini, sesi konsultasi, dan resep terbit
- Daftar pasien terbaru
- Grafik statistik pasien
- Export data pasien ke PDF

### 4. Fitur Tambahan
- Export data pasien dan konsultasi ke PDF dengan template profesional
- Search pasien berdasarkan nama atau nomor kartu
- Responsive design untuk mobile dan desktop
- Loading states dan error handling
- Toast notifications

## Teknologi

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB dengan Mongoose
- **File Upload**: Multer
- **PDF Generation**: jsPDF
- **Charts**: Chart.js
- **Icons**: Font Awesome

## Instalasi

### Prasyarat
- Node.js (v14 atau lebih tinggi)
- MongoDB (lokal atau cloud)
- NPM atau Yarn

### Langkah-langkah instalasi

1. Clone repository
```bash
git clone <repository-url>
cd klinik-penyakit-dalam
```

2. Install dependencies
```bash
npm install
```

3. Konfigurasi environment
```bash
cp .env.example .env
```
Edit file `.env` sesuai dengan konfigurasi MongoDB Anda.

4. Jalankan MongoDB
```bash
# Jika menggunakan MongoDB lokal
mongod
```

5. Jalankan aplikasi
```bash
# Mode development
npm run dev

# Mode production
npm start
```

6. Buka browser
```
http://localhost:3000
```

## Struktur Folder

```
klinik-penyakit-dalam/
├── css/
│   └── style.css              # File CSS utama
├── js/
│   ├── api.js                 # API calls
│   ├── app.js                 # Aplikasi utama
│   ├── dashboard.js           # Dashboard functionality
│   ├── konsultasi.js          # Konsultasi functionality
│   ├── pendaftaran.js         # Pendaftaran functionality
│   └── utils.js               # Utility functions
├── images/                    # Folder untuk gambar
├── uploads/                   # Folder untuk file upload
├── index.html                 # File HTML utama
├── server.js                  # Server Node.js
├── package.json               # Dependencies dan scripts
├── .env                       # Environment variables
└── README.md                  # Dokumentasi
```

## Penggunaan

### Pendaftaran Pasien
1. Klik menu "Pendaftaran"
2. Isi form data pasien:
   - Nama pasien (nomor kartu akan generate otomatis)
   - Jenis kelamin, umur, nomor HP
   - Alamat lengkap dengan dropdown provinsi, kabupaten, kecamatan, kelurahan
   - Data kesehatan (tensi, tinggi badan, berat badan)
   - Pilih petugas pendaftaran
3. Klik "Simpan Data Pasien"

### Konsultasi Pasien
1. Klik menu "Konsultasi"
2. Cari dan pilih pasien dari daftar
3. Isi form SOAP:
   - Subjective: Keluhan pasien
   - Objective: Hasil pemeriksaan
   - Assessment: Diagnosis
   - Plan: Rencana tindakan
4. Isi form terapi
5. Upload file hasil laboratorium dan resep (jika ada)
6. Klik "Simpan Konsultasi"

### Dashboard
1. Klik menu "Dashboard"
2. Lihat statistik klinik
3. Lihat daftar pasien terbaru
4. Lihat grafik statistik pasien
5. Klik ikon mata untuk detail pasien
6. Klik ikon PDF untuk export data

## API Endpoints

### Patients
- `GET /api/patients` - Get all patients
- `GET /api/patients/:id` - Get patient by ID
- `POST /api/patients` - Create new patient
- `PUT /api/patients/:id` - Update patient
- `DELETE /api/patients/:id` - Delete patient
- `GET /api/patients/search?q=query` - Search patients

### Consultations
- `GET /api/consultations` - Get all consultations
- `GET /api/consultations/:id` - Get consultation by ID
- `POST /api/consultations` - Create new consultation
- `PUT /api/consultations/:id` - Update consultation
- `DELETE /api/consultations/:id` - Delete consultation

### File Upload
- `POST /api/upload` - Upload file
- `DELETE /api/files/:filename` - Delete file

### Statistics
- `GET /api/statistics` - Get clinic statistics

### Utilities
- `GET /api/utils/next-card-number?letter=X` - Generate next card number
- `GET /api/utils/provinces` - Get provinces
- `GET /api/utils/regencies?provinceId=X` - Get regencies by province
- `GET /api/utils/districts?regencyId=X` - Get districts by regency
- `GET /api/utils/villages?districtId=X` - Get villages by district

## Deployment

### Vercel (Frontend)
1. Push kode ke repository GitHub
2. Hubungkan repository dengan Vercel
3. Konfigurasi build settings:
   - Build Command: `npm install`
   - Output Directory: `.` (root)
   - Install Command: `npm install`

### Render (Backend)
1. Push kode ke repository GitHub
2. Hubungkan repository dengan Render
3. Konfigurasi service:
   - Type: Web Service
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `node server.js`
4. Set environment variables di dashboard Render

## Kontribusi

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buka Pull Request

## License

MIT License - lihat file [LICENSE](LICENSE) untuk detail

## Support

Jika ada masalah atau pertanyaan, silakan buka issue di repository.