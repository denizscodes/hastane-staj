#!/bin/bash

# Hastane IT Yardım Masası (IT Helpdesk) Başlatma Betiği
# Bu betik backend ve frontend sunucularını aynı anda başlatır.

# Terminal renkleri
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}============================================================${NC}"
echo -e "${BLUE}       Hastane IT Yardım Masası (IT Helpdesk) Başlatılıyor   ${NC}"
echo -e "${BLUE}============================================================${NC}"

# Çıkış işlemi yönetimi (Ctrl+C basıldığında tüm alt işlemleri sonlandırır)
cleanup() {
    echo -e "\n${YELLOW}Kapatılıyor... Lütfen bekleyin...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}Tüm sunucular kapatıldı. İyi çalışmalar!${NC}"
    exit 0
}
trap cleanup SIGINT SIGTERM

# 1. Python Backend'i Başlat
echo -e "${YELLOW}[1/2] Python FastAPI Backend başlatılıyor...${NC}"
if [ -d "backend/venv" ]; then
    # Sanal ortamı kullanarak çalıştır
    (cd backend && ./venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload) &
    BACKEND_PID=$!
else
    echo -e "${RED}Hata: backend/venv bulunamadı! Lütfen sanal ortamın kurulu olduğunu doğrulayın.${NC}"
    exit 1
fi

# Backend'in açılması için kısa bir süre bekle
sleep 2

# 2. Next.js Frontend'i Başlat
echo -e "${YELLOW}[2/2] Next.js Frontend başlatılıyor...${NC}"
if [ -d "frontend" ]; then
    cd frontend
    npm run dev -- -p 3000 &
    FRONTEND_PID=$!
    cd ..
else
    echo -e "${RED}Hata: frontend dizini bulunamadı!${NC}"
    kill $BACKEND_PID
    exit 1
fi

echo -e "${GREEN}============================================================${NC}"
echo -e "${GREEN}            UYGULAMA BAŞARIYLA BAŞLATILDI!                 ${NC}"
echo -e "${GREEN}============================================================${NC}"
echo -e "🔗 ${BLUE}Frontend Arayüzü:${NC} http://localhost:3000"
echo -e "🔗 ${BLUE}Backend API Dokümantasyonu:${NC} http://localhost:8000/docs"
echo -e "📂 ${BLUE}Yerel Veritabanı Dosyası:${NC} backend/mock_db.json"
echo -e "${YELLOW}Kapatmak için Ctrl+C tuşlarına basabilirsiniz.${NC}"
echo -e "${BLUE}============================================================${NC}"

# Logların terminalde görünmesi için arka planda bekle
wait
