"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";

// TypeScript Interfaces
interface LocationItem {
  id: string;
  name: string;
  block: string;
  floor: number;
  details: string | null;
  corridor?: string;
  room?: string;
  subLocations?: LocationItem[];
}

interface QRNode {
  id: string;
  name: string;
  block: string;
  floor: number;
}

interface RouteStep {
  instruction: string;
  block: string;
  floor: number;
  type: string; // elevator, walk, bridge, arrival
}

interface PathCoordinate {
  block: string;
  floor: number;
}

interface RouteResponse {
  from_node: QRNode;
  to_location: LocationItem;
  steps: RouteStep[];
  path: PathCoordinate[];
}

interface SearchStatItem {
  location_id: string;
  name: string;
  count: number;
}

interface StatsResponse {
  total_searches: number;
  most_searched: SearchStatItem[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Fallback local directory data in case backend is offline
const LOCAL_DIRECTORY: Record<string, LocationItem> = {
  "sosyal-a16": { id: "sosyal-a16", name: "Öğretim Üyeleri Sosyal Tesisleri", block: "A", floor: 16, details: "Koridor Sonu - Salon 1", room: "Salon 1", corridor: "Merkez Hol" },
  "sosyal-b16": { id: "sosyal-b16", name: "Öğretim Üyeleri Sosyal Tesisleri", block: "B", floor: 16, details: "Koridor Sonu - Salon 2", room: "Salon 2", corridor: "Merkez Hol" },
  "sosyal-c16": { id: "sosyal-c16", name: "Öğretim Üyeleri Sosyal Tesisleri", block: "C", floor: 16, details: "Sosyal alan ve dinlenme tesisleri", room: "Teras Kat", corridor: "Merkez Hol" },
  "endo-a15": { id: "endo-a15", name: "Endokrinoloji ve Metabolizma Hastalıkları", block: "A", floor: 15, details: "Oda 1505", room: "Oda 1505", corridor: "Sol Koridor" },
  "endo-b15": { id: "endo-b15", name: "Endokrinoloji ve Metabolizma Hastalıkları", block: "B", floor: 15, details: "Oda 1512", room: "Oda 1512", corridor: "Sağ Koridor" },
  "ftr-c15-1": { id: "ftr-c15-1", name: "Fiziksel Tıp ve Rehabilitasyon", block: "C", floor: 15, details: "Fizik Tedavi Salonu A", room: "Salon A", corridor: "Sol Koridor" },
  "ftr-c15-2": { id: "ftr-c15-2", name: "FTR Romatoloji", block: "C", floor: 15, details: "Tedavi Ünitesi B", room: "Oda 1520", corridor: "Sağ Koridor" },
  "rooms-d15": { id: "rooms-d15", name: "D Blok Hasta Odaları (1565-1599)", block: "D", floor: 15, details: "Hasta Odaları Aralığı", room: "Odalar 1565-1599", corridor: "Tüm Kat" },
  "nefro-a14": { id: "nefro-a14", name: "Nefroloji Polikliniği", block: "A", floor: 14, details: "Oda 1404", room: "Oda 1404", corridor: "Sol Koridor" },
  "nefro-b14": { id: "nefro-b14", name: "Nefroloji Servisi", block: "B", floor: 14, details: "Oda 1414", room: "Oda 1414", corridor: "Sağ Koridor" },
  "ftr-c14": { id: "ftr-c14", name: "Fiziksel Tıp ve Rehabilitasyon / FTR Romatoloji", block: "C", floor: 14, details: "Rehabilitasyon Ünitesi", room: "Ünite 2", corridor: "Sağ Koridor" },
  "rooms-d14": { id: "rooms-d14", name: "D Blok Hasta Odaları (1465-1499)", block: "D", floor: 14, details: "Hasta Odaları Aralığı", room: "Odalar 1465-1499", corridor: "Tüm Kat" },
  "onko-a13": { id: "onko-a13", name: "Tıbbi Onkoloji", block: "A", floor: 13, details: "Kemoterapi Ünitesi - Oda 1308", room: "Oda 1308", corridor: "Sol Koridor" },
  "gastro-b13": { id: "gastro-b13", name: "Gastroenteroloji Polikliniği", block: "B", floor: 13, details: "Sindirim Hastalıkları - Oda 1311", room: "Oda 1311", corridor: "Sağ Koridor" },
  "gastro-c13": { id: "gastro-c13", name: "Gastroenteroloji Endoskopi / Kolonoskopi", block: "C", floor: 13, details: "Görüntüleme Bölümü", room: "Endoskopi Odası", corridor: "Merkez Hol" },
  "rooms-d13": { id: "rooms-d13", name: "D Blok Hasta Odaları (1365-1395)", block: "D", floor: 13, details: "Hasta Odaları Aralığı", room: "Odalar 1365-1395", corridor: "Tüm Kat" },
  "geri-a12": { id: "geri-a12", name: "Geriatri Polikliniği", block: "A", floor: 12, details: "Yaşlı Sağlığı - Oda 1202", room: "Oda 1202", corridor: "Sol Koridor" },
  "kardiyo-b12": { id: "kardiyo-b12", name: "Kardiyoloji Polikliniği", block: "B", floor: 12, details: "Efor Testi - Oda 1205", room: "Oda 1205", corridor: "Sol Koridor" },
  "kardiyo-icu-c12": { id: "kardiyo-icu-c12", name: "Kardiyoloji Yoğun Bakım", block: "C", floor: 12, details: "Giriş Güvenlik Kapısı", room: "Yoğun Bakım Ünitesi", corridor: "Merkez Hol" },
  "rooms-d12": { id: "rooms-d12", name: "D Blok Hasta Odaları (1265-1295)", block: "D", floor: 12, details: "Hasta Odaları Aralığı", room: "Odalar 1265-1295", corridor: "Tüm Kat" },
  "noro-a11": { id: "noro-a11", name: "Nöroloji Polikliniği", block: "A", floor: 11, details: "EEG Laboratuvarı - Oda 1106", room: "Oda 1106", corridor: "Sol Koridor" },
  "noro-b11": { id: "noro-b11", name: "Nöroloji Servisi", block: "B", floor: 11, details: "Servis Doktor Odası", room: "Doktor Odası", corridor: "Sağ Koridor" },
  "noro-icu-c11": { id: "noro-icu-c11", name: "Nöroloji Yoğun Bakım", block: "C", floor: 11, details: "Nörolojik Yoğun Bakım Ünitesi", room: "Ünite Girişi", corridor: "Merkez Hol" },
  "rooms-d11": { id: "rooms-d11", name: "D Blok Hasta Odaları (1165-1195)", block: "D", floor: 11, details: "Hasta Odaları Aralığı", room: "Odalar 1165-1195", corridor: "Tüm Kat" },
  "internal-a10-1": { id: "internal-a10-1", name: "İç Hastalıkları", block: "A", floor: 10, details: "Dahiliye Polikliniği", room: "Oda 1003", corridor: "Sol Koridor" },
  "internal-a10-2": { id: "internal-a10-2", name: "Romatoloji", block: "A", floor: 10, details: "Romatoloji Polikliniği", room: "Oda 1005", corridor: "Sağ Koridor" },
  "internal-a10-3": { id: "internal-a10-3", name: "Alerji Polikliniği", block: "A", floor: 10, details: "Alerji ve İmmünoloji", room: "Oda 1007", corridor: "Merkez Hol" },
  "deri-b10": { id: "deri-b10", name: "Deri ve Zührevi Hastalıkları Polikliniği", block: "B", floor: 10, details: "Cildiye - Oda 1009", room: "Oda 1009", corridor: "Sağ Koridor" },
  "deri-c10": { id: "deri-c10", name: "Deri ve Zührevi Hastalıkları Servisi", block: "C", floor: 10, details: "Yataklı Servis", room: "Servis Girişi", corridor: "Sol Koridor" },
  "rooms-d10": { id: "rooms-d10", name: "D Blok Hasta Odaları (1065-1095)", block: "D", floor: 10, details: "Hasta Odaları Aralığı", room: "Odalar 1065-1095", corridor: "Tüm Kat" },
  "uro-a09": { id: "uro-a09", name: "Üroloji Polikliniği", block: "A", floor: 9, details: "Oda 902", room: "Oda 902", corridor: "Sol Koridor" },
  "uro-b09": { id: "uro-b09", name: "Üroloji Servisi", block: "B", floor: 9, details: "Servis Hemşire Bankosu", room: "Banko", corridor: "Sağ Koridor" },
  "uro-c09": { id: "uro-c09", name: "Üroloji Laboratuvarları", block: "C", floor: 9, details: "Sistoskopi Ünitesi", room: "Sistoskopi Odası", corridor: "Merkez Hol" },
  "rooms-d09": { id: "rooms-d09", name: "D Blok Hasta Odaları (965-995)", block: "D", floor: 9, details: "Hasta Odaları Aralığı", room: "Odalar 965-995", corridor: "Tüm Kat" },
  "kbb-a08": { id: "kbb-a08", name: "Kulak Burun Boğaz Polikliniği", block: "A", floor: 8, details: "Muayene - Oda 804", room: "Oda 804", corridor: "Sol Koridor" },
  "kbb-b08": { id: "kbb-b08", name: "Kulak Burun Boğaz Servisi", block: "B", floor: 8, details: "Oda 812", room: "Oda 812", corridor: "Sağ Koridor" },
  "kbb-c08": { id: "kbb-c08", name: "Kulak Burun Boğaz Laboratuvarları", block: "C", floor: 8, details: "Odyoloji / İşitme Testi", room: "Odyoloji Odası", corridor: "Sağ Koridor" },
  "rooms-d08": { id: "rooms-d08", name: "D Blok Hasta Odaları (865-895)", block: "D", floor: 8, details: "Hasta Odaları Aralığı", room: "Odalar 865-895", corridor: "Tüm Kat" },
  "beyin-a07": { id: "beyin-a07", name: "Beyin ve Sinir Cerrahisi Polikliniği", block: "A", floor: 7, details: "Beyin Cerrahisi - Oda 703", room: "Oda 703", corridor: "Sol Koridor" },
  "beyin-b07": { id: "beyin-b07", name: "Beyin ve Sinir Cerrahisi Servisi", block: "B", floor: 7, details: "Servis Hemşire Odası", room: "Hemşire Odası", corridor: "Sağ Koridor" },
  "beyin-icu-c07": { id: "beyin-icu-c07", name: "Beyin ve Sinir Cerrahisi Yoğun Bakım", block: "C", floor: 7, details: "Yoğun Bakım Ünitesi", room: "Giriş Kapısı", corridor: "Merkez Hol" },
  "admin-d07": { id: "admin-d07", name: "D Blok İdari Birimleri ve Laboratuvarlar", block: "D", floor: 7, details: "Başhekim Yardımcılığı", room: "Başhekimlik", corridor: "Sağ Koridor" },
  "orto-a06": { id: "orto-a06", name: "Ortopedi ve Travmatoloji Polikliniği", block: "A", floor: 6, details: "Alçı Odası - Oda 603", room: "Oda 603", corridor: "Sol Koridor" },
  "orto-b06": { id: "orto-b06", name: "Ortopedi ve Travmatoloji Servisi", block: "B", floor: 6, details: "Servis Sekreterliği", room: "Sekreterlik", corridor: "Sağ Koridor" },
  "orto-c06-1": { id: "orto-c06-1", name: "Ortopedi ve Travmatoloji", block: "C", floor: 6, details: "Ortopedi Polikliniği", room: "Oda 606", corridor: "Sol Koridor" },
  "orto-c06-2": { id: "orto-c06-2", name: "El Cerrahisi", block: "C", floor: 6, details: "Mikrocerrahi Ünitesi", room: "Oda 608", corridor: "Sağ Koridor" },
  "pharm-d06": { id: "pharm-d06", name: "Eczane, Aferez, Hemodiyaliz Salonu", block: "D", floor: 6, details: "Hemodiyaliz Girişi", room: "Diyaliz Salonu", corridor: "Tüm Kat" },
  "gogus-icu-a05": { id: "gogus-icu-a05", name: "Göğüs Cerrahisi Yoğun Bakım", block: "A", floor: 5, details: "Yoğun Bakım Giriş Kapısı", room: "Yoğun Bakım", corridor: "Merkez Hol" },
  "gogus-b05": { id: "gogus-b05", name: "Göğüs Cerrahisi Polikliniği", block: "B", floor: 5, details: "Oda 502", room: "Oda 502", corridor: "Sağ Koridor" },
  "gogus-c05": { id: "gogus-c05", name: "Göğüs Cerrahisi Servisi", block: "C", floor: 5, details: "Yataklı Servis 5", room: "Doktor Odası", corridor: "Sol Koridor" },
  "cikis-d05": { id: "cikis-d05", name: "Ana Giriş & ÇIKIŞ Kapısı", block: "D", floor: 5, details: "Dış Kapı Turnikeleri", room: "Danışma", corridor: "Merkez Hol" },
  "enfek-a04": { id: "enfek-a04", name: "Enfeksiyon Hastalıkları Polikliniği", block: "A", floor: 4, details: "Oda 403", room: "Oda 403", corridor: "Sol Koridor" },
  "enfek-b04": { id: "enfek-b04", name: "Enfeksiyon Hastalıkları Servisi", block: "B", floor: 4, details: "Özel Servis Odası", room: "Servis Odası 409", corridor: "Sağ Koridor" },
  "internal-c04-1": { id: "internal-c04-1", name: "İç Hastalıkları", block: "C", floor: 4, details: "Dahiliye Servisi", room: "Doktor Odası 2", corridor: "Sol Koridor" },
  "internal-c04-2": { id: "internal-c04-2", name: "Romatoloji Servisi", block: "C", floor: 4, details: "Romatoloji Servisi", room: "Oda 408", corridor: "Sağ Koridor" },
  "internal-c04-3": { id: "internal-c04-3", name: "Alerji ve İmmünoloji", block: "C", floor: 4, details: "Alerji Servisi", room: "Oda 410", corridor: "Merkez Hol" },
  "academic-d04": { id: "academic-d04", name: "Radyoloji ve İdari Geçiş Köprüsü", block: "D", floor: 4, details: "MR / Röntgen Çekim Alanı", room: "Radyoloji Bankosu", corridor: "Merkez Hol" },
  "surgery-a03": { id: "surgery-a03", name: "Genel Cerrahi Polikliniği (A)", block: "A", floor: 3, details: "Oda 302", room: "Oda 302", corridor: "Sol Koridor" },
  "surgery-b03": { id: "surgery-b03", name: "Genel Cerrahi Servisi (B)", block: "B", floor: 3, details: "Cerrahi Servis Doktor Odası", room: "Doktor Odası", corridor: "Sağ Koridor" },
  "surgery-c03": { id: "surgery-c03", name: "Genel Cerrahi Servisi (C)", block: "C", floor: 3, details: "Servis Giriş Bankosu", room: "Hemşire Bankosu", corridor: "Sol Koridor" },
  "surgery-d03": { id: "surgery-d03", name: "Ameliyathane & Anestezi Yoğun Bakım", block: "D", floor: 3, details: "Yoğun Bakım Giriş", room: "Reanimasyon Girişi", corridor: "Tüm Kat" },
  "surgery-a02": { id: "surgery-a02", name: "Genel Cerrahi Polikliniği (A - Kat 2)", block: "A", floor: 2, details: "Poliklinik Odası 204", room: "Oda 204", corridor: "Sol Koridor" },
  "surgery-b02": { id: "surgery-b02", name: "Genel Cerrahi Servisi (B - Kat 2)", block: "B", floor: 2, details: "Karaciğer Transplantasyonu Servisi", room: "Doktor Odası", corridor: "Sağ Koridor" },
  "vascular-c02": { id: "vascular-c02", name: "Periferik Damar Cerrahisi", block: "C", floor: 2, details: "Damar Muayene - Oda 208", room: "Oda 208", corridor: "Sol Koridor" },
  "coronary-d02": { id: "coronary-d02", name: "Koroner Anjiyografi & Odyoloji Lab", block: "D", floor: 2, details: "Anjiyo İşlem Odası", room: "Anjiyografi Salonu", corridor: "Merkez Hol" },
  "transplant-a01": { id: "transplant-a01", name: "Organ Nakli ve Koordinasyon Birimi", block: "A", floor: 1, details: "Koordinasyon Ofisi", room: "Ofis 102", corridor: "Sol Koridor" },
  "surgery-b01": { id: "surgery-b01", name: "Genel Cerrahi Servisi (B - Kat 1)", block: "B", floor: 1, details: "Mide Cerrahisi Servisi", room: "Oda 112", corridor: "Sağ Koridor" },
  "algo-c01-1": { id: "algo-c01-1", name: "Algoloji", block: "C", floor: 1, details: "Ağrı Polikliniği", room: "Oda 104", corridor: "Sol Koridor" },
  "algo-c01-2": { id: "algo-c01-2", name: "Aynı Gün Cerrahi", block: "C", floor: 1, details: "Günübirlik Cerrahi", room: "Oda 106", corridor: "Sağ Koridor" },
  "surgery-icu-d01": { id: "surgery-icu-d01", name: "Genel Cerrahi Yoğun Bakım & Taş Kırma", block: "D", floor: 1, details: "Taş Kırma Cihaz Odası", room: "ESWL Odası", corridor: "Merkez Hol" },
  "canteen-a00": { id: "canteen-a00", name: "Yemekhane (A Blok)", block: "A", floor: 0, details: "Ana Yemekhane Girişi", room: "Kasa Bölümü", corridor: "Tüm Kat" },
  "canteen-b00": { id: "canteen-b00", name: "Yemekhane (B Blok)", block: "B", floor: 0, details: "Refakatçi Yemekhanesi", room: "Yemek Sırası", corridor: "Tüm Kat" },
  "it-c00": { id: "it-c00", name: "Bilgi İşlem Merkezi", block: "C", floor: 0, details: "Sunucu Odaları", room: "Sistem Odası 1", corridor: "Merkez Hol" },
  "supplies-d00": { id: "supplies-d00", name: "Teknik İşler, Mescit & Morg", block: "D", floor: 0, details: "Morg, Cenaze İşleri, Mescit, Tıbbi Malzeme Deposu", room: "Teknik Servis Ofisi", corridor: "Tüm Kat" }
};

const LOCAL_QR_CODES: QRNode[] = [
  { id: "qr-cikis-d05", name: "D Blok Kat 5 Ana Giriş/Çıkış QR", block: "D", floor: 5 },
  { id: "qr-radyoloji-d04", name: "D Blok Kat 4 Radyoloji Koridoru QR", block: "D", floor: 4 },
  { id: "qr-yemekhane-a00", name: "A Blok Kat 0 Yemekhane Girişi QR", block: "A", floor: 0 },
  { id: "qr-kardiyoloji-b12", name: "B Blok Kat 12 Kardiyoloji Koridoru QR", block: "B", floor: 12 },
  { id: "qr-noro-a11", name: "A Blok Kat 11 Nöroloji Polikliniği QR", block: "A", floor: 11 },
  { id: "qr-bilgi-islem-c00", name: "C Blok Kat 0 Bilgi İşlem Girişi QR", block: "C", floor: 0 },
  { id: "qr-ameliyathane-d03", name: "D Blok Kat 3 Ameliyathane Girişi QR", block: "D", floor: 3 },
  { id: "qr-gastro-b13", name: "B Blok Kat 13 Gastroenteroloji Koridoru QR", block: "B", floor: 13 }
];

const getShortName = (name: string): string => {
  if (!name) return "";
  const clean = name.trim();
  
  // Mapping dictionary for known long hospital department names
  const mapping: Record<string, string> = {
    "Öğretim Üyeleri Sosyal Tesisleri": "Sosyal Tesisler",
    "Endokrinoloji ve Metabolizma Hastalıkları": "Endokrinoloji",
    "Fiziksel Tıp ve Rehabilitasyon / FTR Romatoloji": "FTR / Fizik Tedavi",
    "D Blok Hasta Odaları (1565-1599)": "Hasta Odaları",
    "Nefroloji Polikliniği": "Nefroloji Pol.",
    "Nefroloji Servisi": "Nefroloji Servisi",
    "Tıbbi Onkoloji": "Tıbbi Onkoloji",
    "Gastroenteroloji Polikliniği": "Gastroenteroloji",
    "Gastroenteroloji Endoskopi / Kolonoskopi": "Endoskopi / Kolon.",
    "Geriatri Polikliniği": "Geriatri Pol.",
    "Kardiyoloji Polikliniği": "Kardiyoloji",
    "Kardiyoloji Yoğun Bakım": "Kardiyoloji YB",
    "D Blok Hasta Odaları (1265-1295)": "Hasta Odaları",
    "Nöroloji Polikliniği": "Nöroloji Pol.",
    "Nöroloji Servisi": "Nöroloji Servisi",
    "Nöroloji Yoğun Bakım": "Nöroloji YB",
    "D Blok Hasta Odaları (1165-1195)": "Hasta Odaları",
    "İç Hastalıkları, Romatoloji, Alerji": "İç Hast. / Alerji",
    "Deri ve Zührevi Hastalıkları Polikliniği": "Cildiye / Deri",
    "Deri ve Zührevi Hastalıkları Servisi": "Deri Servisi",
    "D Blok Hasta Odaları (1065-1095)": "Hasta Odaları",
    "Üroloji Polikliniği": "Üroloji Pol.",
    "Üroloji Servisi": "Üroloji Servisi",
    "Üroloji Laboratuvarları": "Üroloji Lab",
    "D Blok Hasta Odaları (965-995)": "Hasta Odaları",
    "Kulak Burun Boğaz Polikliniği": "KBB Pol.",
    "Kulak Burun Boğaz Servisi": "KBB Servisi",
    "Kulak Burun Boğaz Laboratuvarları": "KBB Lab",
    "D Blok Hasta Odaları (865-895)": "Hasta Odaları",
    "Beyin ve Sinir Cerrahisi Polikliniği": "Beyin Cerrahisi",
    "Beyin ve Sinir Cerrahisi Servisi": "Beyin Cerrahi S.",
    "Beyin ve Sinir Cerrahisi Yoğun Bakım": "Beyin Cerrahi YB",
    "D Blok İdari Birimleri ve Laboratuvarlar": "İdari / Lab",
    "Ortopedi ve Travmatoloji Polikliniği": "Ortopedi Pol.",
    "Ortopedi ve Travmatoloji Servisi": "Ortopedi Servisi",
    "Ortopedi ve Travmatoloji / El Cerrahisi": "El Cerrahisi",
    "Eczane, Aferez, Hemodiyaliz Salonu": "Hemodiyaliz / Ecz.",
    "Göğüs Cerrahisi Yoğun Bakım": "Göğüs Cerrahi YB",
    "Göğüs Cerrahisi Polikliniği": "Göğüs Cerrahi P.",
    "Göğüs Cerrahisi Servisi": "Göğüs Cerrahi S.",
    "Ana Giriş & ÇIKIŞ Kapısı": "Giriş / ÇIKIŞ",
    "Enfeksiyon Hastalıkları Polikliniği": "Enfeksiyon Pol.",
    "Enfeksiyon Hastalıkları Servisi": "Enfeksiyon Servis",
    "İç Hastalıkları, Romatoloji Servisi": "Dahiliye Servisi",
    "Radyoloji ve İdari Geçiş Köprüsü": "Radyoloji Köprüsü",
    "Genel Cerrahi Polikliniği (A)": "Genel Cerrahi P.",
    "Genel Cerrahi Servisi (B)": "Genel Cerrahi S.",
    "Genel Cerrahi Servisi (C)": "Genel Cerrahi S.",
    "Ameliyathane & Anestezi Yoğun Bakım": "Ameliyathane / YB",
    "Genel Cerrahi Polikliniği (A - Kat 2)": "Genel Cerrahi P.",
    "Genel Cerrahi Servisi (B - Kat 2)": "Genel Cerrahi S.",
    "Periferik Damar Cerrahisi": "Damar Cerrahisi",
    "Koroner Anjiyografi & Odyoloji Lab": "Anjiyo / Odyoloji",
    "Organ Nakli ve Koordinasyon Birimi": "Organ Nakli",
    "Genel Cerrahi Servisi (B - Kat 1)": "Genel Cerrahi S.",
    "Algoloji, Aynı Gün Cerrahi": "Algoloji / Günübirlik",
    "Genel Cerrahi Yoğun Bakım & Taş Kırma": "Genel Cerrahi YB",
    "Yemekhane (A Blok)": "Personel Yemek.",
    "Yemekhane (B Blok)": "Refakatçi Yemek.",
    "Bilgi İşlem Merkezi": "Bilgi İşlem",
    "Teknik İşler, Mescit & Morg": "Teknik / Morg"
  };

  if (mapping[clean]) return mapping[clean];
  
  if (clean.length > 18) {
    return clean.substring(0, 16) + "..";
  }
  return clean;
};

const getRoomCode = (name: string): string => {
  if (!name) return "";
  const clean = name.trim();
  const mapping: Record<string, string> = {
    "Öğretim Üyeleri Sosyal Tesisleri": "Sos",
    "Endokrinoloji ve Metabolizma Hastalıkları": "End",
    "Fiziksel Tıp ve Rehabilitasyon": "FTR",
    "FTR Romatoloji": "Rmt",
    "Nefroloji Polikliniği": "Nef",
    "Nefroloji Servisi": "NfS",
    "Tıbbi Onkoloji": "Onk",
    "Gastroenteroloji Polikliniği": "Gas",
    "Gastroenteroloji Endoskopi / Kolonoskopi": "End",
    "Geriatri Polikliniği": "Ger",
    "Kardiyoloji Polikliniği": "Krd",
    "Kardiyoloji Yoğun Bakım": "KYB",
    "Nöroloji Polikliniği": "Nör",
    "Nöroloji Servisi": "NrS",
    "Nöroloji Yoğun Bakım": "NYB",
    "İç Hastalıkları": "İçH",
    "Romatoloji": "Rom",
    "Romatoloji Servisi": "RmS",
    "Alerji Polikliniği": "Ale",
    "Alerji ve İmmünoloji": "Alr",
    "Deri ve Zührevi Hastalıkları Polikliniği": "Der",
    "Deri ve Zührevi Hastalıkları Servisi": "DrS",
    "Üroloji Polikliniği": "Üro",
    "Üroloji Servisi": "ÜrS",
    "Üroloji Laboratuvarları": "ÜrL",
    "Kulak Burun Boğaz Polikliniği": "KBB",
    "Kulak Burun Boğaz Servisi": "KBS",
    "Kulak Burun Boğaz Laboratuvarları": "KBL",
    "Beyin ve Sinir Cerrahisi Polikliniği": "Bey",
    "Beyin ve Sinir Cerrahisi Servisi": "ByS",
    "Beyin ve Sinir Cerrahisi Yoğun Bakım": "BYB",
    "D Blok İdari Birimleri ve Laboratuvarlar": "İdr",
    "Ortopedi ve Travmatoloji": "Ort",
    "Ortopedi ve Travmatoloji Servisi": "OrS",
    "El Cerrahisi": "ElC",
    "Eczane, Aferez, Hemodiyaliz Salonu": "Ecz",
    "Göğüs Cerrahisi Yoğun Bakım": "GYB",
    "Göğüs Cerrahisi Polikliniği": "Gög",
    "Göğüs Cerrahisi Servisi": "GgS",
    "Ana Giriş & ÇIKIŞ Kapısı": "ÇKŞ",
    "Enfeksiyon Hastalıkları Polikliniği": "Enf",
    "Enfeksiyon Hastalıkları Servisi": "EfS",
    "Radyoloji ve İdari Geçiş Köprüsü": "Rad",
    "Genel Cerrahi Polikliniği (A)": "Cer",
    "Genel Cerrahi Servisi (B)": "CrS",
    "Genel Cerrahi Servisi (C)": "CrS",
    "Ameliyathane & Anestezi Yoğun Bakım": "Amly",
    "Periferik Damar Cerrahisi": "PDC",
    "Koroner Anjiyografi & Odyoloji Lab": "Anj",
    "Organ Nakli ve Koordinasyon Birimi": "Nak",
    "Algoloji": "Alg",
    "Aynı Gün Cerrahi": "AGC",
    "Yemekhane (A Blok)": "Yem",
    "Yemekhane (B Blok)": "Yem",
    "Bilgi İşlem Merkezi": "BİM",
    "Teknik İşler, Mescit & Morg": "Tek"
  };
  if (mapping[clean]) return mapping[clean];
  return clean.substring(0, 3);
};

export default function Home() {
  // Navigation State
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [qrCodes, setQrCodes] = useState<QRNode[]>([]);
  const [selectedQR, setSelectedQR] = useState<string>("qr-cikis-d05");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [suggestions, setSuggestions] = useState<LocationItem[]>([]);
  const [destination, setDestination] = useState<LocationItem | null>(null);
  
  // Rota State
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [loadingRoute, setLoadingRoute] = useState<boolean>(false);
  const [hoveredLocation, setHoveredLocation] = useState<LocationItem | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [selectedMapFloor, setSelectedMapFloor] = useState<LocationItem | null>(null);
  const [qrModalLocation, setQrModalLocation] = useState<LocationItem | null>(null);
  const [inspectedFloor, setInspectedFloor] = useState<number>(5);

  // Sync inspected floor with hover, map click, or destination select
  useEffect(() => {
    if (hoveredLocation) {
      setInspectedFloor(hoveredLocation.floor);
    }
  }, [hoveredLocation]);

  useEffect(() => {
    if (selectedMapFloor) {
      setInspectedFloor(selectedMapFloor.floor);
    }
  }, [selectedMapFloor]);

  useEffect(() => {
    if (destination) {
      setInspectedFloor(destination.floor);
    }
  }, [destination]);

  // 3D Map View State
  const [mapRotation, setMapRotation] = useState<number>(-45);
  const [mapTilt, setMapTilt] = useState<number>(60);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");

  // Start Location and Search States
  const [startSearchTerm, setStartSearchTerm] = useState<string>("");
  const [startSuggestions, setStartSuggestions] = useState<LocationItem[]>([]);

  // Navigation Steps and Search Dialog States
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [showRouteSummary, setShowRouteSummary] = useState<boolean>(false);

  // Admin Panel State
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<"directory" | "qrcodes">("directory");
  const [editingLocation, setEditingLocation] = useState<Partial<LocationItem> | null>(null);
  const [editingQR, setEditingQR] = useState<Partial<QRNode> | null>(null);
  const [adminSearchTerm, setAdminSearchTerm] = useState<string>("");

  // Theme State
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "dark" | "light";
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    if (theme === "light") {
      document.documentElement.classList.add("light-theme");
      document.documentElement.classList.remove("dark-theme");
    } else {
      document.documentElement.classList.add("dark-theme");
      document.documentElement.classList.remove("light-theme");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const handleNextStep = () => {
    if (!route) return;
    if (activeStepIndex < route.steps.length - 1) {
      const nextIdx = activeStepIndex + 1;
      setActiveStepIndex(nextIdx);
      setInspectedFloor(route.steps[nextIdx].floor);
    }
  };

  const handlePrevStep = () => {
    if (!route) return;
    if (activeStepIndex > 0) {
      const prevIdx = activeStepIndex - 1;
      setActiveStepIndex(prevIdx);
      setInspectedFloor(route.steps[prevIdx].floor);
    }
  };

  const getStartNodeName = (id: string): string => {
    if (!id) return "Seçilmedi";
    const loc = locations.find((l) => l.id === id);
    if (loc) return loc.name;
    const qr = qrCodes.find((q) => q.id === id);
    if (qr) return qr.name;
    if (id.startsWith("qr-") && id.split("-").length === 3) {
      const parts = id.split("-");
      return `${parts[1]} Blok Kat ${parts[2]} QR Noktası`;
    }
    return "Ana Giriş & ÇIKIŞ Kapısı";
  };

  const handleSwapLocations = () => {
    if (!destination) return;
    const tempStartId = selectedQR;
    const tempDest = destination;
    
    setSelectedQR(tempDest.id);
    setStartSearchTerm(tempDest.name);
    
    const resolvedStartLoc = locations.find(l => l.id === tempStartId);
    if (resolvedStartLoc) {
      setDestination(resolvedStartLoc);
      setSearchTerm(resolvedStartLoc.name);
      calculatePath(tempDest.id, resolvedStartLoc.id);
    } else {
      const parts = tempStartId.split("-");
      if (tempStartId.startsWith("qr-") && parts.length === 3) {
        const dummyDest: LocationItem = {
          id: tempStartId,
          name: `${parts[1]} Blok Kat ${parts[2]} QR Noktası`,
          block: parts[1],
          floor: parseInt(parts[2]) || 0,
          details: "Okutulan QR Noktası"
        };
        setDestination(dummyDest);
        setSearchTerm(dummyDest.name);
        calculatePath(tempDest.id, tempStartId);
      }
    }
  };

  // Sync startSearchTerm when selectedQR resolves
  useEffect(() => {
    if (locations.length > 0) {
      setStartSearchTerm(getStartNodeName(selectedQR));
    }
  }, [selectedQR, locations]);

  // Start suggestions filter
  useEffect(() => {
    if (!startSearchTerm.trim()) {
      setStartSuggestions([]);
      return;
    }
    if (startSearchTerm === getStartNodeName(selectedQR)) {
      setStartSuggestions([]);
      return;
    }
    const filtered = locations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(startSearchTerm.toLowerCase()) ||
        (loc.details && loc.details.toLowerCase().includes(startSearchTerm.toLowerCase()))
    );
    setStartSuggestions(filtered.slice(0, 5));
  }, [startSearchTerm, locations, selectedQR]);

  // Mouse Drag / Touch state for rotation & tilt (maps-like interactive controls)
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStart = React.useRef({ x: 0, y: 0 });
  const dragAccumulated = React.useRef(0);

  // Route line overlay
  const sceneRef = useRef<HTMLDivElement>(null);
  const [routeLinePoints, setRouteLinePoints] = useState<string>("");

  const computeRouteLine = useCallback(() => {
    if (!route || !sceneRef.current) { setRouteLinePoints(""); return; }
    const containerRect = sceneRef.current.getBoundingClientRect();

    // Determine the start and end {block, floor} for the current step segment
    const currentStep = route.steps[activeStepIndex];
    if (!currentStep) { setRouteLinePoints(""); return; }
    const prevStep = activeStepIndex > 0 ? route.steps[activeStepIndex - 1] : null;
    const segStart = prevStep
      ? { block: prevStep.block, floor: prevStep.floor }
      : { block: route.from_node.block, floor: route.from_node.floor };
    const segEnd = { block: currentStep.block, floor: currentStep.floor };

    // Find the range of path nodes between segStart and segEnd
    const startIdx = route.path.findIndex(
      (p) => p.block === segStart.block && p.floor === segStart.floor
    );
    const endIdx = route.path.findIndex(
      (p) => p.block === segEnd.block && p.floor === segEnd.floor
    );
    const from = startIdx < 0 ? 0 : startIdx;
    const to   = endIdx   < 0 ? route.path.length - 1 : endIdx;
    const segment = route.path.slice(Math.min(from, to), Math.max(from, to) + 1);

    const points: string[] = [];
    for (const p of segment) {
      const el = sceneRef.current.querySelector<HTMLElement>(
        `[data-route-cell="${p.block}-${p.floor}"]`
      );
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2 - containerRect.left;
      const cy = r.top + r.height / 2 - containerRect.top;
      points.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
    }
    setRouteLinePoints(points.join(" "));
  }, [route, activeStepIndex]);

  useEffect(() => {
    const id = setTimeout(computeRouteLine, 80);
    return () => clearTimeout(id);
  }, [computeRouteLine]);

  // Recompute line after drag ends or map transform changes
  useEffect(() => {
    if (isDragging) return; // wait until drag finishes
    const id = setTimeout(computeRouteLine, 120);
    return () => clearTimeout(id);
  }, [isDragging, mapRotation, mapTilt, viewMode, computeRouteLine]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click drag
    const target = e.target as HTMLElement;
    if (target.closest(".map-control-overlay") || target.closest(".map-btn") || target.closest("button") || target.closest("a")) {
      return;
    }
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    dragAccumulated.current = 0;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest(".map-control-overlay") || target.closest(".map-btn") || target.closest("button") || target.closest("a")) {
      return;
    }
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      dragAccumulated.current = 0;
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      
      dragStart.current = { x: e.clientX, y: e.clientY };
      dragAccumulated.current += Math.sqrt(dx * dx + dy * dy);
      
      const sensitivity = 0.5;
      setMapRotation((r) => r + dx * sensitivity);
      setMapTilt((t) => Math.max(10, Math.min(85, t - dy * sensitivity)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const clientX = e.touches[0].clientX;
      const clientY = e.touches[0].clientY;
      
      const dx = clientX - dragStart.current.x;
      const dy = clientY - dragStart.current.y;
      
      dragStart.current = { x: clientX, y: clientY };
      dragAccumulated.current += Math.sqrt(dx * dx + dy * dy);
      
      const sensitivity = 0.6;
      setMapRotation((r) => r + dx * sensitivity);
      setMapTilt((t) => Math.max(10, Math.min(85, t - dy * sensitivity)));
      
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = () => {
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isDragging]);

  // Fetch init data
  useEffect(() => {
    fetchInitData();
  }, []);

  // Read ?from= URL param on load (set by QR scan)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromId = params.get("from");
    if (!fromId) return;
    // Set as starting QR location
    setSelectedQR(fromId);
    // Try to find the location name for the start search label
    const loc = locations.find((l) => l.id === fromId);
    if (loc) setStartSearchTerm(loc.name);
    // Remove the param from URL without reload
    const url = new URL(window.location.href);
    url.searchParams.delete("from");
    window.history.replaceState({}, "", url.toString());
  }, [locations]);

  const fetchInitData = async () => {
    try {
      // 1. Fetch directory
      const dirRes = await fetch(`${API_URL}/api/directory`);
      if (dirRes.ok) {
        const data = await dirRes.json();
        setLocations(data);
      } else {
        setLocations(Object.values(LOCAL_DIRECTORY));
      }

      // 2. Fetch QR codes
      const qrRes = await fetch(`${API_URL}/api/qr_codes`);
      if (qrRes.ok) {
        const data = await qrRes.json();
        setQrCodes(data);
      } else {
        setQrCodes(LOCAL_QR_CODES);
      }

      // 3. Fetch stats
      fetchStats();

    } catch (err) {
      console.warn("Backend offline, falling back to local dataset.");
      setLocations(Object.values(LOCAL_DIRECTORY));
      setQrCodes(LOCAL_QR_CODES);
    }
  };

  // Save Location Mutation
  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLocation || !editingLocation.name || !editingLocation.block || editingLocation.floor === undefined) {
      alert("Lütfen gerekli alanları (Ad, Blok, Kat) doldurunuz.");
      return;
    }
    
