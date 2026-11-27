import { formatIDR } from "@/lib/pricing";
import type { QuotationViewModel } from "@/lib/quotation-document";

function wrapText(
  text: string,
  measure: (str: string) => number,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateQuotationPdfBytes(
  vm: QuotationViewModel
): Promise<Uint8Array> {
  const [{ PDFDocument, rgb, degrees }, fontkitMod] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
  ]);
  const fontkit = fontkitMod.default ?? fontkitMod;

  const [displayBytes, bodyRegBytes, bodySemiBytes, bodyBoldBytes, logoPngBytes] = await Promise.all([
    fetch("/fonts/SpaceGrotesk-Bold.ttf").then((r) => r.arrayBuffer()),
    fetch("/fonts/PlusJakartaSans-Regular.ttf").then((r) => r.arrayBuffer()),
    fetch("/fonts/PlusJakartaSans-SemiBold.ttf").then((r) => r.arrayBuffer()),
    fetch("/fonts/PlusJakartaSans-Bold.ttf").then((r) => r.arrayBuffer()),
    fetch("/brand/logomark-pdf.png")
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null),
  ]);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit as Parameters<typeof doc.registerFontkit>[0]);

  const fontDisplay = await doc.embedFont(displayBytes);
  const fontRegular = await doc.embedFont(bodyRegBytes);
  const fontSemi = await doc.embedFont(bodySemiBytes);
  const fontBold = await doc.embedFont(bodyBoldBytes);
  const logoImage = logoPngBytes ? await doc.embedPng(logoPngBytes) : null;

  const ink = rgb(23 / 255, 37 / 255, 54 / 255); // #172536
  const muted = rgb(87 / 255, 91 / 255, 97 / 255); // #575B61
  const terracotta = rgb(189 / 255, 62 / 255, 34 / 255); // #BD3E22
  const orange = rgb(253 / 255, 150 / 255, 83 / 255); // #FD9653
  const cream = rgb(253 / 255, 232 / 255, 211 / 255); // #FDE8D3
  const softSlate = rgb(245 / 255, 246 / 255, 247 / 255); // #F5F6F7
  const lineGray = rgb(206 / 255, 208 / 255, 212 / 255);
  const blueAccent = rgb(41 / 255, 88 / 255, 168 / 255); // #2958A8

  const W = 595.28; // A4 pt
  const H = 841.89;
  const spineX = 38;
  const leftX = 56;
  const rightX = 555;
  const contentW = rightX - leftX;

  const drawSpineAndChrome = (page: ReturnType<typeof doc.addPage>, pageLabel: string) => {
    page.drawLine({
      start: { x: spineX, y: 36 },
      end: { x: spineX, y: H - 36 },
      thickness: 0.75,
      color: lineGray,
    });
    page.drawCircle({ x: spineX, y: H - 36, size: 2.5, color: terracotta });
    page.drawCircle({ x: spineX, y: 36, size: 2.5, color: terracotta });

    page.drawText(`${vm.spineText} · ${pageLabel}`, {
      x: 24,
      y: 68,
      size: 7.5,
      font: fontBold,
      color: muted,
      rotate: degrees(90),
    });

    // Top-right studio logomark (compressed PNG, fallback to vector split emblem)
    const lx = rightX - 26;
    const ly = H - 56;
    if (logoImage) {
      page.drawImage(logoImage, {
        x: lx,
        y: ly,
        width: 26,
        height: 24,
      });
    } else {
      page.drawRectangle({
        x: lx,
        y: ly,
        width: 24,
        height: 24,
        color: softSlate,
        borderColor: lineGray,
        borderWidth: 0.5,
      });
      page.drawSvgPath("M 0 0 L 20 0 L 0 20 Z", {
        x: lx + 2,
        y: ly + 22,
        color: ink,
      });
      page.drawSvgPath("M 20 20 L 20 2 L 2 20 Z", {
        x: lx + 2,
        y: ly + 22,
        color: terracotta,
      });
    }
  };

  // ==================== PAGE 1 ====================
  const p1 = doc.addPage([W, H]);
  drawSpineAndChrome(p1, "PAGE 01/02");

  // Masthead
  p1.drawText("quotation", {
    x: leftX,
    y: H - 66,
    size: 30,
    font: fontDisplay,
    color: ink,
  });
  const qW = fontDisplay.widthOfTextAtSize("quotation", 30);
  p1.drawText(".", {
    x: leftX + qW + 1,
    y: H - 66,
    size: 30,
    font: fontDisplay,
    color: orange,
  });

  p1.drawText("Kode Pagi Studio", {
    x: rightX - 30 - fontDisplay.widthOfTextAtSize("Kode Pagi Studio", 12),
    y: H - 46,
    size: 12,
    font: fontDisplay,
    color: ink,
  });
  p1.drawText("rifai.aryo@gmail.com  ·  +62 878-7374-5650", {
    x: rightX - 30 - fontRegular.widthOfTextAtSize("rifai.aryo@gmail.com  ·  +62 878-7374-5650", 8),
    y: H - 58,
    size: 8,
    font: fontRegular,
    color: muted,
  });
  p1.drawText("instagram.com/rfrynnt  ·  kodepagistudio.com", {
    x: rightX - 30 - fontRegular.widthOfTextAtSize("instagram.com/rfrynnt  ·  kodepagistudio.com", 8),
    y: H - 69,
    size: 8,
    font: fontRegular,
    color: muted,
  });

  // Sunrise Horizon segmented bar
  const barY = H - 86;
  p1.drawRectangle({ x: leftX, y: barY, width: contentW * 0.6, height: 2.2, color: ink });
  p1.drawRectangle({ x: leftX + contentW * 0.6, y: barY, width: contentW * 0.28, height: 2.2, color: orange });
  p1.drawRectangle({ x: leftX + contentW * 0.88, y: barY, width: contentW * 0.12, height: 2.2, color: terracotta });

  // Recipient & Quote Meta block
  let y = H - 114;
  p1.drawText(vm.locale === "id" ? "DITUJUKAN KEPADA" : "PREPARED FOR", {
    x: leftX,
    y,
    size: 7.5,
    font: fontBold,
    color: muted,
  });
  p1.drawText(vm.locale === "id" ? "REFERENSI PENAWARAN" : "QUOTE REFERENCE", {
    x: leftX + 310,
    y,
    size: 7.5,
    font: fontBold,
    color: muted,
  });

  y -= 16;
  p1.drawText(vm.recipientTitle.slice(0, 48), {
    x: leftX,
    y,
    size: 13,
    font: fontDisplay,
    color: ink,
  });
  p1.drawText(`#${vm.referenceCode}`, {
    x: leftX + 310,
    y,
    size: 13,
    font: fontDisplay,
    color: blueAccent,
  });

  if (vm.recipientSubtitle) {
    y -= 13;
    p1.drawText(vm.recipientSubtitle.slice(0, 48), {
      x: leftX,
      y,
      size: 9.5,
      font: fontRegular,
      color: muted,
    });
  } else {
    y -= 6;
  }

  p1.drawText(
    vm.locale === "id"
      ? `Terbit: ${vm.issueDateText} · Berlaku s/d: ${vm.expiryDateText}`
      : `Issued: ${vm.issueDateText} · Valid until: ${vm.expiryDateText}`,
    {
      x: leftX + 310,
      y,
      size: 8,
      font: fontRegular,
      color: muted,
    }
  );

  // Executive Summary Paragraph
  y -= 24;
  const summaryLines = wrapText(
    vm.executiveSummary,
    (s) => fontRegular.widthOfTextAtSize(s, 9.5),
    contentW
  ).slice(0, 4);
  for (const line of summaryLines) {
    p1.drawText(line, { x: leftX, y, size: 9.5, font: fontRegular, color: ink });
    y -= 13.5;
  }

  // Table Header
  y -= 12;
  p1.drawText(vm.locale === "id" ? "DESKRIPSI" : "DESCRIPTION", { x: leftX, y, size: 8, font: fontBold, color: muted });
  p1.drawText("QTY", { x: leftX + 310, y, size: 8, font: fontBold, color: muted });
  p1.drawText(vm.locale === "id" ? "HARGA" : "PRICE", { x: leftX + 365, y, size: 8, font: fontBold, color: muted });
  p1.drawText("TOTAL", { x: rightX - fontBold.widthOfTextAtSize("TOTAL", 8), y, size: 8, font: fontBold, color: muted });
  y -= 6;
  p1.drawLine({ start: { x: leftX, y }, end: { x: rightX, y }, thickness: 1, color: terracotta });

  // Table Rows
  for (const item of vm.lineItems.slice(0, 7)) {
    y -= 17;
    p1.drawText(item.title.slice(0, 48), {
      x: leftX,
      y,
      size: 9.5,
      font: fontBold,
      color: item.isAccent ? terracotta : ink,
    });
    p1.drawText(item.qtyLabel, { x: leftX + 310, y, size: 9, font: fontRegular, color: ink });
    const unitTxt = formatIDR(item.unitPrice).replace(/\u00a0/g, " ");
    const totalTxt = formatIDR(item.lineTotal).replace(/\u00a0/g, " ");
    p1.drawText(unitTxt, { x: leftX + 365, y, size: 9, font: fontRegular, color: ink });
    p1.drawText(totalTxt, {
      x: rightX - fontSemi.widthOfTextAtSize(totalTxt, 9),
      y,
      size: 9,
      font: fontSemi,
      color: ink,
    });

    y -= 11;
    const subLines = wrapText(
      item.subtitle,
      (s) => fontRegular.widthOfTextAtSize(s, 8),
      290
    ).slice(0, 2);
    for (const sline of subLines) {
      p1.drawText(sline, { x: leftX + 4, y, size: 8, font: fontRegular, color: muted });
      y -= 10;
    }
    p1.drawLine({ start: { x: leftX, y }, end: { x: rightX, y }, thickness: 0.4, color: lineGray });
  }

  // Totals Box
  y -= 18;
  const subLabel = "Subtotal";
  const subAmt = formatIDR(vm.subtotal).replace(/\u00a0/g, " ");
  p1.drawText(subLabel, { x: leftX + 310, y, size: 9, font: fontRegular, color: muted });
  p1.drawText(subAmt, { x: rightX - fontRegular.widthOfTextAtSize(subAmt, 9), y, size: 9, font: fontRegular, color: ink });

  y -= 14;
  const taxLabel = vm.locale === "id" ? "Pajak (Non-PKP)" : "Tax (Excluded)";
  p1.drawText(taxLabel, { x: leftX + 310, y, size: 9, font: fontRegular, color: muted });
  p1.drawText("-", { x: rightX - 6, y, size: 9, font: fontRegular, color: muted });

  y -= 28;
  p1.drawRectangle({ x: leftX + 295, y: y - 7, width: rightX - (leftX + 295), height: 28, color: cream });
  p1.drawText(vm.locale === "id" ? "TOTAL INVESTASI" : "TOTAL INVESTMENT", {
    x: leftX + 305,
    y: y + 3,
    size: 8.5,
    font: fontBold,
    color: ink,
  });
  const finalTxt = formatIDR(vm.total).replace(/\u00a0/g, " ");
  p1.drawText(finalTxt, {
    x: rightX - 8 - fontDisplay.widthOfTextAtSize(finalTxt, 13),
    y: y + 2,
    size: 13,
    font: fontDisplay,
    color: ink,
  });

  // Payment Terms & Delivery Notes
  y -= 30;
  p1.drawText(vm.locale === "id" ? "CATATAN & TERMIN PEMBAYARAN" : "NOTES & PAYMENT TERMS", {
    x: leftX,
    y,
    size: 8,
    font: fontBold,
    color: ink,
  });
  y -= 13;
  const deliveryUnit = vm.locale === "id" ? "hari kerja" : "working days";
  p1.drawText(
    `- ${vm.locale === "id" ? "Estimasi pengerjaan" : "Estimated delivery"}: ${vm.deliveryDays} ${deliveryUnit} (${vm.paymentTermLabel}).`,
    { x: leftX, y, size: 8.5, font: fontRegular, color: muted }
  );
  for (const tranche of vm.tranches) {
    y -= 12;
    const amtTxt = formatIDR(tranche.amount).replace(/\u00a0/g, " ");
    p1.drawText(`- ${tranche.label}: ${amtTxt} (${tranche.percent}%)`, {
      x: leftX,
      y,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
  }

  // Signature Footer on Page 1
  p1.drawText("Rifai Aryo", { x: rightX - 110, y: 78, size: 10.5, font: fontDisplay, color: ink });
  p1.drawText("Kode Pagi Studio", { x: rightX - 110, y: 65, size: 8.5, font: fontRegular, color: muted });
  p1.drawLine({ start: { x: rightX - 110, y: 95 }, end: { x: rightX, y: 95 }, thickness: 0.6, color: lineGray });
  if (vm.quoteUrl) {
    p1.drawText(vm.quoteUrl, { x: leftX, y: 65, size: 8, font: fontSemi, color: blueAccent });
  }

  // ==================== PAGE 2 ====================
  const p2 = doc.addPage([W, H]);
  drawSpineAndChrome(p2, "PAGE 02/02");

  p2.drawText("execution roadmap.", {
    x: leftX,
    y: H - 62,
    size: 22,
    font: fontDisplay,
    color: ink,
  });
  p2.drawText(
    `${vm.lineItems[0]?.title || ""} · ${vm.deliveryDays} ${deliveryUnit}`,
    { x: leftX, y: H - 80, size: 9.5, font: fontSemi, color: blueAccent }
  );

  let y2 = H - 112;
  for (const step of vm.roadmapSteps) {
    p2.drawText(
      `${step.index}. ${step.label} (${vm.locale === "id" ? "Hari" : "Days"} ${step.startDay}–${step.endDay}, ${step.days} ${vm.locale === "id" ? "hk" : "wd"})`,
      { x: leftX, y: y2, size: 10, font: fontBold, color: ink }
    );
    y2 -= 14;
    for (const bullet of step.bullets.slice(0, 4)) {
      const bLines = wrapText(
        `• ${bullet}`,
        (s) => fontRegular.widthOfTextAtSize(s, 8.8),
        contentW - 14
      ).slice(0, 2);
      for (const bl of bLines) {
        p2.drawText(bl, { x: leftX + 12, y: y2, size: 8.8, font: fontRegular, color: muted });
        y2 -= 12;
      }
    }
    y2 -= 8;
    if (y2 < 120) break;
  }

  // Deliverables Summary Footer Band on Page 2
  if (vm.deliverables.length > 0 && y2 > 90) {
    p2.drawLine({ start: { x: leftX, y: y2 }, end: { x: rightX, y: y2 }, thickness: 0.6, color: lineGray });
    y2 -= 16;
    p2.drawText(vm.locale === "id" ? "HASIL KERJA UTAMA" : "INCLUDED DELIVERABLES", {
      x: leftX,
      y: y2,
      size: 8.5,
      font: fontBold,
      color: ink,
    });
    y2 -= 13;
    p2.drawText(vm.deliverables.join(" · "), {
      x: leftX,
      y: y2,
      size: 8.5,
      font: fontRegular,
      color: muted,
      maxWidth: contentW,
      lineHeight: 12,
    });
  }

  return await doc.save();
}

