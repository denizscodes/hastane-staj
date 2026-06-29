import sys
import os
from fastapi.testclient import TestClient

# Add current folder to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from main import app

client = TestClient(app)

def test_hospital_navigation_api():
    print("[TEST] Başlıyor: Ankara Tıp Hastane Navigasyon API Entegrasyon Testleri")
    
    # 1. Test Directory Lookup
    print("\n[TEST-1] Hastane Birimleri Rehberi Sorgulanıyor...")
    response = client.get("/api/directory?q=Kardiyoloji")
    assert response.status_code == 200, f"Rehber sorgulama başarısız: {response.text}"
    directory = response.json()
    assert len(directory) >= 1
    assert any("Kardiyoloji" in item["name"] for item in directory)
    kardiyo_id = None
    for loc in directory:
        if "Kardiyoloji Polikliniği" in loc["name"]:
            kardiyo_id = loc["id"]
    assert kardiyo_id is not None
    print(f"-> Başarılı: Kardiyoloji Birim ID: {kardiyo_id} bulundu.")

    # 2. Test QR Nodes Listing
    print("\n[TEST-2] Fiziksel QR Kod Noktaları Listeleniyor...")
    response = client.get("/api/qr_codes")
    assert response.status_code == 200
    qrs = response.json()
    assert len(qrs) >= 4
    cikis_qr = qrs[0]["id"]
    print(f"-> Başarılı: {len(qrs)} adet QR noktası yüklendi. Örnek QR: {cikis_qr}")

    # 3. Test Routing Engine (Pathfinding)
    print("\n[TEST-3] Rota Hesaplama Algoritması Çalıştırılıyor...")
    # Navigate from D Blok Kat 5 (Ana Giriş/Çıkış QR) to B Blok Kat 12 (Kardiyoloji Polikliniği)
    route_payload = {
        "from_qr_id": "qr-cikis-d05",       # D Blok, Kat 5
        "to_location_id": "kardiyo-b12"      # B Blok, Kat 12
    }
    response = client.post("/api/route", json=route_payload)
    assert response.status_code == 200, f"Rota hesaplanamadı: {response.text}"
    route_data = response.json()
    
    # Verify path details
    assert route_data["from_node"]["id"] == "qr-cikis-d05"
    assert route_data["to_location"]["id"] == "kardiyo-b12"
    assert len(route_data["steps"]) >= 3, "Rota adımları eksik"
    assert len(route_data["path"]) >= 2, "Rota koordinat listesi eksik"
    
    print("-> Rota Adımları:")
    for idx, step in enumerate(route_data["steps"]):
        print(f"   Adım {idx+1}: ({step['type'].upper()}) - {step['instruction']}")
        
    print(f"-> Başarılı: Rota hesaplandı. Koordinat sayısı: {len(route_data['path'])}.")

    # 4. Test Navigation Analytics Stats
    print("\n[TEST-4] Navigasyon Arama İstatistikleri Sorgulanıyor...")
    response = client.get("/api/stats")
    assert response.status_code == 200
    stats = response.json()
    assert stats["total_searches"] >= 1
    assert len(stats["most_searched"]) >= 1
    assert stats["most_searched"][0]["location_id"] == "kardiyo-b12"
    print(f"-> Başarılı: İstatistik kaydı doğrulandı. Toplam Arama: {stats['total_searches']}.")
    
    print("\n" + "="*60)
    print("TÜM HASTANE NAVİGASYON API TESTLERİ BAŞARIYLA TAMAMLANDI! (PASSED)")
    print("="*60 + "\n")

if __name__ == "__main__":
    test_hospital_navigation_api()
