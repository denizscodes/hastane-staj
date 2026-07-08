import os
import json
from typing import List, Dict, Any, Optional

# Try to initialize Firebase
firebase_available = False
db_client = None

cred_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "firebase_credentials.json")

if os.path.exists(cred_path):
    try:
        import firebase_admin
        from firebase_admin import credentials, firestore
        
        if not firebase_admin._apps:
            cred = credentials.Certificate(cred_path)
            firebase_admin.initialize_app(cred)
        
        db_client = firestore.client()
        firebase_available = True
        print(f"[DB] Firebase Firestore initialized successfully for Modular Navigation.")
    except Exception as e:
        print(f"[DB] Failed to initialize Firebase: {e}. Falling back to Local Mock DB.")
else:
    print(f"[DB] {cred_path} not found. Using Local Mock DB.")

# Mock DB file location
MOCK_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mock_db.json")

# Block Grid Map coordinates representing A B / C D
# A(0,0), B(1,0), C(0,1), D(1,1)
BLOCK_COORDS = {
    "A": {"x": 0, "y": 0},
    "B": {"x": 1, "y": 0},
    "C": {"x": 0, "y": 1},
    "D": {"x": 1, "y": 1}
}

# Pre-populated Ankara Tip Floor Directory with room locations inside blocks
ANKARA_TIP_DIRECTORY = {
    # Kat 16
    "sosyal-a16": {"id": "sosyal-a16", "name": "Öğretim Üyeleri Sosyal Tesisleri", "block": "A", "floor": 16, "details": "Koridor Sonu - Salon 1", "room": "Salon 1", "corridor": "Merkez Hol"},
    "sosyal-b16": {"id": "sosyal-b16", "name": "Öğretim Üyeleri Sosyal Tesisleri", "block": "B", "floor": 16, "details": "Koridor Sonu - Salon 2", "room": "Salon 2", "corridor": "Merkez Hol"},
    "sosyal-c16": {"id": "sosyal-c16", "name": "Öğretim Üyeleri Sosyal Tesisleri", "block": "C", "floor": 16, "details": "Sosyal alan ve dinlenme tesisleri", "room": "Teras Kat", "corridor": "Merkez Hol"},
    # Kat 15
    "endo-a15": {"id": "endo-a15", "name": "Endokrinoloji ve Metabolizma Hastalıkları", "block": "A", "floor": 15, "details": "Oda 1505", "room": "Oda 1505", "corridor": "Sol Koridor"},
    "endo-b15": {"id": "endo-b15", "name": "Endokrinoloji ve Metabolizma Hastalıkları", "block": "B", "floor": 15, "details": "Oda 1512", "room": "Oda 1512", "corridor": "Sağ Koridor"},
    "ftr-c15-1": {"id": "ftr-c15-1", "name": "Fiziksel Tıp ve Rehabilitasyon", "block": "C", "floor": 15, "details": "Fizik Tedavi Salonu A", "room": "Salon A", "corridor": "Sol Koridor"},
    "ftr-c15-2": {"id": "ftr-c15-2", "name": "FTR Romatoloji", "block": "C", "floor": 15, "details": "Tedavi Ünitesi B", "room": "Oda 1520", "corridor": "Sağ Koridor"},
    "rooms-d15": {"id": "rooms-d15", "name": "D Blok Hasta Odaları (1565-1599)", "block": "D", "floor": 15, "details": "Hasta Odaları Aralığı", "room": "Odalar 1565-1599", "corridor": "Tüm Kat"},
    # Kat 14
    "nefro-a14": {"id": "nefro-a14", "name": "Nefroloji Polikliniği", "block": "A", "floor": 14, "details": "Oda 1404", "room": "Oda 1404", "corridor": "Sol Koridor"},
    "nefro-b14": {"id": "nefro-b14", "name": "Nefroloji Servisi", "block": "B", "floor": 14, "details": "Oda 1414", "room": "Oda 1414", "corridor": "Sağ Koridor"},
    "ftr-c14": {"id": "ftr-c14", "name": "Fiziksel Tıp ve Rehabilitasyon / FTR Romatoloji", "block": "C", "floor": 14, "details": "Rehabilitasyon Ünitesi", "room": "Ünite 2", "corridor": "Sağ Koridor"},
    "rooms-d14": {"id": "rooms-d14", "name": "D Blok Hasta Odaları (1465-1499)", "block": "D", "floor": 14, "details": "Hasta Odaları Aralığı", "room": "Odalar 1465-1499", "corridor": "Tüm Kat"},
    # Kat 13
    "onko-a13": {"id": "onko-a13", "name": "Tıbbi Onkoloji", "block": "A", "floor": 13, "details": "Kemoterapi Ünitesi - Oda 1308", "room": "Oda 1308", "corridor": "Sol Koridor"},
    "gastro-b13": {"id": "gastro-b13", "name": "Gastroenteroloji Polikliniği", "block": "B", "floor": 13, "details": "Sindirim Hastalıkları - Oda 1311", "room": "Oda 1311", "corridor": "Sağ Koridor"},
    "gastro-c13": {"id": "gastro-c13", "name": "Gastroenteroloji Endoskopi / Kolonoskopi", "block": "C", "floor": 13, "details": "Görüntüleme Bölümü", "room": "Endoskopi Odası", "corridor": "Merkez Hol"},
    "rooms-d13": {"id": "rooms-d13", "name": "D Blok Hasta Odaları (1365-1395)", "block": "D", "floor": 13, "details": "Hasta Odaları Aralığı", "room": "Odalar 1365-1395", "corridor": "Tüm Kat"},
    # Kat 12
    "geri-a12": {"id": "geri-a12", "name": "Geriatri Polikliniği", "block": "A", "floor": 12, "details": "Yaşlı Sağlığı - Oda 1202", "room": "Oda 1202", "corridor": "Sol Koridor"},
    "kardiyo-b12": {"id": "kardiyo-b12", "name": "Kardiyoloji Polikliniği", "block": "B", "floor": 12, "details": "Efor Testi - Oda 1205", "room": "Oda 1205", "corridor": "Sol Koridor"},
    "kardiyo-icu-c12": {"id": "kardiyo-icu-c12", "name": "Kardiyoloji Yoğun Bakım", "block": "C", "floor": 12, "details": "Giriş Güvenlik Kapısı", "room": "Yoğun Bakım Ünitesi", "corridor": "Merkez Hol"},
    "rooms-d12": {"id": "rooms-d12", "name": "D Blok Hasta Odaları (1265-1295)", "block": "D", "floor": 12, "details": "Hasta Odaları Aralığı", "room": "Odalar 1265-1295", "corridor": "Tüm Kat"},
    # Kat 11
    "noro-a11": {"id": "noro-a11", "name": "Nöroloji Polikliniği", "block": "A", "floor": 11, "details": "EEG Laboratuvarı - Oda 1106", "room": "Oda 1106", "corridor": "Sol Koridor"},
    "noro-b11": {"id": "noro-b11", "name": "Nöroloji Servisi", "block": "B", "floor": 11, "details": "Servis Doktor Odası", "room": "Doktor Odası", "corridor": "Sağ Koridor"},
    "noro-icu-c11": {"id": "noro-icu-c11", "name": "Nöroloji Yoğun Bakım", "block": "C", "floor": 11, "details": "Nörolojik Yoğun Bakım Ünitesi", "room": "Ünite Girişi", "corridor": "Merkez Hol"},
    "rooms-d11": {"id": "rooms-d11", "name": "D Blok Hasta Odaları (1165-1195)", "block": "D", "floor": 11, "details": "Hasta Odaları Aralığı", "room": "Odalar 1165-1195", "corridor": "Tüm Kat"},
    # Kat 10
    "internal-a10-1": {"id": "internal-a10-1", "name": "İç Hastalıkları", "block": "A", "floor": 10, "details": "Dahiliye Polikliniği", "room": "Oda 1003", "corridor": "Sol Koridor"},
    "internal-a10-2": {"id": "internal-a10-2", "name": "Romatoloji", "block": "A", "floor": 10, "details": "Romatoloji Polikliniği", "room": "Oda 1005", "corridor": "Sağ Koridor"},
    "internal-a10-3": {"id": "internal-a10-3", "name": "Alerji Polikliniği", "block": "A", "floor": 10, "details": "Alerji ve İmmünoloji", "room": "Oda 1007", "corridor": "Merkez Hol"},
    "deri-b10": {"id": "deri-b10", "name": "Deri ve Zührevi Hastalıkları Polikliniği", "block": "B", "floor": 10, "details": "Cildiye - Oda 1009", "room": "Oda 1009", "corridor": "Sağ Koridor"},
    "deri-c10": {"id": "deri-c10", "name": "Deri ve Zührevi Hastalıkları Servisi", "block": "C", "floor": 10, "details": "Yataklı Servis", "room": "Servis Girişi", "corridor": "Sol Koridor"},
    "rooms-d10": {"id": "rooms-d10", "name": "D Blok Hasta Odaları (1065-1095)", "block": "D", "floor": 10, "details": "Hasta Odaları Aralığı", "room": "Odalar 1065-1095", "corridor": "Tüm Kat"},
    # Kat 9
    "uro-a09": {"id": "uro-a09", "name": "Üroloji Polikliniği", "block": "A", "floor": 9, "details": "Oda 902", "room": "Oda 902", "corridor": "Sol Koridor"},
    "uro-b09": {"id": "uro-b09", "name": "Üroloji Servisi", "block": "B", "floor": 9, "details": "Servis Hemşire Bankosu", "room": "Banko", "corridor": "Sağ Koridor"},
    "uro-c09": {"id": "uro-c09", "name": "Üroloji Laboratuvarları", "block": "C", "floor": 9, "details": "Sistoskopi Ünitesi", "room": "Sistoskopi Odası", "corridor": "Merkez Hol"},
    "rooms-d09": {"id": "rooms-d09", "name": "D Blok Hasta Odaları (965-995)", "block": "D", "floor": 9, "details": "Hasta Odaları Aralığı", "room": "Odalar 965-995", "corridor": "Tüm Kat"},
    # Kat 8
    "kbb-a08": {"id": "kbb-a08", "name": "Kulak Burun Boğaz Polikliniği", "block": "A", "floor": 8, "details": "Muayene - Oda 804", "room": "Oda 804", "corridor": "Sol Koridor"},
    "kbb-b08": {"id": "kbb-b08", "name": "Kulak Burun Boğaz Servisi", "block": "B", "floor": 8, "details": "Oda 812", "room": "Oda 812", "corridor": "Sağ Koridor"},
    "kbb-c08": {"id": "kbb-c08", "name": "Kulak Burun Boğaz Laboratuvarları", "block": "C", "floor": 8, "details": "Odyoloji / İşitme Testi", "room": "Odyoloji Odası", "corridor": "Sağ Koridor"},
    "rooms-d08": {"id": "rooms-d08", "name": "D Blok Hasta Odaları (865-895)", "block": "D", "floor": 8, "details": "Hasta Odaları Aralığı", "room": "Odalar 865-895", "corridor": "Tüm Kat"},
    # Kat 7
    "beyin-a07": {"id": "beyin-a07", "name": "Beyin ve Sinir Cerrahisi Polikliniği", "block": "A", "floor": 7, "details": "Beyin Cerrahisi - Oda 703", "room": "Oda 703", "corridor": "Sol Koridor"},
    "beyin-b07": {"id": "beyin-b07", "name": "Beyin ve Sinir Cerrahisi Servisi", "block": "B", "floor": 7, "details": "Servis Hemşire Odası", "room": "Hemşire Odası", "corridor": "Sağ Koridor"},
    "beyin-icu-c07": {"id": "beyin-icu-c07", "name": "Beyin ve Sinir Cerrahisi Yoğun Bakım", "block": "C", "floor": 7, "details": "Yoğun Bakım Ünitesi", "room": "Giriş Kapısı", "corridor": "Merkez Hol"},
    "admin-d07": {"id": "admin-d07", "name": "D Blok İdari Birimleri ve Laboratuvarlar", "block": "D", "floor": 7, "details": "Başhekim Yardımcılığı", "room": "Başhekimlik", "corridor": "Sağ Koridor"},
    # Kat 6
    "orto-a06": {"id": "orto-a06", "name": "Ortopedi ve Travmatoloji Polikliniği", "block": "A", "floor": 6, "details": "Alçı Odası - Oda 603", "room": "Oda 603", "corridor": "Sol Koridor"},
    "orto-b06": {"id": "orto-b06", "name": "Ortopedi ve Travmatoloji Servisi", "block": "B", "floor": 6, "details": "Servis Sekreterliği", "room": "Sekreterlik", "corridor": "Sağ Koridor"},
    "orto-c06-1": {"id": "orto-c06-1", "name": "Ortopedi ve Travmatoloji", "block": "C", "floor": 6, "details": "Ortopedi Polikliniği", "room": "Oda 606", "corridor": "Sol Koridor"},
    "orto-c06-2": {"id": "orto-c06-2", "name": "El Cerrahisi", "block": "C", "floor": 6, "details": "Mikrocerrahi Ünitesi", "room": "Oda 608", "corridor": "Sağ Koridor"},
    "pharm-d06": {"id": "pharm-d06", "name": "Eczane, Aferez, Hemodiyaliz Salonu", "block": "D", "floor": 6, "details": "Hemodiyaliz Girişi", "room": "Diyaliz Salonu", "corridor": "Tüm Kat"},
    # Kat 5
    "gogus-icu-a05": {"id": "gogus-icu-a05", "name": "Göğüs Cerrahisi Yoğun Bakım", "block": "A", "floor": 5, "details": "Yoğun Bakım Giriş Kapısı", "room": "Yoğun Bakım", "corridor": "Merkez Hol"},
    "gogus-b05": {"id": "gogus-b05", "name": "Göğüs Cerrahisi Polikliniği", "block": "B", "floor": 5, "details": "Oda 502", "room": "Oda 502", "corridor": "Sağ Koridor"},
    "gogus-c05": {"id": "gogus-c05", "name": "Göğüs Cerrahisi Servisi", "block": "C", "floor": 5, "details": "Yataklı Servis 5", "room": "Doktor Odası", "corridor": "Sol Koridor"},
    "cikis-d05": {"id": "cikis-d05", "name": "Ana Giriş & ÇIKIŞ Kapısı", "block": "D", "floor": 5, "details": "Dış Kapı Turnikeleri", "room": "Danışma", "corridor": "Merkez Hol"},
    # Kat 4
    "enfek-a04": {"id": "enfek-a04", "name": "Enfeksiyon Hastalıkları Polikliniği", "block": "A", "floor": 4, "details": "Oda 403", "room": "Oda 403", "corridor": "Sol Koridor"},
    "enfek-b04": {"id": "enfek-b04", "name": "Enfeksiyon Hastalıkları Servisi", "block": "B", "floor": 4, "details": "Özel Servis Odası", "room": "Servis Odası 409", "corridor": "Sağ Koridor"},
    "internal-c04-1": {"id": "internal-c04-1", "name": "İç Hastalıkları", "block": "C", "floor": 4, "details": "Dahiliye Servisi", "room": "Doktor Odası 2", "corridor": "Sol Koridor"},
    "internal-c04-2": {"id": "internal-c04-2", "name": "Romatoloji Servisi", "block": "C", "floor": 4, "details": "Romatoloji Servisi", "room": "Oda 408", "corridor": "Sağ Koridor"},
    "internal-c04-3": {"id": "internal-c04-3", "name": "Alerji ve İmmünoloji", "block": "C", "floor": 4, "details": "Alerji Servisi", "room": "Oda 410", "corridor": "Merkez Hol"},
    "academic-d04": {"id": "academic-d04", "name": "Radyoloji ve İdari Geçiş Köprüsü", "block": "D", "floor": 4, "details": "MR / Röntgen Çekim Alanı", "room": "Radyoloji Bankosu", "corridor": "Merkez Hol"},
    # Kat 3
    "surgery-a03": {"id": "surgery-a03", "name": "Genel Cerrahi Polikliniği (A)", "block": "A", "floor": 3, "details": "Oda 302", "room": "Oda 302", "corridor": "Sol Koridor"},
    "surgery-b03": {"id": "surgery-b03", "name": "Genel Cerrahi Servisi (B)", "block": "B", "floor": 3, "details": "Cerrahi Servis Doktor Odası", "room": "Doktor Odası", "corridor": "Sağ Koridor"},
    "surgery-c03": {"id": "surgery-c03", "name": "Genel Cerrahi Servisi (C)", "block": "C", "floor": 3, "details": "Servis Giriş Bankosu", "room": "Hemşire Bankosu", "corridor": "Sol Koridor"},
    "surgery-d03": {"id": "surgery-d03", "name": "Ameliyathane & Anestezi Yoğun Bakım", "block": "D", "floor": 3, "details": "Yoğun Bakım Giriş", "room": "Reanimasyon Girişi", "corridor": "Tüm Kat"},
    # Kat 2
    "surgery-a02": {"id": "surgery-a02", "name": "Genel Cerrahi Polikliniği (A - Kat 2)", "block": "A", "floor": 2, "details": "Poliklinik Odası 204", "room": "Oda 204", "corridor": "Sol Koridor"},
    "surgery-b02": {"id": "surgery-b02", "name": "Genel Cerrahi Servisi (B - Kat 2)", "block": "B", "floor": 2, "details": "Karaciğer Transplantasyonu Servisi", "room": "Doktor Odası", "corridor": "Sağ Koridor"},
    "vascular-c02": {"id": "vascular-c02", "name": "Periferik Damar Cerrahisi", "block": "C", "floor": 2, "details": "Damar Muayene - Oda 208", "room": "Oda 208", "corridor": "Sol Koridor"},
    "coronary-d02": {"id": "coronary-d02", "name": "Koroner Anjiyografi & Odyoloji Lab", "block": "D", "floor": 2, "details": "Anjiyo İşlem Odası", "room": "Anjiyografi Salonu", "corridor": "Merkez Hol"},
    # Kat 1
    "transplant-a01": {"id": "transplant-a01", "name": "Organ Nakli ve Koordinasyon Birimi", "block": "A", "floor": 1, "details": "Koordinasyon Ofisi", "room": "Ofis 102", "corridor": "Sol Koridor"},
    "surgery-b01": {"id": "surgery-b01", "name": "Genel Cerrahi Servisi (B - Kat 1)", "block": "B", "floor": 1, "details": "Mide Cerrahisi Servisi", "room": "Oda 112", "corridor": "Sağ Koridor"},
    "algo-c01-1": {"id": "algo-c01-1", "name": "Algoloji", "block": "C", "floor": 1, "details": "Ağrı Polikliniği", "room": "Oda 104", "corridor": "Sol Koridor"},
    "algo-c01-2": {"id": "algo-c01-2", "name": "Aynı Gün Cerrahi", "block": "C", "floor": 1, "details": "Günübirlik Cerrahi", "room": "Oda 106", "corridor": "Sağ Koridor"},
    "surgery-icu-d01": {"id": "surgery-icu-d01", "name": "Genel Cerrahi Yoğun Bakım & Taş Kırma", "block": "D", "floor": 1, "details": "Taş Kırma Cihaz Odası", "room": "ESWL Odası", "corridor": "Merkez Hol"},
    # Kat 0
    "canteen-a00": {"id": "canteen-a00", "name": "Yemekhane (A Blok)", "block": "A", "floor": 0, "details": "Ana Yemekhane Girişi", "room": "Kasa Bölümü", "corridor": "Tüm Kat"},
    "canteen-b00": {"id": "canteen-b00", "name": "Yemekhane (B Blok)", "block": "B", "floor": 0, "details": "Refakatçi Yemekhanesi", "room": "Yemek Sırası", "corridor": "Tüm Kat"},
    "it-c00": {"id": "it-c00", "name": "Bilgi İşlem Merkezi", "block": "C", "floor": 0, "details": "Sunucu Odaları", "room": "Sistem Odası 1", "corridor": "Merkez Hol"},
    "supplies-d00": {"id": "supplies-d00", "name": "Teknik İşler, Mescit & Morg", "block": "D", "floor": 0, "details": "Teknik Atölye Girişi", "room": "Teknik Servis Ofisi", "corridor": "Tüm Kat"}
}

