# Ayşegül'ün Mutfağı

Siparişle ev yemekleri sitesi + admin panel. Veri **lowdb** ile yerel `data/db.json` dosyasında (NoSQL document).

## Özellikler

- Public menü: aktif ürünler (isim, açıklama, fiyat, resim, sıra)
- İletişim: WhatsApp / telefon + QR
- Admin (`/admin`): ürün ekle/düzenle/sil, aktiflik, sıralama, QR ve numaralar

## Kurulum

```bash
npm install
npm run dev
```

- Site: http://localhost:5173  
- API: http://localhost:3001  
- Admin: http://localhost:5173/admin  

Varsayılan admin şifresi: `aysegul2026` (ilk girişte hash'lenir). Değiştirmek için `.env` içinde `ADMIN_PASSWORD` koyabilirsin.

## Production

```bash
npm run build
npm start
```

Sunucu `dist/` + API'yi aynı portta (`3001`) servis eder.

## Veri modeli (`data/db.json`)

```json
{
  "products": [
    {
      "id": "...",
      "name": "...",
      "description": "...",
      "price": 0,
      "image": "/uploads/...",
      "active": true,
      "order": 1
    }
  ],
  "settings": {
    "qrImage": "/uploads/...",
    "phones": { "whatsapp": "9055...", "call": "9055..." }
  }
}
```

## Ortam değişkenleri

`.env.example` dosyasına bak. İsteğe bağlı:

- `ADMIN_PASSWORD` — ilk kurulum şifresi
- `SESSION_SECRET` — cookie imza anahtarı
- `PORT` — varsayılan 3001