    try {
      const res = await fetch(`${API_URL}/api/directory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingLocation)
      });
      if (res.ok) {
        await fetchInitData();
        setEditingLocation(null);
      } else {
        const errData = await res.json();
        alert(`Birim kaydedilemedi: ${errData.detail || 'Hata'}`);
      }
    } catch (err) {
      alert("Sunucu bağlantı hatası.");
    }
  };

  // Delete Location Mutation
  const handleDeleteLocation = async (locId: string) => {
    if (!confirm("Bu birimi silmek istediğinizden emin misiniz?")) return;
    try {
      const res = await fetch(`${API_URL}/api/directory/${locId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchInitData();
      } else {
        const errData = await res.json();
        alert(`Birim silinemedi: ${errData.detail || 'Hata'}`);
      }
    } catch (err) {
      alert("Sunucu bağlantı hatası.");
    }
  };

  // Save QR Code Mutation
  const handleSaveQR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQR || !editingQR.id || !editingQR.name || !editingQR.block || editingQR.floor === undefined) {
      alert("Lütfen tüm alanları doldurunuz.");
      return;
    }
    if (!editingQR.id.startsWith("qr-")) {
      alert("QR ID 'qr-' ile başlamalıdır (örneğin: qr-poliklinik-a02).");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/qr_codes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingQR)
      });
      if (res.ok) {
        await fetchInitData();
        setEditingQR(null);
      } else {
        const errData = await res.json();
        alert(`QR kod kaydedilemedi: ${errData.detail || 'Hata'}`);
      }
    } catch (err) {
      alert("Sunucu bağlantı hatası.");
    }
  };

  // Delete QR Code Mutation
  const handleDeleteQR = async (qrId: string) => {
    if (!confirm("Bu QR kodunu silmek istediğinizden emin misiniz?")) return;
    try {
      const res = await fetch(`${API_URL}/api/qr_codes/${qrId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchInitData();
      } else {
        const errData = await res.json();
        alert(`QR kod silinemedi: ${errData.detail || 'Hata'}`);
      }
    } catch (err) {
      alert("Sunucu bağlantı hatası.");
    }
  };

  const fetchStats = async () => {
    try {
      const statsRes = await fetch(`${API_URL}/api/stats`);
      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data);
      }
    } catch (err) {
      console.log("Stats fetch failed, using offline simulation.");
    }
  };

  // Search filter
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }
    if (destination && searchTerm === destination.name) {
      setSuggestions([]);
      return;
    }
    const filtered = locations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (loc.details && loc.details.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    setSuggestions(filtered.slice(0, 5));
  }, [searchTerm, locations, destination]);

  // Handle destination select
  const handleSelectDestination = (loc: LocationItem) => {
    setDestination(loc);
    setSearchTerm(loc.name);
    setSuggestions([]);
    calculatePath(selectedQR, loc.id);
  };

  // Run routing calculation
  const calculatePath = async (qrId: string, destId: string) => {
    setLoadingRoute(true);
    try {
      const res = await fetch(`${API_URL}/api/route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from_qr_id: qrId, to_location_id: destId }),
      });

      if (res.ok) {
        const routeData = await res.json();
        setRoute(routeData);
        setActiveStepIndex(0);
        fetchStats(); // Update stats
      } else {
        // Fallback calculation logic on client-side if API fails
        fallbackClientRoute(qrId, destId);
      }
    } catch (err) {
      fallbackClientRoute(qrId, destId);
    } finally {
      setLoadingRoute(false);
    }
  };

  // Simple client-side routing algorithm in case of API failure (updated for 2x2 layout)
  const fallbackClientRoute = (qrId: string, destId: string) => {
    let qrNode = qrCodes.find((q) => q.id === qrId);
    
    // Parse dynamic QR code: qr-BLOCK-FLOOR
    if (!qrNode && qrId.startsWith("qr-") && qrId.split("-").length === 3) {
      const parts = qrId.split("-");
      qrNode = {
        id: qrId,
        name: `${parts[1]} Blok Kat ${parts[2]} QR Noktası`,
        block: parts[1],
        floor: parseInt(parts[2]) || 0
      };
    }
    
    if (!qrNode) {
      qrNode = LOCAL_QR_CODES[0];
    }
    
    const loc = locations.find((l) => l.id === destId) || Object.values(LOCAL_DIRECTORY)[0];

    const steps: RouteStep[] = [];
    const path: PathCoordinate[] = [];

    path.push({ block: qrNode.block, floor: qrNode.floor });
    steps.push({
      instruction: `Başlangıç: ${qrNode.block} Blok ${qrNode.floor}. Katta bulunmaktasınız.`,
      block: qrNode.block,
      floor: qrNode.floor,
      type: "walk",
    });

    if (qrNode.block === loc.block) {
      if (qrNode.floor !== loc.floor) {
        const action = loc.floor > qrNode.floor ? "çıkın" : "inin";
        steps.push({
          instruction: `${qrNode.block} Blok asansör veya merdivenlerini kullanarak ${loc.floor}. kata ${action}.`,
          block: qrNode.block,
          floor: loc.floor,
          type: "elevator",
        });
        const dir = loc.floor > qrNode.floor ? 1 : -1;
        for (let f = qrNode.floor + dir; f !== loc.floor + dir; f += dir) {
          path.push({ block: qrNode.block, floor: f });
        }
      }
    } else {
      const CONNECTING_FLOORS = [0, 4, 5, 10];
      const bridgeFloor = CONNECTING_FLOORS.reduce((prev, curr) =>
        Math.abs(curr - qrNode.floor) < Math.abs(prev - qrNode.floor) ? curr : prev
      );

      if (qrNode.floor !== bridgeFloor) {
        const action = bridgeFloor > qrNode.floor ? "çıkın" : "inin";
        steps.push({
          instruction: `${qrNode.block} Blok asansörü ile ${bridgeFloor}. geçiş köprüsü katına ${action}.`,
          block: qrNode.block,
          floor: bridgeFloor,
          type: "elevator",
        });
        const dir = bridgeFloor > qrNode.floor ? 1 : -1;
        for (let f = qrNode.floor + dir; f !== bridgeFloor + dir; f += dir) {
          path.push({ block: qrNode.block, floor: f });
        }
      }

      // Horizontal routing on 2x2 grid: A(0,0), B(1,0), C(0,1), D(1,1)
      const BLOCK_COORDS: Record<string, {x: number, y: number}> = {
        "A": {x: 0, y: 0},
        "B": {x: 1, y: 0},
        "C": {x: 0, y: 1},
        "D": {x: 1, y: 1}
      };
      
      const getBlockByCoords = (x: number, y: number): string => {
        for (const [block, coords] of Object.entries(BLOCK_COORDS)) {
          if (coords.x === x && coords.y === y) return block;
        }
        return "A";
      };

      const cStart = BLOCK_COORDS[qrNode.block] || BLOCK_COORDS.A;
      const cEnd = BLOCK_COORDS[loc.block] || BLOCK_COORDS.A;
      
      let currentX = cStart.x;
      let currentY = cStart.y;
      const gridPathBlocks: string[] = [];

      // Move X
      if (currentX !== cEnd.x) {
        currentX = cEnd.x;
        gridPathBlocks.push(getBlockByCoords(currentX, currentY));
      }
      // Move Y
      if (currentY !== cEnd.y) {
        currentY = cEnd.y;
        gridPathBlocks.push(getBlockByCoords(currentX, currentY));
      }

      // Add to coordinate path
      for (const blockChar of gridPathBlocks) {
        path.push({ block: blockChar, floor: bridgeFloor });
      }

      let stepInstruction = "";
      if (gridPathBlocks.length === 2) {
        stepInstruction = `${bridgeFloor}. kat ortak geçiş alanını kullanarak sırasıyla ${qrNode.block} Blok -> ${gridPathBlocks[0]} Blok -> ${gridPathBlocks[1]} Blok koridorlarını takip ederek ${loc.block} Blok'a geçin.`;
      } else {
        stepInstruction = `${bridgeFloor}. kat ortak geçiş köprüsünü kullanarak ${qrNode.block} Blok'tan ${loc.block} Blok geçiş koridoruna ilerleyin.`;
      }

      steps.push({
        instruction: stepInstruction,
        block: loc.block,
        floor: bridgeFloor,
        type: "bridge",
      });

      if (bridgeFloor !== loc.floor) {
        const action = loc.floor > bridgeFloor ? "çıkın" : "inin";
        steps.push({
          instruction: `${loc.block} Blok asansörleri ile ${loc.floor}. kata ${action}.`,
          block: loc.block,
          floor: loc.floor,
          type: "elevator",
        });
        const dir = loc.floor > bridgeFloor ? 1 : -1;
        for (let f = bridgeFloor + dir; f !== loc.floor + dir; f += dir) {
          path.push({ block: loc.block, floor: f });
        }
      }
    }

    // Inside block destination arrival details
    const roomDetail = (loc as any).room;
    const corridorDetail = (loc as any).corridor;
    let arrivalInstruction = "";

    if (roomDetail && corridorDetail) {
      arrivalInstruction = `Hedefe ulaştınız: Asansörden çıktıktan sonra ${corridorDetail} yönüne dönün, ${roomDetail} tabelasını takip ederek '${loc.name}' birimine ulaşın.`;
    } else if (corridorDetail) {
      arrivalInstruction = `Hedefe ulaştınız: Asansörden çıktıktan sonra ${corridorDetail} yönüne dönüp '${loc.name}' birimine ulaşın.`;
    } else {
      arrivalInstruction = `Hedefinize ulaştınız: '${loc.name}' birimi katınızdadır.`;
    }

    steps.push({
      instruction: arrivalInstruction,
      block: loc.block,
      floor: loc.floor,
      type: "arrival",
    });

    setRoute({
      from_node: qrNode,
      to_location: loc,
      steps,
      path,
    });
    setActiveStepIndex(0);
  };

  // Helper: check if a specific floor/block is on the active path
  const getPathClass = (block: string, floor: number) => {
    if (!route) return "";

    // Highlight active navigation step
    const currentStep = route.steps[activeStepIndex];
    const isCurrentStep = currentStep && currentStep.block === block && currentStep.floor === floor;
    if (isCurrentStep) return "active-current-step";

    const isStart = route.from_node.block === block && route.from_node.floor === floor;
    const isEnd = route.to_location.block === block && route.to_location.floor === floor;
    if (isStart) return "active-start";
    if (isEnd) return "active-end";

    const inPath = route.path.some((p) => p.block === block && p.floor === floor);
    if (inPath) {
      const isBridge = [0, 4, 5, 10].includes(floor) && block !== route.from_node.block && block !== route.to_location.block;
      return isBridge ? "active-bridge" : "active-path";
    }
    return "";
  };


  // Helper: Find department details for 3D hover tooltips
  const getFloorInfo = (block: string, floor: number): LocationItem | null => {
    const floorLocations = locations.filter((l) => l.block === block && l.floor === floor);
    if (floorLocations.length === 0) return null;
    if (floorLocations.length === 1) return floorLocations[0];
    
    return {
      id: `composite-${block}-${floor}`,
      name: floorLocations.map(l => l.name).join(" ve "),
      block,
      floor,
      details: floorLocations.map(l => `${l.name} (${l.corridor || "Merkez Hol"})`).join(", "),
      subLocations: floorLocations
    };
  };

  // Helper: Render floor content with support for multiple clinics aligned by corridor
  const renderFloorContent = (floorLocations: LocationItem[], block: string, floor: number) => {
    if (floorLocations.length === 0) return null;
    
    // Check if there is a clinic that spans the entire floor
    const hasTümKat = floorLocations.some(l => l.corridor === "Tüm Kat");
    
    if (hasTümKat) {
      // Render single spanned box
      const mainClinic = floorLocations[0];
      const ledClass = "led-center";
      
      const handleFloorClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (dragAccumulated.current > 7) return;
        setSelectedMapFloor(mainClinic);
      };

      const handleFloorMouseEnter = () => {
        if (isDragging) return;
        setHoveredLocation(mainClinic);
      };

      return (
        <div
          className="room-compartment occupied-center"
          onMouseEnter={handleFloorMouseEnter}
          onClick={handleFloorClick}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            height: "100%",
            width: "100%",
            padding: "0 6px"
          }}
        >
          <span className={`corridor-led ${ledClass}`} />
          <span style={{
            fontSize: "0.52rem",
            fontWeight: 700,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            color: "var(--foreground)"
          }}>
            {getShortName(mainClinic.name)}
          </span>
        </div>
      );
    }

    // Otherwise, split the floor into 3 room compartments side by side representing corridors: Left, Center, Right
    const leftUnits = floorLocations.filter(l => l.corridor === "Sol Koridor");
    const rightUnits = floorLocations.filter(l => l.corridor === "Sağ Koridor");
    const centerUnits = floorLocations.filter(l => l.corridor === "Merkez Hol" || !l.corridor);

    const renderRoomCompartment = (
      roomType: "left" | "center" | "right",
      units: LocationItem[]
    ) => {
      const isOccupied = units.length > 0;
      
      // Group multiple clinics on the same corridor into a sub-composite
      const clinicNode: LocationItem | undefined = isOccupied 
        ? (units.length === 1 ? units[0] : {
            id: `composite-${block}-${floor}-${roomType}`,
            name: units.map(u => u.name).join(" ve "),
            block,
            floor,
            details: units.map(u => `${u.name} (${u.room || "Oda"})`).join(", "),
            corridor: roomType === "left" ? "Sol Koridor" : roomType === "right" ? "Sağ Koridor" : "Merkez Hol",
            subLocations: units
          })
        : undefined;

      const roomLabel = isOccupied 
        ? units.map(u => getRoomCode(u.name)).join("/")
        : roomType === "left" 
        ? "O1" 
        : roomType === "center" 
        ? "Lobi" 
        : "O2";

      const ledClass = roomType === "left" ? "led-left" : roomType === "right" ? "led-right" : "led-center";
      const occupationClass = isOccupied 
        ? `occupied-${roomType}` 
        : "empty-room";

      const handleRoomClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (dragAccumulated.current > 7) return;
        const node = clinicNode ? clinicNode : {
          id: `empty-${block}-${floor}-${roomType}`,
          name: roomType === "center" ? "Asansör Holü / Lobi" : "Hasta Odası / Klinik Dışı Alan",
          block,
          floor,
          details: roomType === "center" ? "Kat geçiş lobi alanı." : "Hasta yatan servis odası.",
          corridor: roomType === "left" ? "Sol Koridor" : roomType === "right" ? "Sağ Koridor" : "Merkez Hol"
        };
        setSelectedMapFloor(node);
      };

      const handleRoomMouseEnter = () => {
        if (isDragging) return;
        const node = clinicNode ? clinicNode : {
          id: `empty-${block}-${floor}-${roomType}`,
          name: roomType === "center" ? "Asansör Holü / Lobi" : "Hasta Odası / Klinik Dışı Alan",
          block,
          floor,
          details: roomType === "center" ? "Kat geçiş lobi alanı." : "Hasta yatan servis odası.",
          corridor: roomType === "left" ? "Sol Koridor" : roomType === "right" ? "Sağ Koridor" : "Merkez Hol"
        };
        setHoveredLocation(node);
      };

      return (
        <div
          className={`room-compartment ${occupationClass}`}
          onMouseEnter={handleRoomMouseEnter}
          onClick={handleRoomClick}
          style={{
            flex: 1,
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            overflow: "hidden"
          }}
        >
          {isOccupied && <span className={`corridor-led ${ledClass}`} style={{ width: "4px", height: "4px" }} />}
          <span style={{
            fontSize: "0.45rem",
            fontWeight: 700,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis"
          }}>
            {roomLabel}
          </span>
        </div>
      );
    };

    return (
      <div className="floor-compartments" style={{ display: "flex", width: "100%", height: "100%" }}>
        {renderRoomCompartment("left", leftUnits)}
        {renderRoomCompartment("center", centerUnits)}
        {renderRoomCompartment("right", rightUnits)}
      </div>
    );
  };

  // Clear current route
  const handleClearRoute = () => {
    setRoute(null);
    setDestination(null);
    setSearchTerm("");
  };

  // Helper: Get visual highlighting state for each corridor zone in 2D Floor Plan
  const getZoneClass = (block: string, floor: number, corridor: string) => {
    if (!route) return "";
    
    const isStartNode = route.from_node.block === block && route.from_node.floor === floor;
    if (isStartNode) {
      const startLoc = locations.find(l => l.block === block && l.floor === floor && l.corridor === corridor);
      if (startLoc) return "zone-start";
      if (corridor === "Merkez Hol") return "zone-start";
    }
    
    const isEndNode = route.to_location.block === block && route.to_location.floor === floor;
    if (isEndNode) {
      if (route.to_location.corridor === corridor || route.to_location.corridor === "Tüm Kat") {
        return "zone-end";
      }
    }
    
    const onPath = route.path.some(p => p.block === block && p.floor === floor);
    if (onPath) {
      if ([0, 4, 5, 10].includes(floor) && corridor === "Merkez Hol") {
        return "zone-bridge";
      }
      const isVerticalPath = locations.some(l => l.block === block && l.floor === floor && l.corridor === corridor);
      if (isVerticalPath) return "zone-path";
      if (corridor === "Merkez Hol") return "zone-path";
    }
    return "";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {/* Header */}
      <header className="header">
        <div className="logo-section">
          <div className="logo-icon">🗺️</div>
          <div className="title-container">
            <h1>Ankara Tıp İç Mekan Navigasyon Sistemi</h1>
            <p>Konum Servissiz Akıllı Yönlendirme</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button 
            className={`btn btn-secondary ${isAdminOpen ? "active" : ""}`} 
            style={{ width: "auto", padding: "0.5rem 1rem", border: isAdminOpen ? "1px solid var(--accent)" : "" }}
            onClick={() => setIsAdminOpen(!isAdminOpen)}
          >
            ⚙️ Yönetim Paneli
          </button>
          <button 
            className={`btn btn-secondary ${viewMode === "3d" ? "active" : ""}`} 
            style={{ width: "auto", padding: "0.5rem 1rem", border: viewMode === "3d" ? "1px solid var(--primary)" : "" }}
            onClick={() => setViewMode("3d")}
          >
            📦 3D Görünüm
          </button>
          <button 
            className={`btn btn-secondary ${viewMode === "2d" ? "active" : ""}`} 
            style={{ width: "auto", padding: "0.5rem 1rem", border: viewMode === "2d" ? "1px solid var(--primary)" : "" }}
            onClick={() => setViewMode("2d")}
          >
            📋 2D Şema
          </button>
          <button 
            className="btn btn-secondary" 
            style={{ width: "auto", padding: "0.5rem 1rem" }}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={theme === "dark" ? "Aydınlık Tema" : "Karanlık Tema"}
          >
            {theme === "dark" ? "☀️ Aydınlık" : "🌙 Karanlık"}
          </button>
        </div>
      </header>

      {/* Full Screen Visual Map Section (Edge-to-Edge) */}
      <div style={{ position: "relative", width: "100%", height: "720px", overflow: "hidden", borderBottom: "1px solid var(--glass-border)" }}>
        <div className="map-canvas-container" style={{ borderRadius: 0, border: "none", height: "100%", width: "100%" }}>
              {/* Tilt and Rotate controls for 3D View */}
              {viewMode === "3d" && (
                <div className="map-control-overlay">
                  <button className="map-btn" title="Sola Döndür" onClick={() => setMapRotation(r => r - 15)}>🔄</button>
                  <button className="map-btn" title="Sağa Döndür" onClick={() => setMapRotation(r => r + 15)}>🔁</button>
                  <button className="map-btn" title="Yukarı Eğim" onClick={() => setMapTilt(t => Math.min(85, t + 5))}>🔼</button>
                  <button className="map-btn" title="Aşağı Eğim" onClick={() => setMapTilt(t => Math.max(10, t - 5))}>🔽</button>
                </div>
              )}

              {/* Floating Search Button */}
              {!isSearchOpen && (
                <button
                  className="btn btn-primary"
                  onClick={() => setIsSearchOpen(true)}
                  style={{
                    position: "absolute",
                    top: "1rem",
                    left: "1rem",
                    width: "auto",
                    zIndex: 30,
                    boxShadow: "0 4px 20px rgba(56, 189, 248, 0.4)",
                    borderRadius: "30px",
                    padding: "0.6rem 1.25rem",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    gap: "0.4rem",
                    background: "linear-gradient(135deg, var(--primary), var(--accent))",
                    border: "none"
                  }}
                >
                  🔍 Yol Tarifi / Arama Yap
                </button>
              )}

              {/* Floating Search Dialog Panel Overlay */}
              {isSearchOpen && (
                <div className="floating-nav-panel search-dialog" style={{ zIndex: 40, width: "380px", position: "absolute", top: "1rem", left: "1rem", maxHeight: "calc(100% - 2rem)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--card-border)", paddingBottom: "0.5rem" }}>
                    <h3 className="card-title" style={{ margin: 0, border: "none", padding: 0, fontSize: "1rem" }}>
                      🗺️ Yol Tarifi Bul
                    </h3>
                    <button 
                      onClick={() => setIsSearchOpen(false)} 
                      style={{ background: "none", border: "none", color: "var(--secondary)", cursor: "pointer", fontSize: "1.2rem" }}
                    >
                      ×
                    </button>
                  </div>
                  
                  {/* Start Location Input */}
                  <div className="form-group" style={{ position: "relative", marginBottom: "0.5rem" }}>
                    <label className="form-label" style={{ fontSize: "0.72rem" }}>🟢 Başlangıç Noktası (Neredesiniz?)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Bulunduğunuz poliklinik veya oda..."
                      value={startSearchTerm}
                      onChange={(e) => setStartSearchTerm(e.target.value)}
                      style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
                    />
                    {startSuggestions.length > 0 && (
                      <div className="suggestions-box">
                        {startSuggestions.map((loc) => (
                          <div
                            key={loc.id}
                            className="suggestion-item"
                            onClick={() => {
                              setSelectedQR(loc.id);
                              setStartSearchTerm(loc.name);
                              setStartSuggestions([]);
                              if (destination) {
                                calculatePath(loc.id, destination.id);
                              }
                            }}
                          >
                            <div>
                              <strong>{loc.name}</strong>
                              <div style={{ fontSize: "0.65rem", color: "var(--secondary)" }}>
                                {loc.block} Blok | Kat {loc.floor}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Swap Button */}
                  {destination && (
                    <div style={{ display: "flex", justifyContent: "center", margin: "-0.25rem 0" }}>
                      <button
                        className="map-btn"
                        title="Yönleri Değiştir"
                        onClick={handleSwapLocations}
                        style={{ width: "30px", height: "30px", fontSize: "0.9rem", borderRadius: "50%", padding: 0 }}
                      >
                        ⇅
                      </button>
                    </div>
                  )}

                  {/* Destination Input */}
                  <div className="form-group" style={{ position: "relative", marginBottom: "0.5rem" }}>
                    <label className="form-label" style={{ fontSize: "0.72rem" }}>🔴 Hedef Noktası (Nereye Gideceksiniz?)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Gitmek istediğiniz poliklinik veya oda..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
                    />
                    {suggestions.length > 0 && (
                      <div className="suggestions-box">
                        {suggestions.map((loc) => (
                          <div
                            key={loc.id}
                            className="suggestion-item"
                            onClick={() => handleSelectDestination(loc)}
                          >
                            <div>
                              <strong>{loc.name}</strong>
                              <div style={{ fontSize: "0.65rem", color: "var(--secondary)" }}>
                                {loc.block} Blok | Kat {loc.floor}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => setIsSearchOpen(false)}
                      style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem" }}
                    >
                      Vazgeç
                    </button>
                    <button 
                      className="btn btn-primary"
                      disabled={!selectedQR || !destination}
                      onClick={() => {
                        setIsSearchOpen(false);
                        if (selectedQR && destination) {
                          calculatePath(selectedQR, destination.id);
                        }
                      }}
                      style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem" }}
                    >
                      🚀 Başlat
                    </button>
                  </div>
                </div>
              )}

              {/* Floating Admin Panel Overlay */}
              {isAdminOpen && (
                <div 
                  className="floating-nav-panel admin-dialog" 
                  style={{ 
                    zIndex: 45, 
                    width: "420px", 
                    position: "absolute", 
                    top: "1rem", 
                    right: "1rem", 
                    maxHeight: "calc(100% - 2rem)", 
                    overflowY: "auto", 
                    display: "flex", 
                    flexDirection: "column", 
                    gap: "0.75rem",
                    border: "1.5px solid var(--accent)",
                    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)"
                  }}
                >
                  {/* Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--card-border)", paddingBottom: "0.5rem" }}>
                    <h3 className="card-title" style={{ margin: 0, border: "none", padding: 0, fontSize: "1rem", color: "var(--accent)" }}>
                      ⚙️ Yönetim Paneli (Mock DB)
                    </h3>
                    <button 
                      onClick={() => {
                        setIsAdminOpen(false);
                        setEditingLocation(null);
                        setEditingQR(null);
                      }} 
                      style={{ background: "none", border: "none", color: "var(--secondary)", cursor: "pointer", fontSize: "1.2rem", fontWeight: 700 }}
                    >
                      ×
                    </button>
                  </div>

                  {/* Tabs */}
                  {!editingLocation && !editingQR && (
                    <div style={{ display: "flex", background: "rgba(0,0,0,0.2)", borderRadius: "8px", padding: "0.25rem" }}>
                      <button
                        onClick={() => setAdminTab("directory")}
                        style={{
                          flex: 1,
                          background: adminTab === "directory" ? "var(--accent)" : "none",
                          border: "none",
                          color: adminTab === "directory" ? "#fff" : "var(--secondary)",
                          padding: "0.4rem",
                          borderRadius: "6px",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "var(--transition)"
                        }}
                      >
                        📂 Birimler
                      </button>
                      <button
                        onClick={() => setAdminTab("qrcodes")}
                        style={{
                          flex: 1,
                          background: adminTab === "qrcodes" ? "var(--accent)" : "none",
                          border: "none",
                          color: adminTab === "qrcodes" ? "#fff" : "var(--secondary)",
                          padding: "0.4rem",
                          borderRadius: "6px",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "var(--transition)"
                        }}
                      >
                        📍 QR Kodları
                      </button>
                    </div>
                  )}

                  {/* Edit/Add Forms */}
                  {editingLocation && (
                    <form onSubmit={handleSaveLocation} style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      <h4 style={{ margin: "0 0 0.25rem 0", fontSize: "0.85rem", color: "var(--accent)" }}>
                        {editingLocation.id ? "✏️ Birimi Düzenle" : "➕ Yeni Birim Ekle"}
                      </h4>
                      
                      <div className="form-group" style={{ marginBottom: "0.25rem" }}>
                        <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Birim Adı *</label>
                        <input
                          type="text"
                          required
                          className="form-control"
                          value={editingLocation.name || ""}
                          onChange={(e) => setEditingLocation({ ...editingLocation, name: e.target.value })}
                          style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                        />
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <div className="form-group" style={{ flex: 1, marginBottom: "0.25rem" }}>
                          <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Blok *</label>
                          <select
                            className="form-control"
                            value={editingLocation.block || "A"}
                            onChange={(e) => setEditingLocation({ ...editingLocation, block: e.target.value })}
                            style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                          >
                            <option value="A">A Blok</option>
                            <option value="B">B Blok</option>
                            <option value="C">C Blok</option>
                            <option value="D">D Blok</option>
                          </select>
                        </div>
                        <div className="form-group" style={{ flex: 1, marginBottom: "0.25rem" }}>
                          <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Kat (0-16) *</label>
                          <input
                            type="number"
                            required
                            min="0"
                            max="16"
                            className="form-control"
                            value={editingLocation.floor !== undefined ? editingLocation.floor : ""}
                            onChange={(e) => setEditingLocation({ ...editingLocation, floor: parseInt(e.target.value) || 0 })}
                            style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <div className="form-group" style={{ flex: 1, marginBottom: "0.25rem" }}>
                          <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Koridor</label>
                          <input
                            type="text"
                            placeholder="Sol Koridor, Sağ Koridor..."
                            className="form-control"
                            value={editingLocation.corridor || ""}
                            onChange={(e) => setEditingLocation({ ...editingLocation, corridor: e.target.value })}
                            style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                          />
                        </div>
                        <div className="form-group" style={{ flex: 1, marginBottom: "0.25rem" }}>
                          <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Oda / Detay</label>
                          <input
                            type="text"
                            placeholder="Oda 1205, Salon A..."
                            className="form-control"
                            value={editingLocation.room || ""}
                            onChange={(e) => setEditingLocation({ ...editingLocation, room: e.target.value })}
                            style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: "0.25rem" }}>
                        <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Açıklama (Tarif)</label>
                        <input
                          type="text"
                          placeholder="Merkez hol yanı..."
                          className="form-control"
                          value={editingLocation.details || ""}
                          onChange={(e) => setEditingLocation({ ...editingLocation, details: e.target.value || null })}
                          style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: "0.25rem" }}>
                        <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Birim Kimliği (ID)</label>
                        <input
                          type="text"
                          placeholder="Boş bırakırsanız otomatik oluşturulur"
                          className="form-control"
                          disabled={!!editingLocation.id}
                          value={editingLocation.id || ""}
                          onChange={(e) => setEditingLocation({ ...editingLocation, id: e.target.value })}
                          style={{ fontSize: "0.8rem", padding: "0.4rem", opacity: editingLocation.id ? 0.6 : 1 }}
                        />
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={() => setEditingLocation(null)}
                          style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem" }}
                        >
                          İptal
                        </button>
                        <button 
                          type="submit" 
                          className="btn btn-primary"
                          style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem", background: "var(--accent)", border: "none" }}
                        >
                          Kaydet
                        </button>
                      </div>
                    </form>
                  )}

                  {editingQR && (
                    <form onSubmit={handleSaveQR} style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      <h4 style={{ margin: "0 0 0.25rem 0", fontSize: "0.85rem", color: "var(--accent)" }}>
                        {editingQR.id ? "✏️ QR Kodunu Düzenle" : "➕ Yeni QR Ekle"}
                      </h4>

                      <div className="form-group" style={{ marginBottom: "0.25rem" }}>
                        <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>QR Kod Kimliği (ID) *</label>
                        <input
                          type="text"
                          required
                          disabled={!!editingQR.id} 
                          placeholder="qr-birim-a02"
                          className="form-control"
                          value={editingQR.id || ""}
                          onChange={(e) => setEditingQR({ ...editingQR, id: e.target.value })}
                          style={{ fontSize: "0.8rem", padding: "0.4rem", opacity: editingQR.id ? 0.6 : 1 }}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: "0.25rem" }}>
                        <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Açıklama / Tanım *</label>
                        <input
                          type="text"
                          required
                          placeholder="A Blok Kat 2 Koridor QR"
                          className="form-control"
                          value={editingQR.name || ""}
                          onChange={(e) => setEditingQR({ ...editingQR, name: e.target.value })}
                          style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                        />
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <div className="form-group" style={{ flex: 1, marginBottom: "0.25rem" }}>
                          <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Blok *</label>
                          <select
                            className="form-control"
                            value={editingQR.block || "A"}
                            onChange={(e) => setEditingQR({ ...editingQR, block: e.target.value })}
                            style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                          >
                            <option value="A">A Blok</option>
                            <option value="B">B Blok</option>
                            <option value="C">C Blok</option>
                            <option value="D">D Blok</option>
                          </select>
                        </div>
                        <div className="form-group" style={{ flex: 1, marginBottom: "0.25rem" }}>
                          <label className="form-label" style={{ fontSize: "0.7rem", marginBottom: "0.15rem" }}>Kat (0-16) *</label>
                          <input
                            type="number"
                            required
                            min="0"
                            max="16"
                            className="form-control"
                            value={editingQR.floor !== undefined ? editingQR.floor : ""}
                            onChange={(e) => setEditingQR({ ...editingQR, floor: parseInt(e.target.value) || 0 })}
                            style={{ fontSize: "0.8rem", padding: "0.4rem" }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={() => setEditingQR(null)}
                          style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem" }}
                        >
                          İptal
                        </button>
                        <button 
                          type="submit" 
                          className="btn btn-primary"
                          style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem", background: "var(--accent)", border: "none" }}
                        >
                          Kaydet
                        </button>
                      </div>
                    </form>
                  )}

                  {/* List View */}
                  {!editingLocation && !editingQR && (
                    <>
                      {/* Search Filter & Add Button */}
                      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                        <input
                          type="text"
                          placeholder={adminTab === "directory" ? "Birim ara..." : "QR ara..."}
                          className="form-control"
                          value={adminSearchTerm}
                          onChange={(e) => setAdminSearchTerm(e.target.value)}
                          style={{ fontSize: "0.8rem", padding: "0.4rem", flex: 1 }}
                        />
                        <button
                          onClick={() => {
                            if (adminTab === "directory") {
                              setEditingLocation({ block: "A", floor: 0 });
                            } else {
                              setEditingQR({ block: "A", floor: 0 });
                            }
                          }}
                          className="btn btn-primary"
                          style={{
                            width: "auto",
                            padding: "0.45rem 0.8rem",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            background: "var(--accent)",
                            border: "none",
                            borderRadius: "8px",
                            whiteSpace: "nowrap"
                          }}
                        >
                          ➕ Ekle
                        </button>
                      </div>

                      {/* Items Scroll List */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", overflowY: "auto", maxHeight: "350px", paddingRight: "0.2rem" }}>
                        {adminTab === "directory" ? (
                          locations
                            .filter(loc => 
                              loc.name.toLowerCase().includes(adminSearchTerm.toLowerCase()) || 
                              loc.id.toLowerCase().includes(adminSearchTerm.toLowerCase())
                            )
                            .map(loc => (
                              <div key={loc.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem", background: "rgba(255,255,255,0.04)", borderRadius: "8px", border: "1px solid var(--card-border)" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem", maxWidth: "70%" }}>
                                  <strong style={{ fontSize: "0.8rem", color: "var(--foreground)" }}>{loc.name}</strong>
                                  <span style={{ fontSize: "0.65rem", color: "var(--secondary)" }}>
                                    {loc.block} Blok | Kat {loc.floor} {loc.room ? `| ${loc.room}` : ""} {loc.corridor ? `| ${loc.corridor}` : ""}
                                  </span>
                                </div>
                                <div style={{ display: "flex", gap: "0.3rem" }}>
                                  <button
                                    onClick={() => setEditingLocation(loc)}
                                    title="Düzenle"
                                    style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: "0.85rem", padding: "0.2rem" }}
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => handleDeleteLocation(loc.id)}
                                    title="Sil"
                                    style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "0.85rem", padding: "0.2rem" }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            ))
                        ) : (
                          qrCodes
                            .filter(qr => 
                              qr.name.toLowerCase().includes(adminSearchTerm.toLowerCase()) || 
                              qr.id.toLowerCase().includes(adminSearchTerm.toLowerCase())
                            )
                            .map(qr => (
                              <div key={qr.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem", background: "rgba(255,255,255,0.04)", borderRadius: "8px", border: "1px solid var(--card-border)" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem", maxWidth: "70%" }}>
                                  <strong style={{ fontSize: "0.8rem", color: "var(--foreground)" }}>{qr.name}</strong>
                                  <span style={{ fontSize: "0.65rem", color: "var(--secondary)" }}>
                                    ID: {qr.id} | {qr.block} Blok | Kat {qr.floor}
                                  </span>
                                </div>
                                <div style={{ display: "flex", gap: "0.3rem" }}>
                                  <button
                                    onClick={() => setEditingQR(qr)}
                                    title="Düzenle"
                                    style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: "0.85rem", padding: "0.2rem" }}
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => handleDeleteQR(qr.id)}
                                    title="Sil"
                                    style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "0.85rem", padding: "0.2rem" }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Floating Step-by-Step Navigation Guide Card */}
              {route && !isSearchOpen && (
                <div 
                  className="floating-nav-panel" 
                  style={{
                    position: "absolute",
                    top: "1rem",
                    left: "1rem",
                    width: "380px",
                    border: "1.5px solid var(--primary)",
                    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                    maxHeight: "calc(100% - 2rem)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase" }}>
                      🏁 Rota: Adım {activeStepIndex + 1} / {route.steps.length}
                    </span>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      <button
                        title="Rotayı Düzenle"
                        onClick={() => setIsSearchOpen(true)}
                        style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, padding: 0 }}
                      >
                        ✏️ Düzenle
                      </button>
                      <button 
                        onClick={handleClearRoute} 
                        style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "1.1rem", padding: "0 0.25rem", fontWeight: 600 }}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Başlangıç / Hedef Görsel Özet */}
                  <div style={{ 
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "0.8rem", 
                    borderBottom: "1px solid var(--card-border)", 
                    paddingBottom: "0.5rem",
                    gap: "0.5rem"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <span style={{ color: "var(--accent)", fontSize: "0.9rem" }}>🟢</span>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.6rem", color: "var(--secondary)", textTransform: "uppercase", fontWeight: 700 }}>BAŞLANGIÇ</span>
                        <strong style={{ color: "var(--foreground)", fontSize: "0.78rem" }}>
                          {route.from_node.block} Blok, Kat {route.from_node.floor}
                        </strong>
                      </div>
                    </div>
                    <span style={{ color: "var(--secondary)", opacity: 0.5, fontSize: "1rem" }}>➔</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <span style={{ color: "var(--danger)", fontSize: "0.9rem" }}>🔴</span>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.6rem", color: "var(--secondary)", textTransform: "uppercase", fontWeight: 700 }}>HEDEF</span>
                        <strong style={{ color: "var(--foreground)", fontSize: "0.78rem" }}>
                          {route.to_location.block} Blok, Kat {route.to_location.floor}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Rota Adımları Yatay Akış Zinciri */}
                  <div style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center", 
                    gap: "0.3rem",
                    padding: "0.4rem 0.25rem",
                    background: "rgba(0,0,0,0.15)",
                    borderRadius: "6px",
                    overflowX: "auto"
                  }}>
                    {route.steps.map((step, idx) => {
                      const isCurrent = idx === activeStepIndex;
                      const icon = step.type === "elevator" ? "🛗" : 
                                   step.type === "bridge" ? "🌉" : 
                                   step.type === "arrival" ? "🏁" : "🚶";
                      return (
                        <React.Fragment key={idx}>
                          {idx > 0 && (
                            <span style={{ fontSize: "0.6rem", color: "var(--secondary)", opacity: 0.5 }}>➔</span>
                          )}
                          <button
                            onClick={() => {
                              setActiveStepIndex(idx);
                              setInspectedFloor(step.floor);
                            }}
                            title={`Adım ${idx + 1}`}
                            style={{
                              background: isCurrent ? "var(--primary)" : "var(--glass-bg)",
                              border: isCurrent ? "1.5px solid var(--primary-hover)" : "1px solid var(--card-border)",
                              borderRadius: "8px",
                              width: "34px",
                              height: "34px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                              fontSize: "1.1rem",
                              transition: "all 0.2s ease",
                              boxShadow: isCurrent ? "0 0 12px var(--primary-glow)" : "none",
                              flexShrink: 0
                            }}
                          >
                            {icon}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Active Step Graphic Content */}
                  {(() => {
                    const step = route.steps[activeStepIndex];
                    if (!step) return null;
                    
                    const prevStep = activeStepIndex > 0 ? route.steps[activeStepIndex - 1] : null;
                    const prevFloor = prevStep ? prevStep.floor : route.from_node.floor;
                    const prevBlock = prevStep ? prevStep.block : route.from_node.block;
                    
                    return (
                      <div style={{ 
                        display: "flex", 
                        flexDirection: "column",
                        gap: "0.6rem", 
                        padding: "0.75rem", 
                        background: "var(--glass-bg)", 
                        border: "1px solid var(--card-border)",
                        borderRadius: "8px",
                        alignItems: "center",
                        position: "relative"
                      }}>
                        {/* Step Type Visual Badge */}
                        <div style={{ 
                          position: "absolute", 
                          top: "0.4rem", 
                          left: "0.5rem", 
                          fontSize: "0.6rem", 
                          fontWeight: 700, 
                          color: "var(--secondary)", 
                          textTransform: "uppercase" 
                        }}>
                          {step.type === "elevator" ? "🛗 DİKEY ASANSÖR" : 
                           step.type === "bridge" ? "🌉 GEÇİŞ KÖPRÜSÜ" : 
                           step.type === "arrival" ? "🏁 HEDEFE ULAŞILDI" : "🚶 KORİDOR YÜRÜYÜŞÜ"}
                        </div>

                        {/* Step Number Badge */}
                        <div style={{ 
                          position: "absolute", 
                          top: "0.4rem", 
                          right: "0.5rem", 
                          fontSize: "0.6rem", 
                          fontWeight: 700, 
                          background: "var(--card-border)", 
                          padding: "0.1rem 0.3rem", 
                          borderRadius: "4px",
                          color: "var(--muted)" 
                        }}>
                          Adım {activeStepIndex + 1}/{route.steps.length}
                        </div>

                        {/* Large Action Graphic */}
                        <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", width: "100%" }}>
                          {step.type === "elevator" && (
                            <>
                              <div style={{ fontSize: "2.4rem", filter: "drop-shadow(0 0 8px var(--primary-glow))" }}>🛗</div>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "1.2rem", fontWeight: 800 }}>
                                <span style={{ color: "var(--secondary)" }}>{prevFloor}. Kat</span>
                                <span style={{ color: step.floor > prevFloor ? "var(--success)" : "var(--primary)", fontSize: "1.1rem" }}>
                                  {step.floor > prevFloor ? "▲ YUKARI" : "▼ AŞAĞI"}
                                </span>
                                <span style={{ color: "var(--foreground)" }}>{step.floor}. Kat</span>
                              </div>
                              <div style={{ fontSize: "0.7rem", color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>
                                {step.block} Blok Asansörünü Kullanın
                              </div>
                            </>
                          )}

                          {step.type === "bridge" && (
                            <>
                              <div style={{ fontSize: "2.4rem", filter: "drop-shadow(0 0 8px var(--accent-glow))" }}>🌉</div>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "1.2rem", fontWeight: 800 }}>
                                <span style={{ color: "var(--primary)" }}>{prevBlock} Blok</span>
                                <span style={{ color: "var(--warning)" }}>➔</span>
                                <span style={{ color: "var(--accent)" }}>{step.block} Blok</span>
                              </div>
                              <div style={{ fontSize: "0.7rem", color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>
                                {step.floor}. Katta Bloklar Arası Köprü Geçişi
                              </div>
                            </>
                          )}

                          {step.type === "arrival" && (
                            <>
                              <div style={{ fontSize: "2.6rem", filter: "drop-shadow(0 0 8px rgba(52, 211, 153, 0.4))" }}>🏁</div>
                              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--success)", textAlign: "center" }}>
                                {step.block} Blok, Kat {step.floor}
                              </div>
                              <div style={{ fontSize: "0.7rem", color: "var(--secondary)", textTransform: "uppercase", fontWeight: 700 }}>
                                {route.to_location.name}
                              </div>
                            </>
                          )}

                          {step.type !== "elevator" && step.type !== "bridge" && step.type !== "arrival" && (
                            <>
                              <div style={{ fontSize: "2.4rem" }}>🚶</div>
                              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--foreground)" }}>
                                {step.block} Blok, Kat {step.floor}
                              </div>
                              <div style={{ fontSize: "0.7rem", color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>
                                Koridor Boyunca İlerleyin
                              </div>
                            </>
                          )}
                        </div>

                        {/* Minor text instruction below the graphic */}
                        <p style={{ 
                          fontSize: "0.72rem", 
                          color: "var(--secondary)", 
                          margin: "0.25rem 0 0 0", 
                          lineHeight: 1.35, 
                          fontWeight: 500,
                          textAlign: "center",
                          borderTop: "1px dashed rgba(255, 255, 255, 0.05)",
                          paddingTop: "0.4rem",
                          width: "100%"
                        }}>
                          {step.instruction}
                        </p>
                      </div>
                    );
                  })()}

                  {/* Navigation Steps Progress bar */}
                  <div style={{ width: "100%", height: "4px", background: "rgba(255, 255, 255, 0.1)", borderRadius: "2px", overflow: "hidden" }}>
                    <div style={{ 
                      width: `${((activeStepIndex + 1) / route.steps.length) * 100}%`, 
                      height: "100%", 
                      background: "linear-gradient(to right, var(--primary), var(--accent))",
                      transition: "width 0.3s ease" 
                    }} />
                  </div>

                  {/* Back / Next buttons */}
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      className="btn btn-secondary"
                      onClick={handlePrevStep}
                      disabled={activeStepIndex === 0}
                      style={{ flex: 1, padding: "0.4rem", fontSize: "0.75rem", height: "32px" }}
                    >
                      ◀ Geri
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={activeStepIndex === route.steps.length - 1 ? handleClearRoute : handleNextStep}
                      style={{ 
                        flex: 1, 
                        padding: "0.4rem", 
                        fontSize: "0.75rem", 
                        height: "32px",
                        background: activeStepIndex === route.steps.length - 1 ? "var(--success)" : undefined 
                      }}
                    >
                      {activeStepIndex === route.steps.length - 1 ? "Tamamla 🎉" : "İleri ▶"}
                    </button>
                  </div>

                  {/* Collapsible Timeline Stepper */}
                  <div style={{ borderTop: "1px solid var(--card-border)", paddingTop: "0.5rem", marginTop: "0.25rem" }}>
                    <button
                      onClick={() => setShowRouteSummary(!showRouteSummary)}
                      style={{
                        background: "none",
                        border: "none",
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        color: "var(--primary)",
                        cursor: "pointer",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        padding: "0.25rem 0"
                      }}
                    >
                      <span>📋 Tüm Yol Tarifi Adımları ({route.steps.length} Adım)</span>
                      <span>{showRouteSummary ? "🔽 Gizle" : "▶ Göster"}</span>
                    </button>

                    {showRouteSummary && (
                      <div style={{ 
                        display: "flex", 
                        flexDirection: "column", 
                        gap: "0.4rem", 
                        marginTop: "0.5rem",
                        maxHeight: "180px",
                        overflowY: "auto",
                        paddingRight: "0.25rem",
                        paddingTop: "0.25rem"
                      }}>
                        {route.steps.map((step, idx) => {
                          const isCurrent = idx === activeStepIndex;
                          return (
                            <div
                              key={idx}
                              onClick={() => {
                                setActiveStepIndex(idx);
                                setInspectedFloor(step.floor);
                              }}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.4rem",
                                padding: "0.4rem 0.5rem",
                                borderRadius: "6px",
                                background: isCurrent ? "var(--primary-glow)" : "var(--glass-bg)",
                                borderLeft: isCurrent ? "3px solid var(--primary)" : "3px solid transparent",
                                border: isCurrent ? "1px solid rgba(56, 189, 248, 0.25)" : "1px solid rgba(255, 255, 255, 0.02)",
                                cursor: "pointer",
                                transition: "all 0.2s ease"
                              }}
                              title="Bu adıma gitmek için tıklayın"
                            >
                              <span style={{ fontSize: "1rem", flexShrink: 0 }}>
                                {step.type === "elevator" ? "🛗" : 
                                 step.type === "bridge" ? "🌉" : 
                                 step.type === "arrival" ? "🏁" : "🚶"}
                              </span>
                              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                                <span style={{ 
                                  fontSize: "0.75rem", 
                                  color: isCurrent ? "var(--foreground)" : "var(--secondary)", 
                                  fontWeight: isCurrent ? 700 : 500,
                                  lineHeight: 1.3
                                }}>
                                  {step.instruction}
                                </span>
                                <span style={{ fontSize: "0.6rem", color: "var(--muted)", marginTop: "0.1rem" }}>
                                  {step.block} Blok | Kat {step.floor}
                                </span>
                              </div>
                              {isCurrent && (
                                <span style={{ fontSize: "0.6rem", color: "var(--primary)", fontWeight: 700 }}>Aktif</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Floating Interactive Floor Action Card inside the map container */}
              {selectedMapFloor && (
                <div 
                  className="card floating-action-card" 
                  style={{ 
                    border: "1px solid var(--accent)", 
                    background: "var(--card-bg)",
                    backdropFilter: "blur(12px)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <h3 className="card-title" style={{ margin: 0, border: "none", padding: 0, fontSize: "0.95rem" }}>
                      📍 Seçilen: {selectedMapFloor.block} Blok, Kat {selectedMapFloor.floor}
                    </h3>
                    <button 
                      onClick={() => setSelectedMapFloor(null)} 
                      style={{ background: "none", border: "none", color: "var(--secondary)", cursor: "pointer", fontSize: "1.1rem" }}
                    >
                      ×
                    </button>
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--foreground)", marginBottom: "0.75rem" }}>
                    Birimler: <strong>{selectedMapFloor.name}</strong> {selectedMapFloor.details && !selectedMapFloor.subLocations ? `(${selectedMapFloor.details})` : ""}
                  </p>
                  
                  {selectedMapFloor.subLocations ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.5rem" }}>
                      <p style={{ fontSize: "0.75rem", color: "var(--secondary)", marginBottom: "0.2rem" }}>
                        Bu katta birden fazla birim bulunmaktadır. Seçiminizi yapın:
                      </p>
                      {selectedMapFloor.subLocations.map((sub: LocationItem) => (
                        <div key={sub.id} style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center", 
                          background: "var(--glass-bg)", 
                          padding: "0.4rem 0.6rem", 
                          borderRadius: "6px", 
                          border: "1px solid rgba(56, 189, 248, 0.12)",
                          gap: "0.4rem"
                        }}>
                          <span style={{ fontSize: "0.8rem", color: "var(--foreground)", flex: 1, fontWeight: 500 }}>
                            {sub.name} <span style={{ fontSize: "0.7rem", color: "var(--secondary)" }}>({sub.corridor || "Merkez Hol"})</span>
                          </span>
                          <div style={{ display: "flex", gap: "0.25rem" }}>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: "0.2rem 0.4rem", fontSize: "0.7rem", minWidth: "60px", borderColor: "#a78bfa", color: "#a78bfa", width: "auto" }}
                              onClick={() => setQrModalLocation(sub)}
                            >
                              📱 QR
                            </button>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: "0.2rem 0.4rem", fontSize: "0.7rem", minWidth: "60px", borderColor: "var(--accent)", color: "var(--accent)", width: "auto" }}
                              onClick={() => {
                                setSelectedQR(sub.id);
                                if (destination) {
                                  calculatePath(sub.id, destination.id);
                                }
                                setSelectedMapFloor(null);
                              }}
                            >
                              Başlangıç
                            </button>
                            <button
                              className="btn btn-primary"
                              style={{ padding: "0.2rem 0.4rem", fontSize: "0.7rem", minWidth: "60px", width: "auto" }}
                              onClick={() => {
                                handleSelectDestination(sub);
                                setSelectedMapFloor(null);
                              }}
                            >
                              Hedef
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      <button
                        className="btn btn-secondary"
                        style={{ flex: "0 0 auto", borderColor: "#a78bfa", color: "#a78bfa", padding: "0.4rem 0.75rem", fontSize: "0.8rem" }}
                        onClick={() => setQrModalLocation(selectedMapFloor)}
                      >
                        📱 QR Kodu
                      </button>
                      <button 
                        className="btn btn-secondary" 
                        style={{ flex: 1, borderColor: "var(--accent)", color: "var(--accent)", padding: "0.4rem", fontSize: "0.8rem" }}
                        onClick={() => {
                          setSelectedQR(selectedMapFloor.id);
                          if (destination) {
                            calculatePath(selectedMapFloor.id, destination.id);
                          }
                          setSelectedMapFloor(null);
                        }}
                      >
                        🟢 Başlangıç
                      </button>
                      <button 
                        className="btn btn-primary" 
                        style={{ flex: 1, padding: "0.4rem", fontSize: "0.8rem" }}
                        onClick={() => {
                          handleSelectDestination(selectedMapFloor);
                          setSelectedMapFloor(null);
                        }}
                      >
                        🎯 Hedef
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* QR Code Modal */}
              {qrModalLocation && (
                <div
                  onClick={() => setQrModalLocation(null)}
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0,0,0,0.75)",
                    backdropFilter: "blur(6px)",
                    zIndex: 200,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      background: "var(--card-bg)",
                      border: "1px solid rgba(167,139,250,0.4)",
                      borderRadius: "16px",
                      padding: "2rem",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "1.25rem",
                      maxWidth: "340px",
                      width: "90%",
                      boxShadow: "0 0 40px rgba(167,139,250,0.25)",
                      position: "relative",
                    }}
                  >
                    <button
                      onClick={() => setQrModalLocation(null)}
                      style={{
                        position: "absolute", top: "0.75rem", right: "1rem",
                        background: "none", border: "none", color: "var(--secondary)",
                        fontSize: "1.4rem", cursor: "pointer", lineHeight: 1,
                      }}
                    >×</button>

                    <div>
                      <h3 style={{ textAlign: "center", fontSize: "1rem", fontWeight: 700, color: "var(--foreground)", marginBottom: "0.2rem" }}>
                        📱 QR Kodu
                      </h3>
                      <p style={{ textAlign: "center", fontSize: "0.8rem", color: "var(--secondary)" }}>
                        {qrModalLocation.block} Blok · Kat {qrModalLocation.floor}
                      </p>
                    </div>

                    <div style={{
                      background: "#fff",
                      padding: "1rem",
                      borderRadius: "12px",
                      boxShadow: "0 0 20px rgba(167,139,250,0.3)",
                    }}>
                      <QRCodeSVG
                        value={typeof window !== "undefined"
                          ? `${window.location.origin}${window.location.pathname}?from=${qrModalLocation.id}`
                          : qrModalLocation.id
                        }
                        size={200}
                        bgColor="#ffffff"
                        fgColor="#0f172a"
                        level="M"
                      />
                    </div>

                    <div style={{ textAlign: "center" }}>
                      <p style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--foreground)", marginBottom: "0.25rem" }}>
                        {qrModalLocation.name}
                      </p>
                      {qrModalLocation.details && (
                        <p style={{ fontSize: "0.75rem", color: "var(--secondary)", fontStyle: "italic" }}>
                          {qrModalLocation.details}
                        </p>
                      )}
                      <p style={{ fontSize: "0.7rem", color: "var(--muted)", marginTop: "0.5rem", padding: "0.25rem 0.6rem", background: "rgba(167,139,250,0.1)", borderRadius: "4px", fontFamily: "monospace" }}>
                        {qrModalLocation.id}
                      </p>
                    </div>

                    <button
                      className="btn btn-secondary"
                      style={{ width: "100%", borderColor: "#a78bfa", color: "#a78bfa" }}
                      onClick={() => {
                        setSelectedQR(qrModalLocation.id);
                        setStartSearchTerm(qrModalLocation.name);
                        if (destination) calculatePath(qrModalLocation.id, destination.id);
                        setQrModalLocation(null);
                      }}
                    >
                      🟢 Bu noktadan başlat
                    </button>
                  </div>
                </div>
              )}

              {/* Hover Tooltip Box */}
              <div style={{
                position: "absolute",
                bottom: "1rem",
                left: "1rem",
                background: "var(--card-bg)",
                border: "1px solid var(--card-border)",
                borderRadius: "8px",
                padding: "0.75rem 1rem",
                maxWidth: "300px",
                zIndex: 20,
                backdropFilter: "blur(8px)"
              }}>
                <h4 style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: 700, marginBottom: "0.25rem" }}>
                  📍 Harita Detayı (Üzerine Gelin)
                </h4>
                {hoveredLocation ? (
                  <div>
                    <strong style={{ fontSize: "0.9rem", color: "var(--foreground)" }}>{hoveredLocation.name}</strong>
                    <p style={{ fontSize: "0.75rem", color: "var(--secondary)", marginTop: "0.1rem" }}>
                      Konum: {hoveredLocation.block} Blok, Kat {hoveredLocation.floor}
                    </p>
                    {hoveredLocation.details && (
                      <p style={{ fontSize: "0.7rem", color: "var(--muted)", fontStyle: "italic", marginTop: "0.25rem" }}>
                        "{hoveredLocation.details}"
                      </p>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: "0.75rem", color: "var(--secondary)" }}>
                    Bir katın/bloğun üzerine gelerek orada hangi birimin bulunduğunu görebilirsiniz.
                  </p>
                )}
              </div>

              {/* 3D Scene Viewport */}
              <div 
                ref={sceneRef}
                className={`scene-3d ${isDragging ? "is-dragging" : ""}`}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                style={{ position: "relative" }}
              >
                {/* Route line SVG overlay */}
                {routeLinePoints && (
                  <svg
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      pointerEvents: "none",
                      zIndex: 50,
                      overflow: "visible",
                      opacity: isDragging ? 0 : 1,
                      transition: "opacity 0.15s ease",
                    }}
                  >
                    <defs>
                      <marker
                        id="route-arrow"
                        markerWidth="8"
                        markerHeight="8"
                        refX="4"
                        refY="4"
                        orient="auto"
                        markerUnits="userSpaceOnUse"
                      >
                        <path d="M1,1 L7,4 L1,7 Z" fill="#38bdf8" />
                      </marker>
                      <filter id="route-glow">
                        <feGaussianBlur stdDeviation="3" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    {/* Glow layer */}
                    <polyline
                      points={routeLinePoints}
                      fill="none"
                      stroke="rgba(56,189,248,0.35)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Main route line */}
                    <polyline
                      points={routeLinePoints}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="10 6"
                      markerEnd="url(#route-arrow)"
                      filter="url(#route-glow)"
                      style={{ animation: "dashFlow 1.2s linear infinite" }}
                    />
                  </svg>
                )}
                <div 
                  className={`hospital-model ${viewMode === "2d" ? "flat-mode" : "isometric-mode"}`}
                  style={viewMode === "3d" ? {
                    transform: `rotateX(${mapTilt}deg) rotateZ(${mapRotation}deg)`,
                  } : {
                    transform: "none",
                    display: "flex",
                    justifyContent: "space-around",
                    alignItems: "center",
                    width: "100%",
                    height: "100%",
                    padding: "2rem"
                  }}
                >
                  <div className="blocks-wrapper" style={viewMode === "2d" ? { transform: "none" } : {}}>
                    
                    {/* Render Columns for A, B, C, D Blok */}
                    {["A", "B", "C", "D"].map((block) => (
                      <div key={block} className="block-tower" style={viewMode === "2d" ? { transform: "none" } : {}}>
                        <div className="block-tower-header">{block} BLOK</div>
                        
                        {/* 3D structural columns and glass shell */}
                        {viewMode === "3d" && (
                          <>
                            <div className="tower-pillar pillar-fl" />
                            <div className="tower-pillar pillar-fr" />
                            <div className="tower-pillar pillar-bl" />
                            <div className="tower-pillar pillar-br" />
                            <div className="tower-glass-shell" />
                            <div className="tower-glass-shell-side" />
                          </>
                        )}
                        
                        {/* Render 17 floor layers */}
                        {Array.from({ length: 17 }).map((_, fIndex) => {
                          const pathClass = getPathClass(block, fIndex);
                          const floorInfo = getFloorInfo(block, fIndex);
                          const floorLocations = locations.filter((l) => l.block === block && l.floor === fIndex);
                          
                          const isStart = route && route.from_node.block === block && route.from_node.floor === fIndex;
                          const isEnd = route && route.to_location.block === block && route.to_location.floor === fIndex;
                          const isOnPath = route && route.path.some((p) => p.block === block && p.floor === fIndex);
                          
                          return (
                            <div
                              key={fIndex}
                              data-route-cell={isOnPath ? `${block}-${fIndex}` : undefined}
                              className={`floor-layer ${pathClass}`}
                              style={{ 
                                "--floor-index": fIndex,
                                borderColor: floorInfo
                                  ? floorInfo.subLocations
                                    ? "rgba(168, 85, 247, 0.45)"
                                    : floorInfo.corridor === "Sol Koridor"
                                    ? "rgba(6, 182, 212, 0.45)"
                                    : floorInfo.corridor === "Sağ Koridor"
                                    ? "rgba(236, 72, 153, 0.45)"
                                    : "rgba(16, 185, 129, 0.45)"
                                  : undefined,
                                boxShadow: floorInfo
                                  ? floorInfo.subLocations
                                    ? "0 0 5px rgba(168, 85, 247, 0.15)"
                                    : floorInfo.corridor === "Sol Koridor"
                                    ? "0 0 5px rgba(6, 182, 212, 0.15)"
                                    : floorInfo.corridor === "Sağ Koridor"
                                    ? "0 0 5px rgba(236, 72, 153, 0.15)"
                                    : "0 0 5px rgba(16, 185, 129, 0.15)"
                                  : undefined,
                                cursor: "pointer"
                              } as React.CSSProperties}
                              onMouseEnter={floorLocations.length === 0 ? () => {
                                if (isDragging) return;
                                setHoveredLocation({
                                  id: `empty-${block}-${fIndex}`,
                                  name: "Hasta Odaları / Klinik Dışı Alan",
                                  block,
                                  floor: fIndex,
                                  details: "Poliklinik kaydı bulunmuyor."
                                });
                              } : undefined}
                              onMouseLeave={() => setHoveredLocation(null)}
                              onClick={floorLocations.length === 0 ? () => {
                                if (dragAccumulated.current > 7) return;
                                setSelectedMapFloor({
                                  id: `empty-${block}-${fIndex}`,
                                  name: "Hasta Odaları / Klinik Dışı Alan",
                                  block,
                                  floor: fIndex,
                                  details: "Poliklinik kaydı bulunmuyor."
                                });
                              } : undefined}
                            >
                              {isStart && (
                                <div style={{
                                  position: "absolute",
                                  left: "-85px",
                                  top: "-2px",
                                  background: "linear-gradient(135deg, #14b8a6, #0d9488)",
                                  color: "#fff",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  fontSize: "0.55rem",
                                  fontWeight: 800,
                                  boxShadow: "0 0 10px rgba(20, 184, 166, 0.6)",
                                  whiteSpace: "nowrap",
                                  zIndex: 10,
                                  border: "1px solid rgba(255,255,255,0.2)",
                                  animation: "pulse-active 1.5s infinite alternate"
                                }}>
                                  🟢 BAŞLANGIÇ
                                </div>
                              )}
                              {isEnd && (
                                <div style={{
                                  position: "absolute",
                                  right: "-75px",
                                  top: "-2px",
                                  background: "linear-gradient(135deg, #f43f5e, #e11d48)",
                                  color: "#fff",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  fontSize: "0.55rem",
                                  fontWeight: 800,
                                  boxShadow: "0 0 10px rgba(244, 63, 94, 0.6)",
                                  whiteSpace: "nowrap",
                                  zIndex: 10,
                                  border: "1px solid rgba(255,255,255,0.2)",
                                  animation: "pulse-active 1.5s infinite alternate"
                                }}>
                                  🔴 HEDEF
                                </div>
                              )}

                              {floorLocations.length > 0 ? (
                                renderFloorContent(floorLocations, block, fIndex)
                              ) : (
                                <span style={{ opacity: 0.35, fontSize: "0.52rem", fontWeight: 500 }}>Kat {fIndex} (Boş)</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}

                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Action Card has been moved to float inside the map canvas container */}

          {/* Main Padded Content */}
          <main className="app-container main-layout" style={{ flex: 1, paddingTop: "1.5rem" }}>

            {/* Detailed Floor Plan Schematic Inspector */}
            <div className="card" style={{ marginTop: "0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--card-border)", paddingBottom: "0.5rem", marginBottom: "1rem" }}>
              <h2 className="card-title" style={{ border: "none", margin: 0, padding: 0 }}>
                🏢 Kat Planı Krokisi: {inspectedFloor}. Kat
              </h2>
              {/* Floor manual selector */}
              <div>
                <select 
                  className="form-control" 
                  style={{ width: "auto", padding: "0.25rem 0.5rem", fontSize: "0.8rem", background: "rgba(15, 23, 42, 0.8)", border: "1px solid var(--card-border)" }}
                  value={inspectedFloor}
                  onChange={(e) => setInspectedFloor(parseInt(e.target.value) || 0)}
                >
                  {Array.from({ length: 17 }).map((_, idx) => (
                    <option key={idx} value={idx}>{idx}. Kat Planı</option>
                  ))}
                </select>
              </div>
            </div>
            
            <p style={{ fontSize: "0.8rem", color: "var(--secondary)", marginBottom: "1rem" }}>
              Seçilen katın A, B, C, D blokları içerisindeki koridor yerleşimleri aşağıda gösterilmiştir. Katlar arası geçişler köprü katlarında (Kat 0, 4, 5, 10) gerçekleşmektedir.
            </p>
            
            <div className="floor-plan-grid">
              {["A", "B", "C", "D"].map((block) => {
                const leftUnit = locations.find(l => l.block === block && l.floor === inspectedFloor && l.corridor === "Sol Koridor");
                const centerUnit = locations.find(l => l.block === block && l.floor === inspectedFloor && (l.corridor === "Merkez Hol" || l.corridor === "Tüm Kat"));
                const rightUnit = locations.find(l => l.block === block && l.floor === inspectedFloor && l.corridor === "Sağ Koridor");
                
                const renderZone = (label: string, unit: LocationItem | undefined, corridorName: string) => {
                  const zoneClass = getZoneClass(block, inspectedFloor, corridorName);
                  return (
                    <div 
                      key={corridorName}
                      className={`floor-plan-zone ${zoneClass}`}
                      onClick={() => {
                        if (unit) {
                          handleSelectDestination(unit);
                        }
                      }}
                      style={{ cursor: unit ? "pointer" : "default" }}
                    >
                      <span className="floor-plan-zone-label">{label}</span>
                      {unit ? (
                        <span className="floor-plan-zone-value">
                          {unit.name} {unit.room ? `(${unit.room})` : ""}
                        </span>
                      ) : (
                        <span className="floor-plan-zone-empty">Boş Alan / Servis Yok</span>
                      )}
                    </div>
                  );
                };
                
                return (
                  <div key={block} className="floor-plan-block">
                    <div className="floor-plan-block-title">
                      <span>{block} BLOK</span>
                      <span style={{ fontSize: "0.7rem", color: "var(--secondary)" }}>{inspectedFloor}. Kat</span>
                    </div>
                    <div className="floor-plan-zones">
                      {renderZone("Sol Koridor", leftUnit, "Sol Koridor")}
                      {renderZone("Merkez Hol", centerUnit, "Merkez Hol")}
                      {renderZone("Sağ Koridor", rightUnit, "Sağ Koridor")}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Directory Preview and Statistics layout */}
          <div className="directory-preview-grid">
            
            {/* Top Visited Places Stats */}
            <div className="card">
              <h3 className="card-title">🔥 En Çok Aranan Poliklinikler</h3>
              {stats && stats.most_searched.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "0.5rem" }}>
                  {stats.most_searched.map((stat, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => {
                        const loc = locations.find((l) => l.id === stat.location_id);
                        if (loc) handleSelectDestination(loc);
                      }}
                      style={{ 
                        padding: "0.75rem", 
                        background: "rgba(15, 23, 42, 0.4)", 
                        border: "1px solid var(--card-border)", 
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        cursor: "pointer"
                      }}
                    >
                      <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{stat.name}</span>
                      <span className="badge badge-low" style={{ backgroundColor: "rgba(56, 189, 248, 0.1)", color: "var(--primary)" }}>
                        {stat.count} Arama
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: "var(--secondary)", fontSize: "0.8rem", textAlign: "center", padding: "1.5rem" }}>
                  Navigasyon sistemi henüz kullanılmadı. İstatistikler rota hesaplandıkça güncellenecektir.
                </p>
              )}
            </div>

            {/* Quick Access Bridges info */}
            <div className="card">
              <h3 className="card-title">🌉 Bloklar Arası Geçiş Köprüleri</h3>
              <div style={{ fontSize: "0.8rem", color: "var(--secondary)", display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "0.5rem" }}>
                <div style={{ borderLeft: "3px solid var(--warning)", paddingLeft: "0.75rem" }}>
                  <strong>Kat 10 Geçiş Köprüsü:</strong>
                  <p>A, B, C, D blokları arasında hızlı üst geçiş sağlar.</p>
                </div>
                <div style={{ borderLeft: "3px solid var(--accent)", paddingLeft: "0.75rem" }}>
                  <strong>Kat 5 Ana Dağıtım Katı:</strong>
                  <p>D Blok Ana Giriş & Çıkış kapısı bağlantısı ile bloklar arası ana yaya geçiş koridorudur.</p>
                </div>
                <div style={{ borderLeft: "3px solid var(--primary)", paddingLeft: "0.75rem" }}>
                  <strong>Kat 4 Akademik Geçiş:</strong>
                  <p>Radyoloji (Röntgen/MR) ünitesi ve akademik binalara giden geçiş yoludur.</p>
                </div>
                <div style={{ borderLeft: "3px solid var(--secondary)", paddingLeft: "0.75rem" }}>
                  <strong>Kat 0 Alt Geçiş Koridoru:</strong>
                  <p>Yemekhaneler ve Bilgi İşlem Merkezi arasında kalan bodrum zemin geçiş tünelidir.</p>
                </div>
              </div>
            </div>

          </div>
      </main>

      {/* Footer */}
      <footer style={{ 
        borderTop: "1px solid var(--glass-border)", 
        padding: "1rem", 
        textAlign: "center", 
        fontSize: "0.8rem", 
        color: "var(--secondary)",
        background: "var(--glass-bg)"
      }}>
        <p>© 2026 Ankara Üniversitesi Tıp Fakültesi Hastanesi (Ankara Tıp) İç Mekan Navigasyonu.</p>
      </footer>
    </div>
  );
}
