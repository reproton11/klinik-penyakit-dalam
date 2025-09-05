# Panduan Instalasi Klinik Spesialis Penyakit Dalam

## Persiapan Sistem

### Prasyarat
- Node.js v14 atau lebih tinggi
- MongoDB v4.4 atau lebih tinggi
- NPM atau Yarn
- Git (untuk clone repository)

### Sistem Operasi yang Didukung
- Windows 10/11
- macOS 10.14+
- Ubuntu 18.04+ atau distribusi Linux lainnya

## Langkah 1: Clone Repository

```bash
git clone <repository-url>
cd klinik-penyakit-dalam
```

## Langkah 2: Install Dependencies

```bash
npm install
```

## Langkah 3: Konfigurasi Environment

1. Salin file environment template:
```bash
cp .env.example .env
```

2. Edit file `.env` sesuai dengan konfigurasi Anda:
```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/klinik-penyakit-dalam

# Untuk production, gunakan MongoDB Atlas atau cloud service lainnya
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/klinik-penyakit-dalam?retryWrites=true&w=majority
```

## Langkah 4: Setup MongoDB

### Opsi A: MongoDB Lokal

1. Install MongoDB di sistem Anda:
   - **Windows**: Download dari [MongoDB官网](https://www.mongodb.com/try/download/community)
   - **macOS**: `brew install mongodb-community`
   - **Ubuntu/Debian**: 
     ```bash
     sudo apt-get update
     sudo apt-get install mongodb
     ```

2. Jalankan MongoDB:
   ```bash
   # Linux/macOS
   sudo systemctl start mongod
   
   # Windows
   net start MongoDB
   ```

3. Verifikasi MongoDB berjalan:
   ```bash
   mongo --eval 'db.runCommand({ connectionStatus: 1 })'
   ```

### Opsi B: MongoDB Atlas (Cloud)

1. Daftar di [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Buat cluster baru
3. Dapatkan connection string dari dashboard
4. Update file `.env` dengan connection string Anda

## Langkah 5: Jalankan Aplikasi

### Mode Development

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:3000` dan secara otomatis restart saat ada perubahan kode.

### Mode Production

```bash
npm start
```

## Langkah 6: Verifikasi Instalasi

1. Buka browser dan akses `http://localhost:3000`
2. Anda seharusnya melihat halaman utama Klinik Spesialis Penyakit Dalam
3. Coba navigasi antar halaman (Dashboard, Pendaftaran, Konsultasi)
4. Test fitur pendaftaran pasien

## Troubleshooting

### Port 3000 Sudah Digunakan

Jika port 3000 sudah digunakan, Anda bisa:
1. Matikan proses yang menggunakan port 3000:
   ```bash
   # Linux/macOS
   lsof -ti:3000 | xargs kill -9
   
   # Windows
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F
   ```
2. Atau gunakan port lain dengan mengubah file `.env`:
   ```
   PORT=3001
   ```

### MongoDB Connection Error

Jika ada error koneksi MongoDB:
1. Pastikan MongoDB berjalan:
   ```bash
   systemctl status mongod  # Linux
   ```
2. Cek connection string di file `.env`
3. Pastikan user dan password benar (jika menggunakan authentication)

### Dependencies Error

Jika ada error saat install dependencies:
```bash
# Hapus node_modules dan package-lock.json
rm -rf node_modules package-lock.json

# Install ulang
npm install
```

### Permission Error (Linux/macOS)

Jika ada permission error:
```bash
# Berikan permission yang tepat
sudo chown -R $USER:$USER /usr/local/lib/node_modules
sudo chown -R $USER:$USER ~/.npm
```

## Docker Setup (Opsional)

Jika Anda ingin menggunakan Docker:

1. Install Docker dan Docker Compose
2. Jalankan aplikasi dengan Docker Compose:
```bash
docker-compose up --build
```

Aplikasi akan berjalan di `http://localhost:3000`

## Deployment

### Vercel (Frontend)

1. Push kode ke GitHub
2. Hubungkan repository dengan Vercel
3. Konfigurasi environment variables di Vercel dashboard
4. Deploy

### Render (Backend)

1. Push kode ke GitHub
2. Hubungkan repository dengan Render
3. Konfigurasi environment variables di Render dashboard
4. Deploy

## Struktur Folder

```
klinik-penyakit-dalam/
├── public/                 # Frontend files
│   ├── index.html         # Main HTML file
│   ├── css/               # CSS files
│   ├── js/                # JavaScript files
│   ├── images/            # Image assets
│   ├── manifest.json      # PWA manifest
│   └── sw.js             # Service Worker
├── uploads/              # File uploads directory
├── server.js             # Backend server
├── package.json          # Dependencies
├── .env                  # Environment variables
├── Dockerfile            # Docker configuration
├── docker-compose.yml    # Docker Compose configuration
├── vercel.json           # Vercel configuration
├── render.yaml           # Render configuration
└── README.md             # Documentation
```

## Support

Jika Anda mengalami masalah:
1. Cek logs di console browser
2. Cek server logs di terminal
3. Buka issue di GitHub repository
4. Cek dokumentasi di `README.md`

## Next Steps

Setelah instalasi berhasil:
1. Baca `README.md` untuk panduan penggunaan
2. Explore fitur-fitur aplikasi
3. Customise sesuai kebutuhan klinik Anda
4. Setup data awal (provinsi, kabupaten, dll.) jika diperlukan