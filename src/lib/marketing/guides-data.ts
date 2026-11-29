// Guide structure: groups by reader question, dates, sources and price tables. No external statistics.
export const guideGroups = [
  { id: "fiyat", question: "Teklif fiyatımı nasıl belirlerim?", intro: "Maliyetten hedef kâra giden hesabı ve en sık karıştırılan yüzdeleri açıklar.", slugs: ["kar-marji-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir", "markup-ve-marj-farki"] },
  { id: "maliyet", question: "Bir işin maliyeti neden oluşur?", intro: "Malzeme, işçilik, sarf ve yolu tek tek görmek için.", slugs: ["is-maliyeti-nasil-hesaplanir", "iscilik-maliyeti-nasil-hesaplanir"] },
  { id: "meslek", question: "Mesleğime göre nasıl hesaplarım?", intro: "Boya ve elektrik işlerinin kalemleriyle çalışılmış örnekler.", slugs: ["boyaci-teklifi-nasil-hazirlanir", "elektrik-isi-nasil-fiyatlandirilir"] },
  { id: "musteri", question: "Müşteriyle fiyat ve ödeme konusunda nasıl anlaşırım?", intro: "Ödeme koşulu, indirim sınırı ve ustalardan fiyat alma konuları.", slugs: ["teklifte-odeme-kosullari", "pazarlikta-ne-kadar-indirim"] },
  { id: "usta-secimi", question: "Doğru ustayı nasıl seçerim?", intro: "Ev sahibi olarak usta seçerken, teklif alırken ve teklifleri kıyaslarken bakacakların.", slugs: ["usta-secerken-nelere-dikkat-edilmeli", "teklifler-nasil-karsilastirilir", "usta-yaklasik-fiyat-nasil-alinir"] },
] as const;

// Bumped when guide content changes (FAQ, descriptions, related links, kar marji section).
const guidesModified = "2026-11-28";
const customerGuideSlugs: string[] = ["usta-secerken-nelere-dikkat-edilmeli", "teklifler-nasil-karsilastirilir"];
export const guideDates: Record<string, { published: string; modified: string }> = Object.fromEntries(
  guideGroups.flatMap((g) => g.slugs).map((slug) => [slug, slug === "usta-yaklasik-fiyat-nasil-alinir" ? { published: "2026-11-20", modified: guidesModified } : customerGuideSlugs.includes(slug) ? { published: "2026-11-29", modified: "2026-11-29" } : { published: "2026-09-30", modified: guidesModified }]),
);

