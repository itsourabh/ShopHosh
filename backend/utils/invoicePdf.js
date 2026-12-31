const PDFDocument = require('pdfkit');

const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
}).format(Number(amount) || 0);

const formatDate = (date) => new Date(date || Date.now()).toLocaleDateString('en-IN');

const generateInvoicePdf = (order, user, payment, settings = {}) => new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: 'A4', margin: 42 });
    const chunks = [];
    const pageWidth = document.page.width;
    const pageHeight = document.page.height;
    const margin = 42;
    const contentWidth = pageWidth - margin * 2;
    const footerHeight = 68;
    const blue = '#17647a';
    const dark = '#203b48';
    const muted = '#64747c';
    const columns = [38, 226, 58, 88, contentWidth - 410];

    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);

    const drawHeader = (continued = false) => {
        document.save();
        document.rect(0, 0, pageWidth, 102).fill(blue);
        document.fillColor('#ffffff').font('Helvetica-Bold').fontSize(27)
            .text(continued ? 'INVOICE (CONTINUED)' : 'INVOICE', margin, 34, { width: 290 });
        document.font('Helvetica-Bold').fontSize(12)
            .text(settings.siteName || 'ShopHosh', pageWidth - 242, 25, { width: 200, align: 'right' });
        document.font('Helvetica').fontSize(9)
            .text(settings.siteTagline || 'GOOD FINDS, EVERY DAY', pageWidth - 242, 43, { width: 200, align: 'right' });
        const invoiceEmail = settings.invoiceEmail || process.env.EMAIL_USER;
        if (invoiceEmail) {
            document.text(invoiceEmail, pageWidth - 242, 60, { width: 200, align: 'right' });
        }
        if (settings.invoicePhone) {
            document.text(settings.invoicePhone, pageWidth - 242, 74, { width: 200, align: 'right' });
        }
        document.restore();
    };

    const drawFooter = () => {
        document.save();
        document.rect(0, pageHeight - footerHeight, pageWidth, footerHeight).fill(blue);
        document.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9)
            .text('Thank you for shopping with ShopHosh!', margin, pageHeight - footerHeight + 10, {
                width: contentWidth,
                align: 'center',
                lineBreak: false
            });
        document.restore();
    };

    const drawTableHeader = (top) => {
        const height = 26;
        document.save();
        document.rect(margin, top, contentWidth, height).fill('#e8eef0');
        document.fillColor(dark).font('Helvetica-Bold').fontSize(8);
        const labels = ['Item', 'Description', 'Qty', 'Rate', 'Amount'];
        let x = margin;
        labels.forEach((label, index) => {
            document.text(label, x + 5, top + 8, {
                width: columns[index] - 10,
                align: index > 1 ? 'right' : 'left'
            });
            x += columns[index];
        });
        document.restore();
        return top + height;
    };

    const startContinuationPage = () => {
        drawFooter();
        document.addPage({ size: 'A4', margin });
        drawHeader(true);
        return drawTableHeader(122);
    };

    drawHeader();

    let leftY = 122;
    document.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('INVOICE NO.', margin, leftY);
    document.fillColor(dark).font('Helvetica').fontSize(9).text(String(order._id), margin, leftY + 13, { width: 245 });
    leftY += 34;
    document.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('DATE OF ISSUE', margin, leftY);
    document.fillColor(dark).font('Helvetica').fontSize(9).text(formatDate(order.createdAt), margin, leftY + 13);
    leftY += 34;
    document.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('PAYMENT', margin, leftY);
    const isCashOnDelivery = order.paymentMethod === 'cash_on_delivery'
        || payment?.method === 'cash_on_delivery';
    const isPaid = order.paymentStatus === 'paid' || order.paymentId === 'completed'
        || payment?.status === 'paid';
    const paymentDescription = isCashOnDelivery
        ? isPaid ? 'Cash on delivery - paid' : 'Cash on delivery - due on delivery'
        : isPaid
            ? `Paid${payment?.razorpayPaymentId ? ` - ${payment.razorpayPaymentId}` : ''}`
            : 'Pending';
    document.fillColor(dark).font('Helvetica').fontSize(9)
        .text(paymentDescription, margin, leftY + 13, { width: 245 });

    const billWidth = 220;
    const billX = pageWidth - margin - billWidth;
    let billY = 122;
    document.fillColor(dark).font('Helvetica-Bold').fontSize(9)
        .text('BILL TO', billX, billY, { width: billWidth, align: 'right' });
    billY += 17;
    document.fillColor(dark).font('Helvetica-Bold').fontSize(9)
        .text(user.name || 'Customer', billX, billY, { width: billWidth, align: 'right' });
    billY += 14;
    document.fillColor(muted).font('Helvetica').fontSize(8)
        .text(order.shippingAddress || user.address || 'Shipping address not provided', billX, billY, {
            width: billWidth,
            align: 'right'
        });
    billY = document.y + 3;
    document.text(user.email || '', billX, billY, { width: billWidth, align: 'right' });
    if (user.mobileNumber) {
        billY = document.y + 3;
        document.text(user.mobileNumber, billX, billY, { width: billWidth, align: 'right' });
    }

    let y = Math.max(leftY + 30, document.y) + 18;
    document.moveTo(margin, y).lineTo(pageWidth - margin, y).lineWidth(0.8).stroke('#8b999f');
    y = drawTableHeader(y + 12);

    const items = order.items || [];
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    items.forEach((item, index) => {
        const rowHeight = 31;
        if (y + rowHeight > pageHeight - footerHeight - 20) {
            y = startContinuationPage();
        }
        if (index % 2 === 0) {
            document.save();
            document.rect(margin, y, contentWidth, rowHeight).fill('#f7f9fa');
            document.restore();
        }
        const values = [
            String(index + 1),
            item.name,
            String(item.quantity),
            formatCurrency(item.unitPrice),
            formatCurrency(item.unitPrice * item.quantity)
        ];
        let x = margin;
        values.forEach((value, columnIndex) => {
            document.fillColor(dark).font('Helvetica').fontSize(8)
                .text(value, x + 5, y + 10, {
                    width: columns[columnIndex] - 10,
                    height: 13,
                    ellipsis: true,
                    lineBreak: false,
                    align: columnIndex > 1 ? 'right' : 'left'
                });
            x += columns[columnIndex];
        });
        document.moveTo(margin, y + rowHeight).lineTo(pageWidth - margin, y + rowHeight)
            .lineWidth(0.4).stroke('#d7dfe2');
        y += rowHeight;
    });

    const summaryHeight = 60;
    if (y + summaryHeight > pageHeight - footerHeight - 18) {
        drawFooter();
        document.addPage({ size: 'A4', margin });
        drawHeader(true);
        y = 122;
    }
    y += 14;
    const valueX = pageWidth - margin - 132;
    document.fillColor(muted).font('Helvetica').fontSize(9).text('Subtotal', valueX, y, { width: 78 });
    document.fillColor(dark).text(formatCurrency(subtotal), valueX + 78, y, { width: 54, align: 'right' });
    y += 19;
    document.moveTo(valueX, y - 5).lineTo(pageWidth - margin, y - 5).lineWidth(0.7).stroke('#8b999f');
    document.fillColor(dark).font('Helvetica-Bold').fontSize(10)
        .text(isCashOnDelivery && !isPaid ? 'Total due' : 'Total paid', valueX, y, { width: 78 });
    document.fillColor(blue).text(formatCurrency(order.total), valueX + 78, y, { width: 54, align: 'right' });

    drawFooter();
    document.end();
});

module.exports = generateInvoicePdf;
