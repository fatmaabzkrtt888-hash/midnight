# MIDNIGHT — Proje Raporu

## Proje Bilgileri

- Öğrenci: Fatma Bozkurt
- Bölüm: Yönetim Bilişim Sistemleri
- Ders: Web Tasarım Laboratuvarı
- Proje türü: 3D web tabanlı oyun
- Yıl: 2026

## Projenin Amacı

Tarayıcı üzerinden oynanabilen, kullanıcı etkileşimini
ön plana çıkaran özgün bir kampüs simülasyonu geliştirmek.

Klasik kampüs gezintisi yerine keşif, bulmaca, gizlilik,
zaman yönetimi ve gerilim unsurları bir araya getirilmiştir.

## Oyun Senaryosu

Oyuncu gece yarısından önce kampüsten kaçmalıdır.
Bunun için üç görevi tamamlamalı, nöbetçiden sakınmalı
ve ana çıkış kapısını açmalıdır.

## Görevler

1. Kütüphanede UV ışığıyla gizli şifreyi keşfetmek.
2. Elektrik odasındaki güç sistemini çalıştırmak.
3. Güvenlik odasından erişim kartını almak.

## Nöbetçi Mekaniği

Nöbetçi kampüste devriye gezer. Oyuncunun konumuna,
ışık kullanımına ve hareketine bağlı olarak tepki verir.
Oyuncuyu fark ettiğinde kovalamaya başlar.
Yakalanan oyuncu 45 saniye kaybeder.
Binaların içi güvenli bölge olarak tasarlanmıştır.

## Tasarım Kararları

Gece atmosferini desteklemek amacıyla koyu lacivert,
soğuk mavi ve siyah tonları tercih edilmiştir.
Yağmur, aydınlatma, taş dokuları ve çevresel sesler
oyunun gerilim atmosferini desteklemektedir.

## Özgün Görseller

- kapak.png: Gece kampüsü
- kutuphane.png: Kütüphane
- elektrik.png: Elektrik sistemi
- guvenlik.png: Güvenlik odası
- final.png: Kampüs çıkışı

Görseller proje için yapay zekâ desteğiyle üretilmiş,
stok fotoğraf kullanılmamıştır.

## Teknik Yapı

HTML, CSS ve JavaScript kullanılmıştır.
Three.js ile üç boyutlu oyun ortamı oluşturulmuştur.
Canvas API ile kampüs haritası, Web Audio API ile
ses efektleri geliştirilmiştir.

Proje sunucu tarafında çalışan bir uygulama veya
veritabanı gerektirmez. Three.js harici kaynaktan yüklenir.

## Yapay Zekâ Kullanımı

ChatGPT; fikir geliştirme, kod oluşturma, özgün görsel
üretimi, hata ayıklama ve oyun mekaniklerinin
geliştirilmesinde yardımcı araç olarak kullanılmıştır.

Proje VS Code ortamında düzenlenmiş ve öğrenci
tarafından tarayıcı üzerinde test edilmiştir.

## Test Edilen Özellikler

- Karakter hareketleri ve koşma
- UV ışığı ve şifre sistemi
- Görevlerin tamamlanması
- Nöbetçinin oyuncuyu kovalaması
- Yakalanma ve süre cezası
- Başarı ve başarısızlık ekranları
- Ses efektleri ve puan hesaplama

## Sınırlılıklar

Oyun klavye ve fare kullanılan bilgisayarlar için
tasarlanmıştır. Mobil dokunmatik kontrol bulunmamaktadır.
Harici kütüphanenin yüklenmesi için internet gerekir.

## Sonuç

MIDNIGHT; web teknolojileriyle geliştirilen,
etkileşimli ve özgün bir kampüsten kaçış deneyimidir.