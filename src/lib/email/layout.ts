// Table-based transactional e-mail layout. Every dynamic string is HTML-escaped.
export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const SUPPORT = "destek@kacayapayim.com";

export function appUrl() {
  return (process.env.APP_URL || "https://kacayapayim.com").trim().replace(/\/+$/, "");
}

export function renderEmail(o: { preheader: string; title: string; paragraphs: string[]; cta?: { label: string; url: string }; footnote?: string }): { html: string; text: string } {
  const base = appUrl();
  const settings = `${base}/talepler/hesap`;
  const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const paragraphs = o.paragraphs.map(p => `<p style="margin:0 0 14px;font-size:16px;line-height:24px;color:#1f1b16;">${escapeHtml(p)}</p>`).join("");
  const cta = o.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px;"><tr><td bgcolor="#1554f0" style="border-radius:8px;"><a href="${escapeHtml(o.cta.url)}" style="display:inline-block;padding:12px 22px;${font}font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(o.cta.label)}</a></td></tr></table>`
    : "";
  const footnote = o.footnote ? `<p style="margin:0 0 14px;font-size:13px;line-height:20px;color:#6b6862;">${escapeHtml(o.footnote)}</p>` : "";
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(o.title)}</title></head>
<body style="margin:0;padding:0;background:#f5f2ec;${font}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f5f2ec;">${escapeHtml(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f2ec"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td style="padding:0 4px 14px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:10px;"><img src="${escapeHtml(base)}/brand/logo.png" width="32" height="32" alt="KaçaYapayım logosu" style="display:block;border:0;"></td>
<td style="${font}font-size:20px;font-weight:700;color:#1f1b16;">KaçaYapayım</td></tr></table></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e3ded3;border-radius:12px;border-top:4px solid #f2c230;padding:28px 24px;${font}">
<h1 style="margin:0 0 16px;font-size:22px;line-height:28px;color:#1f1b16;">${escapeHtml(o.title)}</h1>
${paragraphs}${cta}${footnote}</td></tr>
<tr><td style="padding:16px 4px 0;${font}font-size:12px;line-height:18px;color:#6b6862;">Bu e-postayı KaçaYapayım hesabınızdaki bildirimler nedeniyle aldınız.<br>
<a href="${escapeHtml(settings)}" style="color:#6b6862;">Bildirim ayarları</a> · <a href="mailto:${SUPPORT}" style="color:#6b6862;">${SUPPORT}</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [o.title, "", ...o.paragraphs, ...(o.cta ? ["", `${o.cta.label}: ${o.cta.url}`] : []), ...(o.footnote ? ["", o.footnote] : []),
    "", "Bu e-postayı KaçaYapayım hesabınızdaki bildirimler nedeniyle aldınız.", `Bildirim ayarları: ${settings}`, SUPPORT].join("\n");
  return { html, text };
}
