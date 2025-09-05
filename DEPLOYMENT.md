# Panduan Deployment Klinik Spesialis Penyakit Dalam

## Pilihan Platform Deployment

### 1. Vercel + Render (Recommended)

#### Frontend (Vercel)
**Vercel** digunakan untuk hosting frontend (HTML, CSS, JavaScript) karena:
- Gratis untuk penggunaan personal
- Auto-deploy dari GitHub
- CDN global
- Support untuk Single Page Applications (SPA)

#### Backend (Render)
**Render** digunakan untuk hosting backend (Node.js + MongoDB) karena:
- Gratis tier yang cukup generous
- Support untuk Node.js aplikasi
- Mudah setup environment variables
- Support untuk file uploads

### 2. Alternatif Platform

- **Heroku**: Untuk backend (tidak gratis lagi untuk penggunaan lama)
- **DigitalOcean**: Untuk full-stack deployment
- **AWS**: Untuk enterprise-scale deployment
- **Railway**: Alternatif modern untuk backend hosting

## Deployment dengan Vercel + Render

### Langkah 1: Persiapan Repository

1. Pastikan kode sudah di-push ke GitHub
2. Pastikan file `.env` tidak di-commit ke repository
3. Pastikan `vercel.json` dan `render.yaml` sudah dikonfigurasi

### Langkah 2: Deploy Frontend ke Vercel

#### Via Vercel Dashboard

