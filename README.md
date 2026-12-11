# RuralCraft 360 — Rural Manufacturing & Artisan Management Platform

An AI-powered ERP prototype designed for village-level small manufacturing clusters and rural artisan collectives, demonstrated with **handmade eco-friendly bags** (clearly labeled demo data).

## Sample Demo Products
- **Jute Shopping Bag** – ₹250
- **Cotton Tote Bag** – ₹180
- **Printed Hand Bag** – ₹300
- **Embroidered Bag** – ₹450
- **Small Gift Bag** – ₹120

## Architecture & Tech Stack
- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS (natural earthy cream/beige/brown/green theme), Recharts, Lucide Icons, `qrcode.react`, Web Speech API (STT + TTS).
- **Backend (`backend/`)**: Node.js, Express.js, Mongoose, JWT + `bcryptjs` RBAC (`admin`, `production_manager`, `artisan`), `multer` file uploads, `qrcode`.
- **Database**: MongoDB (`User`, `Artisan`, `Product`, `Customer`, `Order`, `Inventory`, `Production`, `Attendance`, `Payment`, `QualityInspection`, `Material`, `Notification`).
- **AI Service (`ai-service/`)**: Python 3.11, FastAPI, Scikit-learn (`Ridge` regression with trend + cyclic seasonality), Pandas, OpenCV/Pillow image pre-check metrics, Tamil & English Voice NLU.

## Prerequisites
- Node.js 20+
- Python 3.10+
- MongoDB (`mongod` running locally on port `27017` or a MongoDB Atlas URI)

## Setup Instructions

### 1. Environment Variables
Copy `.env.example` to `backend/.env` and update values as needed:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/rural_erp
JWT_SECRET=change_this_to_a_strong_random_secret_in_production
JWT_EXPIRES_IN=7d
AI_SERVICE_URL=http://127.0.0.1:8000
CLIENT_URL=http://localhost:5173
```

### 2. Start MongoDB
```powershell
mkdir data\db -Force
mongod --dbpath .\data\db --port 27017
```

### 3. Install & Start Python AI Service (Port 8000)
```powershell
cd ai-service
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Install, Seed & Start Express Backend (Port 5000)
```powershell
cd backend
npm install
npm run seed
npm run dev
```

### 5. Install & Start React Frontend (Port 5173)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Demo Login Credentials
- **Admin**: `admin@gramacraft.in` / `Password@123`
- **Production Manager**: `manager@gramacraft.in` / `Password@123`
- **Artisan**: `artisan@gramacraft.in` / `Password@123`

## Key AI & Voice Features
- **AI Demand Forecasting**: Scikit-learn Ridge regression trained on `ai-service/data/historical_sales_demo.csv` (clearly marked demo dataset).
- **Smart Inventory Prediction**: Compares live MongoDB stock against upcoming order BOM requirements (e.g., 10 kg Jute Fabric vs 25 kg required -> alerts 15 kg shortage).
- **Tamil & English Voice Assistant**: Floating mic button supporting `ta-IN` and `en-IN` commands, spoken TTS replies, text fallback, RBAC checks, and explicit confirmation before database writes.
- **QR Traceability**: Unique QR code per production batch displaying product, village origin, artisan group, materials, and QC status.
- **Quality Inspection**: Image upload with OpenCV photo clarity pre-checks clearly separated from manual demo inspection decisions.
- **Waste-to-Wealth**: Upcycling recommendations for leftover cotton, jute, embroidery thread, and herbal dye.
