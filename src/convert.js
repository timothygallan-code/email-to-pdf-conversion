const fs = require("fs");
const path = require("path");
const MsgReader = require("@kenjiuno/msgreader").default;
const PDFDocument = require("pdfkit");

function formatDate(dateStr) {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleString();
  } catch {
    return dateStr;
  }
}

function stripHtml(html) {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function convertMsgToPdf(msgPath, outputPath) {
  return new Promise((resolve, reject) => {
    const msgBuffer = fs.readFileSync(msgPath);
    const reader = new MsgReader(msgBuffer);
    const msg = reader.getFileData();

    const subject = msg.subject || "(No Subject)";
    const from = msg.senderName || msg.senderEmail || "Unknown";
    const recipients = (msg.recipients || [])
      .map((r) => r.name || r.email)
      .join(", ") || "N/A";
    const date = formatDate(
      msg.headers?.match?.(/Date:\s*(.+)/i)?.[1] || msg.creationTime
    );
    const bodyText = msg.body || stripHtml(msg.bodyHtml) || "";
    const attachments = msg.attachments || [];

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);

    // Header line
    doc
      .moveTo(50, doc.y)
      .strokeColor("#0078d4")
      .lineWidth(2)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.5);

    // Subject
    doc.fontSize(16).font("Helvetica-Bold").text(subject);
    doc.moveDown(0.5);

    // Metadata
    doc.fontSize(10).font("Helvetica").fillColor("#555");
    doc.text(`From:  ${from}`);
    doc.text(`To:    ${recipients}`);
    doc.text(`Date:  ${date}`);

    if (attachments.length > 0) {
      const names = attachments
        .map((a) => a.fileName || a.name || "unnamed")
        .join(", ");
      doc.text(`Attachments (${attachments.length}): ${names}`);
    }

    doc.moveDown(0.5);
    doc
      .moveTo(50, doc.y)
      .strokeColor("#ccc")
      .lineWidth(1)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.5);

    // Body
    doc.fontSize(11).font("Helvetica").fillColor("#222");
    if (bodyText) {
      doc.text(bodyText, { width: 495, align: "left" });
    } else {
      doc.font("Helvetica-Oblique").text("(No content)");
    }

    doc.end();
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
}

module.exports = { convertMsgToPdf };