1. Login ke [Vercel](https://vercel.com)
2. Klik "New Project"
3. Pilih repository GitHub Anda
4. Konfigurasi:
   - Framework Preset: None
   - Root Directory: `.` (root)
   - Build Command: `npm install`
   - Output Directory: `public`
   - Install Command: `npm install`

5. Set Environment Variables:
   - Klik "Environment Variables"
   - Tambahkan:
     - Key: `API_URL`
     - Value: `https://your-render-app.onrender.com` (akan diupdate setelah backend deploy)

6. Klik "Deploy"

#### Via Vercel CLI

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Login ke Vercel:
```bash
vercel login
```

3. Deploy:
```bash
vercel --prod
```

### Langkah 3: Deploy Backend ke Render

#### Via Render Dashboard

1. Login ke [Render](https://render.com)
2. Klik "New +"
3. Pilih "Web Service"
4. Pilih repository GitHub Anda
5. Konfigurasi:
   - Name: `klinik-penyakit-dalam-api`
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `node server.js`
   - Instance Type: `Free`

6. Set Environment Variables:
   - Klik "Environment"
   - Tambahkan:
     - Key: `NODE_ENV`
     - Value: `production`
     - Key: `MONGODB_URI`
     - Value: `mongodb+srv://username:password@cluster.mongodb.net/klinik-penyakit-dalam?retryWrites=true&w=majority`

7. Klik "Create Web Service"

#### Via Render CLI

1. Install Render CLI:
```bash
npm install -g @render/cli
```

2. Login ke Render:
```bash
render login
```

3. Deploy:
```bash
render deploy
```

### Langkah 4: Update Frontend Configuration

1. Setelah backend berhasil di-deploy, copy URL dari Render dashboard
2. Update environment variable `API_URL` di Vercel:
   - Key: `API_URL`
   - Value: `https://your-render-app.onrender.com`

3. Redeploy frontend di Vercel

### Langkah 5: Setup MongoDB Atlas

1. Login ke [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Buat cluster baru:
   - Cluster Tier: M0 Sandbox (Free)
   - Cloud Provider: AWS/GCP/Azure
   - Region: Pilih region terdekat dengan pengguna

3. Setup Database Access:
   - Klik "Database Access"
   - Add new user dengan username dan password yang kuat
   - Berikan permission `readWriteAnyDatabase`

4. Setup Network Access:
   - Klik "Network Access"
   - Add IP Address: `0.0.0.0/0` (allow all IP)
   - Atau tambahkan IP Render server untuk lebih aman

5. Get Connection String:
   - Klik "Clusters" → "Connect" → "Connect your application"
   - Pilih Node.js driver
   - Copy connection string
   - Ganti `<password>` dengan password user yang dibuat

6. Update environment variable `MONGODB_URI` di Render

## Deployment dengan Docker

### Build Docker Image

```bash
docker build -t klinik-penyakit-dalam .
```

### Run dengan Docker Compose

```bash
docker-compose up -d
```

### Push ke Docker Registry

```bash
# Tag image
docker tag klinik-penyakit-dalam your-dockerhub-username/klinik-penyakit-dalam:latest

# Push ke Docker Hub
docker push your-dockerhub-username/klinik-penyakit-dalam:latest
```

## Deployment ke Server Tradisional

### Prasyarat Server

- Ubuntu 20.04+
- Node.js 14+
- MongoDB 4.4+
- Nginx (reverse proxy)
- PM2 (process manager)

### Setup Server

1. Update server:
```bash
sudo apt update && sudo apt upgrade -y
```

2. Install Node.js:
```bash
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs
```

3. Install MongoDB:
```bash
wget -qO - https://www.mongodb.org/static/pgp/server-4.4.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/4.4 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

4. Install PM2:
```bash
sudo npm install -g pm2
```

5. Install Nginx:
```bash
sudo apt install -y nginx
```

### Deploy Aplikasi

1. Clone repository:
```bash
git clone <repository-url>
cd klinik-penyakit-dalam
```

2. Install dependencies:
```bash
npm install --production
```

3. Setup environment:
```bash
sudo nano .env
```

4. Start aplikasi dengan PM2:
```bash
pm2 start server.js --name "klinik-penyakit-dalam"
pm2 save
pm2 startup
```

5. Setup Nginx reverse proxy:
```bash
sudo nano /etc/nginx/sites-available/klinik-penyakit-dalam
```

Tambahkan konfigurasi:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

6. Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/klinik-penyakit-dalam /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

7. Setup SSL dengan Let's Encrypt:
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## Monitoring dan Maintenance

### Monitoring

1. **PM2 Monitoring**:
```bash
pm2 monit
```

2. **Log Monitoring**:
```bash
pm2 logs klinik-penyakit-dalam
```

3. **Application Health Check**:
```bash
curl https://your-domain.com/api/health
```

### Backup

1. **MongoDB Backup**:
```bash
mongodump --uri="mongodb://username:password@host:port/database" --out /backup/path
```

2. **Automated Backup Script**:
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backup/mongodb"
mkdir -p $BACKUP_DIR
mongodump --uri="$MONGODB_URI" --out $BACKUP_DIR/$DATE
tar -czf $BACKUP_DIR/backup_$DATE.tar.gz $BACKUP_DIR/$DATE
rm -rf $BACKUP_DIR/$DATE
```

### Update Aplikasi

1. Pull latest changes:
```bash
git pull origin main
```

2. Install dependencies:
```bash
npm install --production
```

3. Restart aplikasi:
```bash
pm2 restart klinik-penyakit-dalam
```

## Security Best Practices

1. **Environment Variables**: Jangan pernah commit `.env` file ke repository
2. **HTTPS**: Selalu gunakan HTTPS di production
3. **CORS**: Konfigurasi CORS dengan benar
4. **Rate Limiting**: Implement rate limiting untuk API
5. **Input Validation**: Validasi semua input dari user
6. **File Upload**: Batasi ukuran dan tipe file yang diupload
7. **Database Security**: Gunakan authentication dan authorization yang tepat
8. **Regular Updates**: Selalu update dependencies dan sistem operasi

## Troubleshooting Deployment

### Common Issues

1. **CORS Error**:
   - Pastikan CORS dikonfigurasi dengan benar di backend
   - Pastikan frontend dan backend menggunakan domain yang sama atau sudah di-whitelist

2. **File Upload Error**:
   - Pastikan folder uploads memiliki permission yang tepat
   - Pastikan disk space cukup

3. **Database Connection Error**:
   - Cek connection string di environment variables
   - Pastikan database server accessible dari aplikasi

4. **Memory Issues**:
   - Monitor memory usage dengan PM2
   - Implement pagination untuk data yang besar
   - Gunakan indexing di database

### Debugging

1. Check logs:
```bash
pm2 logs klinik-penyakit-dalam
```

2. Check system resources:
```bash
htop
df -h
```

3. Test API endpoints:
```bash
curl -X GET https://your-domain.com/api/health
```

4. Check network connectivity:
```bash
telnet your-mongodb-host 27017
```

## Performance Optimization

### Frontend Optimization

1. Minify CSS dan JavaScript
2. Implement lazy loading
3. Use CDN untuk static assets
4. Enable gzip compression
5. Implement caching

### Backend Optimization

1. Use connection pooling untuk database
2. Implement caching (Redis/Memory)
3. Use pagination untuk large datasets
4. Optimize database queries
5. Use clustering untuk multi-core processing

### Database Optimization

1. Create indexes untuk frequently queried fields
2. Use proper data types
3. Implement database sharding untuk large datasets
4. Regular database maintenance
5. Monitor query performance

## Scaling

### Vertical Scaling

- Upgrade server resources (CPU, RAM, Storage)
- Optimize application performance
- Use caching

### Horizontal Scaling

- Use load balancer
- Implement microservices architecture
- Use container orchestration (Kubernetes)
- Implement database replication