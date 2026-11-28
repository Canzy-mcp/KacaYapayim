// Turkish copy per marketplace notice event. Events missing here are never sent out of app.
export type NoticeCopy = { title: string; body: string; cta: string };

export const NOTICE_COPY: Record<string, NoticeCopy> = {
  direct: { title: "Sana özel iş çağrısı geldi", body: "Bir müşteri seni doğrudan çağırdı.", cta: "Talebi aç" },
  match: { title: "Bölgende yeni bir iş talebi var", body: "Hizmet verdiğin bölgede yeni bir talep açıldı. İlk teklif veren öne çıkar.", cta: "Talebi incele" },
  offer: { title: "Talebine yeni teklif geldi", body: "Bir usta talebin için teklif gönderdi.", cta: "Teklifi incele" },
  withdraw: { title: "Bir usta teklifini geri çekti", body: "Talebindeki tekliflerden biri geri çekildi.", cta: "Talebi aç" },
  award: { title: "Teklifin kabul edildi", body: "Müşteri teklifini seçti. İşi başlatmak için talebi aç.", cta: "Talebi aç" },
  not_selected: { title: "Müşteri başka bir usta seçti", body: "Bu talep için teklifin seçilmedi.", cta: "Talebi aç" },
  message: { title: "Yeni mesajın var", body: "Talebinle ilgili yeni bir mesaj geldi.", cta: "Mesajı oku" },
  address: { title: "Adres bilgisi güncellendi", body: "Talebin adres paylaşımı değişti.", cta: "Talebi aç" },
  appointment: { title: "Randevu önerisi var", body: "Talebin için yeni bir randevu zamanı önerildi.", cta: "Randevuyu gör" },
  confirm_appointment: { title: "Randevu onaylandı", body: "Talebinin randevusu onaylandı.", cta: "Randevuyu gör" },
  start: { title: "İş başladı", body: "Talebindeki iş başlatıldı.", cta: "Talebi aç" },
  finish: { title: "İş tamamlandı olarak bildirildi", body: "Usta işi bitirdi. Onayın bekleniyor.", cta: "Talebi aç" },
  complete: { title: "İş tamamlandı", body: "Talebindeki iş tamamlandı olarak kapatıldı.", cta: "Talebi aç" },
  reopen: { title: "İş yeniden açıldı", body: "Müşteri işi yeniden açtı.", cta: "Talebi aç" },
  cancel: { title: "Talep iptal edildi", body: "Talebin durumu iptal olarak değişti.", cta: "Talebi aç" },
  decline: { title: "Çağrın reddedildi", body: "Çağırdığın usta bu talebi kabul etmedi.", cta: "Talebi aç" },
  review: { title: "Yeni değerlendirme aldın", body: "Bir müşteri işin için değerlendirme yazdı.", cta: "Talebi aç" },
};

export const NOTICE_EVENTS = Object.keys(NOTICE_COPY);

export function requestPath(requestId: string) {
  return `/talepler/${requestId}`;
}
