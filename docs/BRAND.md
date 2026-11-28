# KaçaYapayım marka görseli

Logo "Kalem çizgisi" (28 Kasım 2026): sitenin başlık fontu Bricolage Grotesque ExtraBold ile yazılmış "Kaça Yapayım" ve "Kaça"nın altında marangoz kalemiyle çekilmiş gibi düzensiz sarı bir çizgi. Çizgi "ç"nin çengelinde kesilir. Renkler: mürekkep `#1f1b16`, kâğıt `#f5f2ec`, bant sarısı `#f2c230`. Seçenekler ve karşılaştırma `docs/logo-onerileri-2.html` içinde.

- Kaynaklar `public/brand/` içinde: `logo-mark.svg` (mürekkep kare, kâğıt rengi K, sarı çizgi), `logo-wordmark.svg` (açık zemin), `logo-wordmark-light.svg` (koyu zemin), `logo-source.png` (işaretin 1254 px hali). Yazılar çizgiye çevrilmiştir, font gerekmez.
- Üretim: `node scripts/make-logo.mjs <Bricolage latin .woff2>` SVG'leri ve `logo-source.png`'yi üretir. Woff2 dosyası `next build` sonrası `.next/static/media/` içindedir (`unicode-range` U+0000-00FF, U+0131 olan). Ardından `node scripts/prepare-brand.mjs` web ve mobil türevleri üretir.
- Web ortak bileşeni: `src/components/brand-logo.tsx` (işaret + "Kaça Yapayım" yazısı).
- Site header/footer, uygulama ve demo menüleri, auth, onboarding, 404, ürün demosu ve teklif branding alanı ortak dosyayı kullanır. E-posta şablonları, PDF, manifest ve Organization şeması `/brand/logo.png` dosyasını kullanır.
- Teklif ve PDF logoları mevcut `showBranding` tercihine tabidir. İşletmenin kendi logosu ve marka kaldırma hakkı ayrı kalır.
- Mobil app icon, Android adaptive icon (arka plan mürekkep rengi), splash ve favicon aynı kaynaktan üretilir. Native simgelerin cihazda değişmesi yeni uygulama derlemesi gerektirir.