const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export function formatDateTr(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${months[m - 1]} ${y}`;
}

export type GuideSource = { label: string; url: string; note: string };
const methodology: GuideSource = { label: "KaçaYapayım hesaplama metodolojisi", url: "/metodoloji", note: "Formüller, yuvarlama kuralı ve varsayımlar." };
const tbk: GuideSource = { label: "6098 sayılı Türk Borçlar Kanunu, eser sözleşmesi (m. 470 ve devamı)", url: "https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6098.pdf", note: "Bedel ve ödeme koşullarının sözleşmeyle belirlenmesine ilişkin hukuki çerçeve." };
export const guideSources: Record<string, GuideSource[]> = {
  "teklif-fiyati-nasil-belirlenir": [methodology, tbk],
  "teklifte-odeme-kosullari": [methodology, tbk],
};
const safety: GuideSource = { label: "KaçaYapayım güvenli hizmet kuralları", url: "/guvenli-hizmet", note: "Doğrulanmış usta rozeti, adres paylaşımı ve yorum kuralları." };
guideSources["usta-secerken-nelere-dikkat-edilmeli"] = [safety];
guideSources["teklifler-nasil-karsilastirilir"] = [safety];
export const sourcesFor = (slug: string) => guideSources[slug] ?? [methodology];

export type GuideTable = { caption: string; head: string[]; rows: string[][] };
export const guideTables: Record<string, GuideTable> = {
  "kar-marji-nasil-hesaplanir": { caption: "20.000 TL maliyetli işte üç fiyat", head: ["Senaryo", "Satış fiyatı", "Kâr", "Marj"], rows: [["Uygulamanın yuvarlaması", "28.600 TL", "8.600 TL", "%30,07"], ["Tam %30 marj", "28.571,43 TL", "8.571,43 TL", "%30"], ["Maliyete %30 eklemek", "26.000 TL", "6.000 TL", "%23,08"]] },
  "is-maliyeti-nasil-hesaplanir": { caption: "Örnek iş için maliyet kalemleri", head: ["Kalem", "Tutar"], rows: [["Malzeme", "12.000 TL"], ["İşçilik", "8.000 TL"], ["Sarf", "800 TL"], ["Yol", "700 TL"], ["Toplam maliyet", "21.500 TL"]] },
  "teklif-fiyati-nasil-belirlenir": { caption: "30.000 TL maliyette hedef marja göre fiyat", head: ["Hedef marj", "Hesap", "Teklif fiyatı"], rows: [["%20", "30.000 ÷ 0,80", "37.500 TL"], ["%25", "30.000 ÷ 0,75", "40.000 TL"], ["%30", "30.000 ÷ 0,70", "42.857,14 TL"]] },
  "markup-ve-marj-farki": { caption: "Aynı yüzde, farklı fiyat (20.000 TL maliyet)", head: ["Yöntem", "Hesap", "Fiyat", "Marj", "Markup"], rows: [["%30 markup", "20.000 × 1,30", "26.000 TL", "%23,08", "%30"], ["%30 marj", "20.000 ÷ 0,70", "28.571,43 TL", "%30", "%42,86"]] },
  "iscilik-maliyeti-nasil-hesaplanir": { caption: "Örnek işçilik hesabı", head: ["Kişi", "Gün", "Günlük maliyet", "Toplam"], rows: [["Usta", "3", "3.000 TL", "9.000 TL"], ["Yardımcı", "2", "1.800 TL", "3.600 TL"], ["Toplam", "", "", "12.600 TL"]] },
  "boyaci-teklifi-nasil-hazirlanir": { caption: "Boya miktarını etkileyen girdiler", head: ["Girdi", "Örnek değer"], rows: [["Duvar alanı", "100 m²"], ["Kat sayısı", "2"], ["Örtücülük", "10 m²/L"], ["Fire", "%10"], ["Gereken boya", "100 × 2 ÷ 10 × 1,10 = 22 L"]] },
  "elektrik-isi-nasil-fiyatlandirilir": { caption: "Üç kalemin örnek maliyeti", head: ["Kalem", "Hesap", "Tutar"], rows: [["Kablo", "100 m × 20 TL", "2.000 TL"], ["Priz", "10 × 250 TL", "2.500 TL"], ["İşçilik", "2 gün × 3.000 TL", "6.000 TL"], ["Toplam", "", "10.500 TL"]] },
  "usta-secerken-nelere-dikkat-edilmeli": { caption: "Usta seçerken neye bakılır?", head: ["Bakacağın şey", "Ne gösterir", "Eksikse ne yap"], rows: [["Profil ve hizmet bölgesi", "Ustanın senin işini ve bölgeni yaptığı", "Başka profile bak"], ["Doğrulanmış usta rozeti", "Kimlik ve vergi belgesinin kontrol edildiği", "Rozeti kalite garantisi sayma"], ["Tamamlanmış işlerden yorum", "Gerçek bir işin sonucu", "Yorum yoksa keşfi ve yazılı kapsamı sıkı tut"], ["Yazılı kapsam", "Neyin dahil, neyin hariç olduğu", "Teklifi yazıya dökmesini iste"], ["Ödeme planı", "Paranın hangi aşamada ödeneceği", "Aşamalara böl, son ödemeyi teslimde yap"], ["Garanti", "İş sonrası kime başvuracağın", "Süreyi ve kapsamı yazdır"]] },
  "teklifler-nasil-karsilastirilir": { caption: "Teklifleri yan yana koyarken", head: ["Madde", "Neye bakarsın", "Fark çıkarsa"], rows: [["Kapsam", "Hangi oda, hangi iş", "Eksik işi ekletip fiyatı güncellet"], ["Malzeme", "Dahil mi, kimin alacağı", "Aynı varsayıma çek"], ["Marka ve miktar", "Ürün, model, litre, adet, metre", "Aynı marka ve miktarı yazdır"], ["Süre", "Başlangıç ve bitiş tarihi", "Gecikmede ne olacağını sor"], ["Ödeme koşulu", "Avans, ara ödeme, son ödeme", "Aynı plana çevirip tutarı kıyasla"], ["Hariç işler", "Teklif dışında bırakılanlar", "Ek ücret çıkabilecek kalemleri yazdır"], ["Garanti", "İşçilik ve malzeme garantisi", "Süreyi ve kapsamı yazdır"]] },
  "teklifte-odeme-kosullari": { caption: "40.000 TL'lik işte örnek ödeme planı", head: ["Aşama", "Pay", "Tutar"], rows: [["Avans", "%30", "12.000 TL"], ["Teslimde", "%70", "28.000 TL"], ["Toplam", "%100", "40.000 TL"]] },
  "pazarlikta-ne-kadar-indirim": { caption: "20.000 TL maliyette indirim alanı", head: ["Fiyat", "Marj", "Tutar"], rows: [["Hedef fiyat", "%30", "28.571 TL"], ["Minimum fiyat", "%20", "25.000 TL"], ["İndirim alanı", "", "yaklaşık 3.571 TL"]] },
  "usta-yaklasik-fiyat-nasil-alinir": { caption: "İlanda yer alması gereken bilgiler", head: ["Bilgi", "Neden önemli"], rows: [["Alan, adet veya metraj", "Ustanın malzeme ve süre hesabının temelidir."], ["Malzemeyi kimin alacağı", "Fiyatların aynı kapsamda karşılaştırılmasını sağlar."], ["İstenen tarih", "İş takvimi ve işçilik planını etkiler."], ["Fotoğraf", "Keşfe gerek kalmadan daha net teklif almana yardımcı olur."]] },
};

// Guides that are the strongest search targets get extra FAQ blocks.
export const guideFaqs: Record<string, readonly (readonly [string, string])[]> = {
  "kar-marji-nasil-hesaplanir": [
    ["Kâr marjı nasıl hesaplanır?", "Kâr marjı = (satış fiyatı − maliyet) ÷ satış fiyatı × 100. 20.000 TL maliyetli iş 28.600 TL'ye satılırsa kâr 8.600 TL, marj yaklaşık %30,07 olur."],
    ["Hedef marja göre satış fiyatı nasıl bulunur?", "Maliyeti (1 − hedef marj) değerine böl. %30 hedef için 20.000 ÷ 0,70 = 28.571,43 TL."],
    ["Kâr marjı ile markup aynı şey mi?", "Hayır. Markup kârı maliyete, marj kârı satış fiyatına böler. Aynı yüzde farklı fiyat verir."],
    ["Satış fiyatı ve marj biliniyorsa maliyet nasıl bulunur?", "Maliyet = satış fiyatı × (1 − marj). 40.000 TL satış fiyatı ve %25 marj için maliyet 40.000 × 0,75 = 30.000 TL'dir."],
    ["Kâr marjı yüzde kaç olmalı?", "Herkes için geçerli tek bir oran yoktur. İşin riski, genel giderler ve tahsilat koşulları belirler. Kendi minimum marjını maliyetlerinden hesapla."],
  ],
  "markup-ve-marj-farki": [
    ["Marj ve markup farkı nedir?", "Markup kâr ÷ maliyet, marj kâr ÷ satış fiyatıdır. %30 markup %23,08 marja karşılık gelir."],
    ["Maliyete %30 eklemek kaç marj verir?", "20.000 TL maliyete %30 eklenirse fiyat 26.000 TL, kâr 6.000 TL olur. Marj 6.000 ÷ 26.000 = %23,08'dir."],
  ],
  "is-maliyeti-nasil-hesaplanir": [
    ["İş maliyetine neler dahil edilir?", "Malzeme, işçilik, sarf, yol ve işe doğrudan bağlı diğer giderler. Örnekte 12.000 TL malzeme, 8.000 TL işçilik, 800 TL sarf ve 700 TL yol gideriyle maliyet 21.500 TL'dir. Vergiler ve genel giderler bu örneğe dahil değildir."],
    ["Maliyeti bulduktan sonra satış fiyatı nasıl hesaplanır?", "Toplam maliyeti (1 − hedef marj) değerine böl. 21.500 TL maliyet ve %30 hedef marj için 21.500 ÷ 0,70 yaklaşık 30.714 TL eder."],
    ["Gerçekleşen maliyet tahminden farklı çıkarsa ne yapmalıyım?", "İş bitince gerçek giderleri tahminle karşılaştır, farkın hangi kalemden geldiğini not et ve sonraki tekliflerde o kalemi güncelle."],
  ],
  "teklif-fiyati-nasil-belirlenir": [
    ["Teklif fiyatı için maliyete yüzde eklemek yeterli mi?", "Hedefin satış marjıysa hayır. 30.000 TL maliyete %25 eklemek 37.500 TL verir; bu fiyatın marjı %20'dir. %25 marj için 30.000 ÷ 0,75 = 40.000 TL gerekir."],
    ["Teklifte hangi bilgiler yer almalı?", "Dahil ve hariç işler, toplam tutar, ödeme planı, başlangıç ve bitiş tarihi ile teklifin geçerlilik süresi yazılı olmalıdır."],
    ["Teklif fiyatı hesaplama aracı piyasa fiyatı verir mi?", "Hayır. Sonuç senin girdiğin maliyete ve hedef marja dayanır; KaçaYapayım piyasa rayici üretmez."],
  ],
  "iscilik-maliyeti-nasil-hesaplanir": [
    ["İşçilik maliyeti nasıl hesaplanır?", "Kişi sayısı × iş günü × günlük maliyetin toplamıdır. 3 gün çalışan usta (günlük 3.000 TL) ve 2 gün çalışan yardımcı (günlük 1.800 TL) için 9.000 + 3.600 = 12.600 TL olur."],
    ["İşçilik hesabında hangi süreler iş gününe girer?", "Keşif, malzeme alma, ulaşım ve hazırlık süresi işe harcanıyorsa iş gününe say. Olası ikinci ziyareti de planla."],
    ["Örnekteki günlük tutarlar ücret tarifesi mi?", "Hayır. Rakamlar yalnızca hesap örneğidir. Kendi günlük çalışma maliyetini gir."],
  ],
  "boyaci-teklifi-nasil-hazirlanir": [
    ["100 m² duvar için kaç litre boya gerekir?", "2 kat, 10 m²/L örtücülük ve %10 fire varsayımıyla 100 × 2 ÷ 10 × 1,10 = 22 L çıkar. Gerçek tüketim ürüne ve yüzeye göre değişir; ürünün etiketindeki örtücülüğü kullan."],
    ["Boya teklifinde astar ve macun ayrı mı yazılmalı?", "Evet. Astar, macun, tavan ve yüzey onarımı işten işe değişir; teklifte ayrı kalem olarak ve kapsama dahil olup olmadığıyla yazılmalıdır."],
    ["Boyayı usta mı müşteri mi almalı?", "Bu tarafların anlaşmasına bağlıdır. Marka, renk kodu, litre miktarı ve kimin alacağı teklifte yazılırsa teklifler karşılaştırılabilir."],
  ],
  "elektrik-isi-nasil-fiyatlandirilir": [
    ["Elektrik işi maliyeti nasıl hesaplanır?", "Kablo, priz, anahtar, sigorta, buat, işçilik, sarf ve yol kalemlerini topla. Örnekte 100 m kablo (2.000 TL), 10 priz (2.500 TL) ve 2 gün işçilik (6.000 TL) için bu üç kalem 10.500 TL eder."],
    ["Kablo için tek bir metre maliyeti kullanılabilir mi?", "Kablo maliyeti kesite göre değiştiği için kesitleri ayrı satırda hesapla."],
    ["Teknik uygunluk fiyat hesabına dahil mi?", "Hayır. Hesap yalnızca maliyeti gösterir. Elektrik işini yürürlükteki teknik kurallara göre yetkin bir kişi planlamalıdır."],
  ],
  "teklifte-odeme-kosullari": [
    ["Teklifte avans yazılmalı mı?", "Zorunlu değildir; tarafların anlaşmasına bağlıdır. 40.000 TL'lik örnek işte %30 avans 12.000 TL, teslimde kalan ödeme 28.000 TL olur. Bu bir öneri değil, örnektir."],
    ["'İş sonunda ödeme' ifadesi yeterli mi?", "Belirsizdir. Bunun yerine tarih veya tamamlanma ölçütü yaz; örneğin hangi işler bittiğinde teslim sayılacağını belirt."],
    ["Kapsam değişirse ödeme planı ne olur?", "Değişiklik fiyatı etkiliyorsa ek tutarı ve ödeme planını müşteriyle yazılı olarak yeniden netleştir."],
  ],
  "pazarlikta-ne-kadar-indirim": [
    ["Pazarlıkta ne kadar indirim yapılabilir?", "Minimum kabul marjından hesapla. 20.000 TL maliyet ve %20 alt sınırda minimum fiyat 25.000 TL'dir; %30 hedef fiyat (28.571 TL) ile arasındaki yaklaşık 3.571 TL indirim alanıdır."],
    ["Fiyatı düşürmeden uzlaşmak mümkün mü?", "Kapsamı daraltmak veya ödeme koşulunu değiştirmek, tutarı düşürmeden uzlaşmayı kolaylaştırabilir."],
    ["Alt sınırın altına inmek mantıklı mı?", "Yalnızca bilinçli bir iş kararıysa. Kâr tutarının ve marjın ne kadar düşeceğini önceden hesapla."],
  ],
  "usta-secerken-nelere-dikkat-edilmeli": [
    ["Doğrulanmış usta rozeti ne anlama gelir?", "Ustanın kimlik ve vergi belgesinin ekibimiz tarafından kontrol edildiğini gösterir. İşin kalitesini garanti etmez; teklifi ve yorumları yine de incele."],
    ["Yorumu olmayan ustayı seçmek riskli mi?", "Yorum olmaması tek başına kötü işaret değildir, usta yeni olabilir. Bu durumda keşif, yazılı kapsam ve aşamalı ödeme daha önemli olur."],
    ["Kimler yorum yazabilir?", "Yalnızca işi tamamlanan müşteri. Yorum, tamamlanmış bir talebe bağlı olarak yazılır."],
    ["Keşif ücretli mi olmalı?", "Bu ustaya göre değişir. Keşif için ücret istenip istenmediğini baştan sor ve cevabı yazılı al."],
  ],
  "teklifler-nasil-karsilastirilir": [
    ["Teklifler arasında büyük fark varsa ne yapmalıyım?", "Önce farkın kapsamdan mı fiyattan mı geldiğine bak. Malzeme, marka, miktar ve hariç işleri karşılaştırıp eksik kalemi ustaya yazdır."],
    ["En düşük teklifi seçmek doğru mu?", "Kapsam aynıysa düşük teklif mantıklı olabilir. Kapsam farklıysa kıyas geçersizdir. Önce kapsamı eşitle, sonra tutara, tarihe ve profile bak."],
    ["Teklifi yazılı almak şart mı?", "Yazılı olması gerekir demiyoruz ama yazılı teklif, ne konuşulduğunu gösteren tek kayıttır. Mesajla bile olsa kapsamı ve tutarı yazdır."],
    ["Ustalara farklı bilgi verirsem ne olur?", "Teklifler farklı varsayımlarla gelir ve kıyaslanamaz. Ölçü, fotoğraf, malzeme ve tarih bilgisini bir kez yaz, aynı metni herkese ilet."],
  ],
  "usta-yaklasik-fiyat-nasil-alinir": [
    ["Bir iş yaptırmadan önce ustalardan yaklaşık fiyat nereden alabilirim?", "KaçaYapayım'da işini tarif eden bir ilan verip bölgendeki ustalardan teklif alabilirsin. Teklifler aynı kapsamda gelirse karşılaştırması kolaylaşır."],
    ["Gelen yaklaşık fiyat bağlayıcı mı?", "Hayır. Kesin tutar, ustanın kapsamı görmesi ve yazılı teklifi göndermesiyle belli olur."],
  ],
};

// Longer customer-facing body sections, rendered after the example table.
export const guideBodies: Record<string, readonly { h: string; p: readonly string[] }[]> = {
  "usta-secerken-nelere-dikkat-edilmeli": [
    { h: "Önce profile bak", p: ["Teklife bakmadan ustanın profilini aç. Hizmet verdiği bölge, hangi işleri yaptığı ve kendini nasıl anlattığı ilk eleme için yeterlidir. Hizmet bölgende değilse ya da yaptığı işler seninkine uymuyorsa zaman kaybetme.", "Doğrulanmış usta rozeti, kimlik ve vergi belgesinin ekibimiz tarafından kontrol edildiğini gösterir. Rozeti yalnızca ekibimiz verir. İşin kalitesini garanti etmez, yalnızca ustanın kim olduğuna dair bir adımın geçildiğini söyler."] },
    { h: "Yorumlara nasıl bakılır?", p: ["KaçaYapayım'da yalnızca işi tamamlanan müşteri yorum yazabilir. Yani her yorumun arkasında bitmiş bir iş var. Yine de puandan çok içeriğe bak: iş zamanında bitmiş mi, usta sorulara cevap vermiş mi, sonradan ek kalem çıkmış mı?", "Hiç yorumu olmayan usta kötü demek değildir, yeni olabilir. Bu durumda yazılı kapsama ve keşfe daha çok yaslan."] },
    { h: "Keşif ve yazılı kapsam", p: ["Fotoğrafla verilen fiyat yaklaşık fiyattır. Kesin tutar için usta işi yerinde görmeli. Keşiften sonra yazılı teklif iste. İçinde yapılacak işler, malzemenin markası ve kimin alacağı, hariç tutulan işler, başlangıç ve bitiş tarihi olsun.", "Usta bunu yazmaya isteksizse bunu bir işaret say. Konuşulan her şeyin yazıya geçmesi iki taraf için de kolaylıktır."] },
    { h: "Ödeme planı", p: ["Ödemeyi işin aşamalarına böl. Avans istenmesi olağan olabilir ama tutarı ve ne için alındığı yazılı olmalı. Tamamını peşin vermekten kaçın, son ödemeyi işi kontrol ettikten sonra yap.", "Teklifte ödeme planı yoksa sor ve cevabı yazıya dök. Ayrıntılar için teklifte ödeme koşulları rehberine bak."] },
    { h: "Garanti ve iş sonrası", p: ["İşten sonra sorun çıkarsa kime ulaşacağını baştan öğren. Garanti veriliyorsa neyi kapsadığını ve ne kadar sürdüğünü yazdır. Malzeme garantisi ile işçilik garantisi aynı şey olmayabilir, ikisini ayrı sor."] },
  ],
  "teklifler-nasil-karsilastirilir": [
    { h: "Önce aynı çerçeveye getir", p: ["İki teklifi yan yana koyunca ilk bakılan şey rakamdır, ama rakam kapsamın sonucudur. Biri üç oda için, diğeri iki oda için fiyat vermişse bu iki rakam birbirine karşılaştırılamaz. Önce iki teklifin aynı işi anlattığından emin ol.", "En kolay yol, ustalara baştan aynı bilgiyi vermektir: ölçü, fotoğraf, yapılacak işler, malzeme beklentisi ve istenen tarih. Aynı soruya gelen cevaplar yan yana koymaya hazırdır."] },
    { h: "Malzeme dahil mi, hariç mi?", p: ["Fark çoğunlukla burada çıkar. Bir usta malzemeyi fiyata katar, diğeri yalnızca işçilik yazar. İkisini toplam tutarla kıyaslarsan yanılırsın. Her teklifte malzemenin dahil olup olmadığını ve kimin alacağını işaretle.", "Dahil değilse malzemeyi kendin alacağın maliyeti de hesaba kat, ancak o zaman teklifler eşit olur."] },
    { h: "Marka ve miktar", p: ["“Kaliteli boya” ya da “standart armatür” kıyaslanabilir bir ifade değildir. Marka, model, litre, adet ya da metre yazılı olmalı. Aynı iş için bir teklif ikinci sınıf bir ürüne, diğeri üst seviye bir ürüne göre hazırlanmış olabilir.", "Miktar da önemlidir. Kaç kat boya yapılacağı ya da kaç metre boru çekileceği fiyatı doğrudan etkiler."] },
    { h: "Süre ve ödeme koşulları", p: ["Başlangıç ve bitiş tarihini kıyasla. Daha ucuz ama iki hafta geç biten bir teklif, senin için daha pahalı olabilir. Gecikme olursa ne olacağını da sor.", "Ödeme koşulları da fiyatın parçasıdır. Biri yüksek avans isteyip diğeri işi bitirince ödeme alıyorsa, iki teklif aynı risk düzeyinde değildir. Ödemeyi aynı plana çevirip tutarı öyle kıyasla."] },
    { h: "Hariç tutulanlar", p: ["Her teklifin altında bir “dahil değildir” bölümü ara. Moloz taşıma, yüzey onarımı, ek tesisat ya da temizlik hariç tutulmuş olabilir. Bunlar sonradan ek ücret olarak karşına çıkar.", "Bölüm yoksa sor ve cevabı yazdır."] },
    { h: "Fark çoksa ustaya sor", p: ["Teklifler arasında büyük fark varsa nedenini ustaya sormaktan çekinme. İyi bir usta farkı açıklar, eksik kalemi ekler ve teklifini günceller. Cevap vermekten kaçınan ya da kapsamı yazmayan teklifi eleyebilirsin."] },
  ],
};

export const guideTradeSlugs = (slug: string): string[] =>
  slug === "boyaci-teklifi-nasil-hazirlanir" ? ["boyaci"] : slug === "elektrik-isi-nasil-fiyatlandirilir" ? ["elektrikci"] : ["boyaci", "elektrikci", "tesisatci", "klimaci"];

// Root template appends " | KaçaYapayım", so raw titles stay at 47 characters or fewer.
export const guideMetaTitles: Record<string, string> = { "pazarlikta-ne-kadar-indirim": "Pazarlıkta ne kadar indirim yapılabilir?" };

export const siteContentModified = "2026-11-29";

// Answer-first blocks: 2-3 sentence direct answer with the key number, stated assumptions and a short summary.
// Every figure comes from the guide's own example data above.
export type GuideLead = { direct: string; assumptions: string; summary: readonly string[] };
export const guideLeads: Record<string, GuideLead> = {
  "kar-marji-nasil-hesaplanir": {
    direct: "Kâr marjı = (satış fiyatı − maliyet) ÷ satış fiyatı × 100. 20.000 TL maliyetli bir iş 28.600 TL'ye satılırsa kâr 8.600 TL, marj yaklaşık %30,07 olur. Hedef marjdan fiyat bulmak için maliyeti (1 − marj) değerine böl.",
    assumptions: "Maliyete malzeme, işçilik, sarf ve yol dahildir. Vergiler ve genel giderler hesaba katılmadı. Uygulama öneriyi yüz TL yukarı yuvarlar.",
    summary: ["Marj kârı satış fiyatına böler, markup maliyete böler.", "%30 marj için 20.000 TL maliyet 28.571,43 TL fiyat gerektirir.", "Yuvarlanmış fiyatla gerçekleşen marjı yeniden hesapla."],
  },
  "is-maliyeti-nasil-hesaplanir": {
    direct: "İş maliyeti; malzeme, işçilik, sarf ve yolun toplamıdır. 12.000 TL malzeme, 8.000 TL işçilik, 800 TL sarf ve 700 TL yol gideri olan işin maliyeti 21.500 TL eder.",
    assumptions: "Tutarlar örnek içindir. Vergiler ve işletmenin genel giderleri dahil değildir.",
    summary: ["Her kalemi miktar × birim maliyet olarak ayrı yaz.", "İşçiliği kişi ve gün sayısına böl.", "Gerçekleşen giderle tahmini karşılaştır."],
  },
  "teklif-fiyati-nasil-belirlenir": {
    direct: "Teklif fiyatı = toplam maliyet ÷ (1 − hedef marj). 30.000 TL maliyet ve %25 hedef marjla fiyat 40.000 TL, brüt kâr 10.000 TL olur.",
    assumptions: "Maliyet 30.000 TL kabul edildi. Marj brüt kâra göredir, vergi hariçtir.",
    summary: ["Önce maliyet, sonra hedef marj, sonra fiyat.", "%20, %25 ve %30 marj aynı maliyette 37.500, 40.000 ve 42.857,14 TL verir.", "Kapsamı, hariç işleri ve geçerlilik süresini teklife yaz."],
  },
  "markup-ve-marj-farki": {
    direct: "Markup kârı maliyete, marj kârı satış fiyatına böler. 20.000 TL maliyete %30 markup 26.000 TL fiyat ve %23,08 marj verir; %30 marj ise 28.571,43 TL fiyat ve %42,86 markup demektir.",
    assumptions: "Maliyet 20.000 TL kabul edildi. Vergiler hariçtir.",
    summary: ["Aynı yüzde, farklı fiyat verir.", "Maliyete %30 eklemek %23,08 marja karşılık gelir.", "Hedefin marj mı markup mı olduğunu fiyatlamadan önce netleştir."],
  },
  "iscilik-maliyeti-nasil-hesaplanir": {
    direct: "İşçilik maliyeti, kişi sayısı × iş günü × günlük maliyetin toplamıdır. 3 gün çalışan usta (günlük 3.000 TL) ile 2 gün çalışan yardımcı (günlük 1.800 TL) için işçilik 12.600 TL olur.",
    assumptions: "Günlük tutarlar örnektir, ücret standardı değildir. Fazla mesai ve yasal işveren maliyetleri hesaba katılmadı.",
    summary: ["Usta ve yardımcıyı ayrı satıra yaz.", "Keşif ve ikinci ziyaretleri iş gününe say.", "İş uzarsa ek günün maliyetini önceden gör."],
  },
  "boyaci-teklifi-nasil-hazirlanir": {
    direct: "Boya miktarı = alan × kat sayısı ÷ örtücülük × (1 + fire). 100 m² duvar, 2 kat, 10 m²/L örtücülük ve %10 fire ile yaklaşık 22 L boya gerekir.",
    assumptions: "Yalnızca duvar alanı, belirtilen örtücülük ve fire payı kullanıldı. Astar, tavan ve macun ayrıca hesaplanır; litre fiyatı örnekte yoktur.",
    summary: ["Alanı, kat sayısını ve ürünün örtücülüğünü gir.", "Fire payını unutma.", "Astar, tavan ve onarımı ayrı kalem yap."],
  },
  "elektrik-isi-nasil-fiyatlandirilir": {
    direct: "Elektrik işinin maliyeti kablo, priz, işçilik, sarf ve yolun toplamıdır. 100 m kablo (2.000 TL), 10 priz (2.500 TL) ve 2 gün işçilik (6.000 TL) için bu üç kalem 10.500 TL eder.",
    assumptions: "Anahtar, sigorta, buat, sarf ve yol bu örneğe dahil değildir; ayrıca eklenir. Teknik uygunluk fiyat hesabının dışındadır.",
    summary: ["Kabloyu kesit ve metraj bazında ayır.", "Adet kalemlerini birim maliyetle çarp.", "İşçilik gününü ve yardımcıyı ayrıca yaz."],
  },
  "teklifte-odeme-kosullari": {
    direct: "Ödeme koşulunda toplam tutarı, avansı ve kalan ödemenin hangi aşamada yapılacağını yaz. 40.000 TL'lik örnek işte %30 avans 12.000 TL, teslimde kalan ödeme 28.000 TL olur.",
    assumptions: "%30 avans bir öneri veya hukuki kural değildir. Tarafların anlaşması ve geçerli mevzuat esastır.",
    summary: ["Her aşamanın tutarını yaz.", "Teslim kilometre taşını net tanımla.", "Kapsam değişirse planı yeniden konuş."],
  },
  "pazarlikta-ne-kadar-indirim": {
    direct: "İndirim sınırın minimum marjından gelir: minimum fiyat = maliyet ÷ (1 − minimum marj). 20.000 TL maliyet ve %20 alt sınırda minimum fiyat 25.000 TL'dir; %30 hedef fiyatla (28.571 TL) arasındaki yaklaşık 3.571 TL indirim alanıdır.",
    assumptions: "Maliyet 20.000 TL, hedef marj %30, minimum marj %20 kabul edildi. Vergiler hariçtir.",
    summary: ["Önce minimum kabul marjını belirle.", "İstenen indirim 3.571 TL'yi aşıyorsa kapsamı veya ödemeyi konuş.", "İndirim sonrası kâr tutarını da gör."],
  },
  "usta-secerken-nelere-dikkat-edilmeli": {
    direct: "Usta seçerken profile, tamamlanmış işlerden gelen yorumlara, yazılı kapsama ve ödeme planına bak. Fiyat tek başına iyi bir ölçüt değildir. Kesin teklifi keşiften sonra yazılı al.",
    assumptions: "Bu yazıda fiyat rakamı yoktur; yöntem genel bir kontrol listesidir. Doğrulanmış usta rozeti kalite garantisi değildir.",
    summary: ["Profil, yorum, yazılı kapsam ve ödeme planına birlikte bak.", "Rozet kimlik ve vergi belgesinin kontrol edildiğini gösterir, kaliteyi garanti etmez.", "Ödemeyi aşamalara böl, son ödemeyi işi kontrol ettikten sonra yap."],
  },
  "teklifler-nasil-karsilastirilir": {
    direct: "Teklifleri önce aynı kapsama getir: aynı iş, aynı malzeme ve miktar, aynı tarih ve aynı ödeme koşulu. Toplam tutara ancak bundan sonra bak. Fark çıkarsa nedenini ustaya sor.",
    assumptions: "Örnekteki rakamlar yöntemi göstermek içindir, piyasa fiyatı değildir. Vergiler hariçtir.",
    summary: ["Kapsam farklıysa rakam kıyaslanamaz.", "Malzeme dahil mi, marka ve miktar ne, bunları yan yana yaz.", "Hariç işleri, tarihi ve ödeme koşulunu da karşılaştır."],
  },
  "usta-yaklasik-fiyat-nasil-alinir": {
    direct: "Karşılaştırılabilir fiyat için aynı kapsamı, aynı malzeme varsayımını ve aynı tarihi birkaç ustaya ilet. KaçaYapayım'da iş ilanı verip gelen teklifleri kalem kalem karşılaştırabilirsin; yaklaşık fiyat bağlayıcı değildir.",
    assumptions: "Örnek bir iş tarifi içindir; rakam içermez. Kesin tutar ustanın kapsamı görmesi ve yazılı teklifiyle belli olur.",
    summary: ["Ölçü, malzeme ve tarihi yaz.", "Fotoğraf ekle.", "Teklifleri toplam tutara göre değil dahil ve hariç işlere göre karşılaştır."],
  },
};

// Contextual hub: marj vs markup comparison, shown on the two strongest margin pages.
export const marjMarkupTable: GuideTable = {
  caption: "Kâr marjı ve markup farkı (20.000 TL maliyet, 8.000 TL kâr)",
  head: ["", "Kâr marjı", "Markup"],
  rows: [
    ["Neye böler", "Satış fiyatına", "Maliyete"],
    ["Formül", "Kâr ÷ satış fiyatı", "Kâr ÷ maliyet"],
    ["Örnek sonuç", "8.000 ÷ 28.000 = %28,57", "8.000 ÷ 20.000 = %40"],
    ["Hedef %30 olunca fiyat", "20.000 ÷ 0,70 = 28.571,43 TL", "20.000 × 1,30 = 26.000 TL"],
  ],
};
export const marjGuideSlugs = ["kar-marji-nasil-hesaplanir", "markup-ve-marj-farki"] as const;

// Meta descriptions, 120-155 characters. The short direct answers stay as the on-page lead.
export const guideMetaDescriptions: Record<string, string> = {
  "kar-marji-nasil-hesaplanir": "Kâr marjı nasıl hesaplanır? (Satış fiyatı − maliyet) ÷ satış fiyatı × 100 formülü, adım adım örnek ve marj ile markup farkı.",
  "is-maliyeti-nasil-hesaplanir": "İş maliyeti nasıl hesaplanır? Malzeme, işçilik, sarf ve yol giderini tek tek topla; çalışılmış örnek ve kontrol listesiyle teklife hazırlan.",
  "teklif-fiyati-nasil-belirlenir": "Teklif fiyatı nasıl belirlenir? Maliyetini bul, hedef marjına göre fiyatı hesapla; formül, örnek tablo ve teklifte yazılması gerekenler.",
  "markup-ve-marj-farki": "Markup ve marj farkı nedir? Aynı yüzde farklı fiyat verir: 20.000 TL maliyette %30 markup ile %30 marjın karşılaştırması ve formüller.",
  "iscilik-maliyeti-nasil-hesaplanir": "İşçilik maliyeti nasıl hesaplanır? Kişi sayısı, iş günü ve günlük maliyetle formül, usta ve yardımcı için çalışılmış örnek hesap.",
  "boyaci-teklifi-nasil-hazirlanir": "Boyacı teklifi nasıl hazırlanır? Alan, kat sayısı, örtücülük ve fireyle gereken boya miktarını hesapla; astar, macun ve işçilik kalemleri.",
  "elektrik-isi-nasil-fiyatlandirilir": "Elektrik işi nasıl fiyatlandırılır? Kablo, priz, sigorta, işçilik ve yol kalemlerini ayrı hesapla; örnek maliyet tablosu ve keşif listesi.",
  "teklifte-odeme-kosullari": "Teklifte ödeme koşulları nasıl yazılır? Avans, ara ödeme ve teslim ödemesini tutar ve aşamayla belirt; örnek plan ve kontrol maddeleri.",
  "pazarlikta-ne-kadar-indirim": "Pazarlıkta ne kadar indirim yapılabilir? Minimum kabul marjından alt fiyatı hesapla, indirim alanını gör ve alternatif uzlaşma yollarını öğren.",
  "usta-secerken-nelere-dikkat-edilmeli": "Usta seçerken nelere dikkat edilmeli? Profil, doğrulanmış usta rozeti, yorumlar, yazılı kapsam, ödeme planı ve garanti için kontrol listesi.",
  "teklifler-nasil-karsilastirilir": "Teklifler nasıl karşılaştırılır? Kapsam, malzeme, marka, süre ve ödeme koşulunu eşitleyerek ustaların tekliflerini adil biçimde kıyasla.",
  "usta-yaklasik-fiyat-nasil-alinir": "Ustalardan yaklaşık fiyat nasıl alınır? İşi ölçü ve fotoğrafla tarif et, aynı kapsamı birkaç ustaya gönder, teklifleri kalem kalem karşılaştır.",
};

// Three related guides per guide (internal linking); the matching calculator comes from the guide's own `related` field.
export const guideRelatedSlugs: Record<string, readonly string[]> = {
  "kar-marji-nasil-hesaplanir": ["markup-ve-marj-farki", "teklif-fiyati-nasil-belirlenir", "pazarlikta-ne-kadar-indirim"],
  "is-maliyeti-nasil-hesaplanir": ["iscilik-maliyeti-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir", "kar-marji-nasil-hesaplanir"],
  "teklif-fiyati-nasil-belirlenir": ["is-maliyeti-nasil-hesaplanir", "kar-marji-nasil-hesaplanir", "teklifte-odeme-kosullari"],
  "markup-ve-marj-farki": ["kar-marji-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir", "pazarlikta-ne-kadar-indirim"],
  "iscilik-maliyeti-nasil-hesaplanir": ["is-maliyeti-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir", "boyaci-teklifi-nasil-hazirlanir"],
  "boyaci-teklifi-nasil-hazirlanir": ["is-maliyeti-nasil-hesaplanir", "iscilik-maliyeti-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir"],
  "elektrik-isi-nasil-fiyatlandirilir": ["is-maliyeti-nasil-hesaplanir", "iscilik-maliyeti-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir"],
  "teklifte-odeme-kosullari": ["teklif-fiyati-nasil-belirlenir", "pazarlikta-ne-kadar-indirim", "usta-yaklasik-fiyat-nasil-alinir"],
  "pazarlikta-ne-kadar-indirim": ["kar-marji-nasil-hesaplanir", "teklif-fiyati-nasil-belirlenir", "teklifte-odeme-kosullari"],
  "usta-yaklasik-fiyat-nasil-alinir": ["usta-secerken-nelere-dikkat-edilmeli", "teklifler-nasil-karsilastirilir", "teklifte-odeme-kosullari"],
  "usta-secerken-nelere-dikkat-edilmeli": ["teklifler-nasil-karsilastirilir", "usta-yaklasik-fiyat-nasil-alinir", "teklifte-odeme-kosullari"],
  "teklifler-nasil-karsilastirilir": ["usta-secerken-nelere-dikkat-edilmeli", "usta-yaklasik-fiyat-nasil-alinir", "teklifte-odeme-kosullari"],
};

// "Kâr marjı hesaplama" step list shared by the guide and the calculator page. Every number follows from 20.000 TL cost and 28.600 TL price.
export const karMarjiSteps: readonly (readonly [string, string])[] = [
  ["Toplam maliyeti bul", "Malzeme, işçilik, sarf ve yolu topla. Örnekte maliyet 20.000 TL."],
  ["Satış fiyatını yaz", "Müşteriye vereceğin ya da verdiğin fiyat. Örnekte 28.600 TL."],
  ["Kârı hesapla", "Kâr = satış fiyatı − maliyet = 28.600 − 20.000 = 8.600 TL."],
  ["Kârı satış fiyatına böl", "8.600 ÷ 28.600 = 0,3007."],
  ["100 ile çarp", "0,3007 × 100 ≈ %30,07 kâr marjı."],
];
export const karMarjiSecondExample = {
  caption: "İkinci örnek: 12.500 TL maliyet, 17.500 TL satış fiyatı",
  head: ["Adım", "Hesap", "Sonuç"],
  rows: [["Kâr", "17.500 − 12.500", "5.000 TL"], ["Kâr marjı", "5.000 ÷ 17.500 × 100", "%28,57"], ["Markup", "5.000 ÷ 12.500 × 100", "%40"]],
} satisfies GuideTable;
