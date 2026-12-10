/**
 * Arabic Number to Words (Tafqeet) Utility for Commercial Invoices
 * تحويل الأرقام إلى كلمات باللغة العربية (تفقيط المبالغ)
 */

const ones = [
  '',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
];

const tens = [
  '',
  '',
  'عشرون',
  'ثلاثون',
  'أربعون',
  'خمسون',
  'ستون',
  'سبعون',
  'ثمانون',
  'تسعون',
];

const hundreds = [
  '',
  'مائة',
  'مائتان',
  'ثلاثمائة',
  'أربعمائة',
  'خمسمائة',
  'ستمائة',
  'سبعمائة',
  'ثمانمائة',
  'تسعمائة',
];

function convertThreeDigits(num: number): string {
  if (num === 0) return '';

  const h = Math.floor(num / 100);
  const remainder = num % 100;
  const parts: string[] = [];

  if (h > 0) {
    parts.push(hundreds[h]);
  }

  if (remainder > 0) {
    if (remainder < 20) {
      parts.push(ones[remainder]);
    } else {
      const o = remainder % 10;
      const t = Math.floor(remainder / 10);
      if (o > 0) {
        parts.push(`${ones[o]} و ${tens[t]}`);
      } else {
        parts.push(tens[t]);
      }
    }
  }

  return parts.join(' و ');
}

export function tafqeet(amount: number, currencyName = 'يمني'): string {
  if (amount === 0) {
    return `صفر ${currencyName}`;
  }

  const integerPart = Math.floor(Math.abs(amount));
  const decimalPart = Math.round((Math.abs(amount) - integerPart) * 100);

  const billions = Math.floor(integerPart / 1000000000);
  const millions = Math.floor((integerPart % 1000000000) / 1000000);
  const thousands = Math.floor((integerPart % 1000000) / 1000);
  const rest = integerPart % 1000;

  const parts: string[] = [];

  // Billions
  if (billions > 0) {
    if (billions === 1) {
      parts.push('مليار');
    } else if (billions === 2) {
      parts.push('ملياران');
    } else if (billions >= 3 && billions <= 10) {
      parts.push(`${convertThreeDigits(billions)} مليارات`);
    } else {
      parts.push(`${convertThreeDigits(billions)} مليار`);
    }
  }

  // Millions
  if (millions > 0) {
    if (millions === 1) {
      parts.push('مليون');
    } else if (millions === 2) {
      parts.push('مليونان');
    } else if (millions >= 3 && millions <= 10) {
      parts.push(`${convertThreeDigits(millions)} ملايين`);
    } else {
      parts.push(`${convertThreeDigits(millions)} مليون`);
    }
  }

  // Thousands
  if (thousands > 0) {
    if (thousands === 1) {
      parts.push('ألف');
    } else if (thousands === 2) {
      parts.push('ألفان');
    } else if (thousands >= 3 && thousands <= 10) {
      parts.push(`${convertThreeDigits(thousands)} آلاف`);
    } else {
      parts.push(`${convertThreeDigits(thousands)} ألف`);
    }
  }

  // Rest
  if (rest > 0) {
    parts.push(convertThreeDigits(rest));
  }

  let result = parts.join(' و ');

  if (currencyName) {
    result += ` ${currencyName}`;
  }

  if (decimalPart > 0) {
    result += ` و ${convertThreeDigits(decimalPart)} فلساً / هللة`;
  }

  return `${result} فقط لا غير`;
}

/**
 * Format date with Arabic day name (e.g. "07-09-2026 الإثنين")
 */
export function formatDateWithDay(dateString?: string): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  
  // Format as DD-MM-YYYY
  let dayNum = d.getDate();
  let monthNum = d.getMonth() + 1;
  const yearNum = d.getFullYear();

  // If dateString is in "YYYY-MM-DD", extract directly to preserve input
  const parts = dateString.split('-');
  let formattedDate = `${dayNum < 10 ? '0' + dayNum : dayNum}-${monthNum < 10 ? '0' + monthNum : monthNum}-${yearNum}`;
  let dayName = days[d.getDay()] || '';

  if (parts.length === 3) {
    formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    // Recalculate Day
    const parsedDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    dayName = days[parsedDate.getDay()] || '';
  }

  return `${formattedDate} ${dayName}`;
}