# Physical Quick QR Code spots (simulators)
DEFAULT_QR_CODES = {
    "qr-cikis-d05": {"id": "qr-cikis-d05", "name": "D Blok Kat 5 Ana Giriş/Çıkış QR", "block": "D", "floor": 5},
    "qr-radyoloji-d04": {"id": "qr-radyoloji-d04", "name": "D Blok Kat 4 Radyoloji Koridoru QR", "block": "D", "floor": 4},
    "qr-yemekhane-a00": {"id": "qr-yemekhane-a00", "name": "A Blok Kat 0 Yemekhane Girişi QR", "block": "A", "floor": 0},
    "qr-kardiyoloji-b12": {"id": "qr-kardiyoloji-b12", "name": "B Blok Kat 12 Kardiyoloji Koridoru QR", "block": "B", "floor": 12},
    "qr-noro-a11": {"id": "qr-noro-a11", "name": "A Blok Kat 11 Nöroloji Polikliniği QR", "block": "A", "floor": 11},
    "qr-bilgi-islem-c00": {"id": "qr-bilgi-islem-c00", "name": "C Blok Kat 0 Bilgi İşlem Girişi QR", "block": "C", "floor": 0},
    "qr-ameliyathane-d03": {"id": "qr-ameliyathane-d03", "name": "D Blok Kat 3 Ameliyathane Girişi QR", "block": "D", "floor": 3},
    "qr-gastro-b13": {"id": "qr-gastro-b13", "name": "B Blok Kat 13 Gastroenteroloji Koridoru QR", "block": "B", "floor": 13}
}

def load_mock_db() -> Dict[str, Any]:
    if not os.path.exists(MOCK_DB_PATH):
        initial_data = {
            "directory": ANKARA_TIP_DIRECTORY,
            "qr_codes": DEFAULT_QR_CODES,
            "searches": {},
            "total_searches": 0
        }
        with open(MOCK_DB_PATH, "w", encoding="utf-8") as f:
            json.dump(initial_data, f, ensure_ascii=False, indent=2)
        return initial_data
    
    try:
        with open(MOCK_DB_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {
            "directory": ANKARA_TIP_DIRECTORY,
            "qr_codes": DEFAULT_QR_CODES,
            "searches": {},
            "total_searches": 0
        }

def save_mock_db(data: Dict[str, Any]):
    with open(MOCK_DB_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

class Database:
    @staticmethod
    def get_locations() -> List[Dict[str, Any]]:
        if firebase_available:
            docs = db_client.collection("directory").stream()
            locs = [doc.to_dict() for doc in docs]
            if not locs:
                # Seed Firestore if empty
                for loc_id, loc in ANKARA_TIP_DIRECTORY.items():
                    db_client.collection("directory").document(loc_id).set(loc)
                locs = list(ANKARA_TIP_DIRECTORY.values())
            return locs
        else:
            db_data = load_mock_db()
            return list(db_data.get("directory", {}).values())

    @staticmethod
    def get_location(loc_id: str) -> Optional[Dict[str, Any]]:
        if firebase_available:
            doc = db_client.collection("directory").document(loc_id).get()
            return doc.to_dict() if doc.exists else ANKARA_TIP_DIRECTORY.get(loc_id)
        else:
            db_data = load_mock_db()
            return db_data.get("directory", {}).get(loc_id)

    @staticmethod
    def get_qr_codes() -> List[Dict[str, Any]]:
        if firebase_available:
            docs = db_client.collection("qr_codes").stream()
            qrs = [doc.to_dict() for doc in docs]
            if not qrs:
                # Seed Firestore
                for qr_id, qr in DEFAULT_QR_CODES.items():
                    db_client.collection("qr_codes").document(qr_id).set(qr)
                qrs = list(DEFAULT_QR_CODES.values())
            return qrs
        else:
            db_data = load_mock_db()
            return list(db_data.get("qr_codes", {}).values())

    @staticmethod
    def get_qr_code(qr_id: str) -> Optional[Dict[str, Any]]:
        # Check standard default list first
        if qr_id in DEFAULT_QR_CODES:
            return DEFAULT_QR_CODES[qr_id]
        
        # If it's a dynamic QR code: "qr-BLOCK-FLOOR" e.g., "qr-A-12"
        if qr_id.startswith("qr-") and len(qr_id.split("-")) == 3:
            parts = qr_id.split("-")
            block = parts[1]
            try:
                floor = int(parts[2])
                return {
                    "id": qr_id,
                    "name": f"{block} Blok Kat {floor} QR Noktası",
                    "block": block,
                    "floor": floor
                }
            except ValueError:
                pass
                
        if firebase_available:
            doc = db_client.collection("qr_codes").document(qr_id).get()
            return doc.to_dict() if doc.exists else None
        else:
            db_data = load_mock_db()
            return db_data.get("qr_codes", {}).get(qr_id)

    @staticmethod
    def log_search(location_id: str, location_name: str):
        if firebase_available:
            # Increment in Firestore
            stat_ref = db_client.collection("stats").document(location_id)
            stat_doc = stat_ref.get()
            if stat_doc.exists:
                stat_ref.update({"count": firestore.Increment(1)})
            else:
                stat_ref.set({"location_id": location_id, "name": location_name, "count": 1})
            
            # Increment total
            total_ref = db_client.collection("stats").document("total_searches")
            if total_ref.get().exists:
                total_ref.update({"count": firestore.Increment(1)})
            else:
                total_ref.set({"count": 1})
        else:
            db_data = load_mock_db()
            searches = db_data.setdefault("searches", {})
            searches[location_id] = searches.get(location_id, 0) + 1
            db_data["total_searches"] = db_data.get("total_searches", 0) + 1
            save_mock_db(db_data)

    @staticmethod
    def get_search_stats() -> Dict[str, Any]:
        if firebase_available:
            docs = db_client.collection("stats").stream()
            items = []
            total = 0
            for doc in docs:
                d = doc.to_dict()
                if doc.id == "total_searches":
                    total = d.get("count", 0)
                else:
                    items.append({
                        "location_id": d.get("location_id"),
                        "name": d.get("name"),
                        "count": d.get("count", 0)
                    })
            items.sort(key=lambda x: x["count"], reverse=True)
            return {"total_searches": total, "most_searched": items[:5]}
        else:
            db_data = load_mock_db()
            searches = db_data.get("searches", {})
            directory = db_data.get("directory", {})
            items = []
            for loc_id, cnt in searches.items():
                loc = directory.get(loc_id) or ANKARA_TIP_DIRECTORY.get(loc_id, {"name": loc_id})
                items.append({
                    "location_id": loc_id,
                    "name": loc["name"],
                    "count": cnt
                })
            items.sort(key=lambda x: x["count"], reverse=True)
            return {
                "total_searches": db_data.get("total_searches", 0),
                "most_searched": items[:5]
            }

    @staticmethod
    def add_or_update_location(loc: Dict[str, Any]) -> Dict[str, Any]:
        loc_id = loc.get("id")
        if not loc_id:
            import re
            name_slug = re.sub(r'[^a-zA-Z0-9-]', '', loc.get("name", "loc").lower().replace(" ", "-"))
            loc_id = f"{name_slug}-{loc.get('block', 'A').lower()}{loc.get('floor', 0)}"
            loc["id"] = loc_id
        
        if firebase_available:
            db_client.collection("directory").document(loc_id).set(loc)
        else:
            db_data = load_mock_db()
            directory = db_data.setdefault("directory", {})
            directory[loc_id] = loc
            save_mock_db(db_data)
        return loc

    @staticmethod
    def delete_location(loc_id: str) -> bool:
        if firebase_available:
            doc_ref = db_client.collection("directory").document(loc_id)
            if doc_ref.get().exists:
                doc_ref.delete()
                # Also delete from stats
                db_client.collection("stats").document(loc_id).delete()
                return True
            return False
        else:
            db_data = load_mock_db()
            directory = db_data.get("directory", {})
            if loc_id in directory:
                del directory[loc_id]
                searches = db_data.get("searches", {})
                if loc_id in searches:
                    del searches[loc_id]
                save_mock_db(db_data)
                return True
            return False

    @staticmethod
    def add_or_update_qr_code(qr: Dict[str, Any]) -> Dict[str, Any]:
        qr_id = qr.get("id")
        if not qr_id:
            qr_id = f"qr-{qr.get('block', 'A').lower()}-{qr.get('floor', 0)}"
            qr["id"] = qr_id
            
        if firebase_available:
            db_client.collection("qr_codes").document(qr_id).set(qr)
        else:
            db_data = load_mock_db()
            qr_codes = db_data.setdefault("qr_codes", {})
            qr_codes[qr_id] = qr
            save_mock_db(db_data)
        return qr

    @staticmethod
    def delete_qr_code(qr_id: str) -> bool:
        if firebase_available:
            doc_ref = db_client.collection("qr_codes").document(qr_id)
            if doc_ref.get().exists:
                doc_ref.delete()
                return True
            return False
        else:
            db_data = load_mock_db()
            qr_codes = db_data.get("qr_codes", {})
            if qr_id in qr_codes:
                del qr_codes[qr_id]
                save_mock_db(db_data)
                return True
            return False
