/**
 * Ready-to-send WhatsApp & Email message templates in Hinglish, English & Hindi.
 */

export const MESSAGE_TYPES = [
  { id: 'fee', label: 'Fee Due Reminder' },
  { id: 'absent', label: 'Absent Today' },
  { id: 'low_attendance', label: 'Low Attendance' },
  { id: 'result_alert', label: 'Result / Weak Subject' },
  { id: 'topper', label: 'Topper Appreciation' },
  { id: 'homework', label: 'Homework Update' },
  { id: 'ptm', label: 'PTM / Exam Notice' },
];

export function buildMessage({
  type,
  student = {},
  schoolName = 'My Smart School',
  senderName = 'School Office',
  language = 'Hinglish',
  customNote = '',
}) {
  const name = student.name || 'Student';
  const cls = student.className ? ` (${student.className})` : '';
  const due = student.feeDue ? `₹${student.feeDue}` : 'pending amount';
  const att = student.attendance !== null && student.attendance !== undefined ? `${student.attendance}%` : 'low';
  const pct = student.percentage !== null && student.percentage !== undefined ? `${student.percentage}%` : '';
  const weak = student.weakSubjects?.length ? student.weakSubjects.join(', ') : 'few subjects';
  const extra = customNote?.trim() ? `\n\n${customNote.trim()}` : '';

  if (language === 'Hindi') {
    const map = {
      fee: {
        subject: `शुल्क भुगतान अनुस्मारक - ${name}`,
        body: `आदरणीय अभिभावक,\n\n${schoolName} से सूचित किया जाता है कि आपके बच्चे *${name}*${cls} की स्कूल फीस *${due}* बकाया है। कृपया जल्द से जल्द जमा कराने की कृपा करें।${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
      absent: {
        subject: `अनुपस्थिति सूचना - ${name}`,
        body: `आदरणीय अभिभावक,\n\nआपका बच्चा *${name}*${cls} आज स्कूल में अनुपस्थित है। कृपया अनुपस्थिति का कारण बताएं।${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
      low_attendance: {
        subject: `कम उपस्थिति चेतावनी - ${name}`,
        body: `आदरणीय अभिभावक,\n\n*${name}*${cls} की वर्तमान उपस्थिति केवल *${att}* है, जो आवश्यक 75% से कम है। कृपया नियमित रूप से स्कूल भेजें।${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
      result_alert: {
        subject: `परीक्षा परिणाम अपडेट - ${name}`,
        body: `आदरणीय अभिभावक,\n\n*${name}*${cls} का हालिया परिणाम ${pct ? `*${pct}*` : ''} रहा। इन विषयों में अतिरिक्त ध्यान की आवश्यकता है: *${weak}*। कृपया शिक्षक से संपर्क करें।${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
      topper: {
        subject: `बधाई! उत्कृष्ट प्रदर्शन - ${name}`,
        body: `आदरणीय अभिभावक,\n\nहमें खुशी है कि आपके बच्चे *${name}*${cls} ने परीक्षा में *${pct}* अंक प्राप्त कर शानदार प्रदर्शन किया है। हार्दिक बधाई!${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
      homework: {
        subject: `आज का होमवर्क - ${name}`,
        body: `आदरणीय अभिभावक,\n\n*${name}*${cls} के लिए आज का होमवर्क अपडेट भेजा जा रहा है। कृपया समय पर पूरा करवाएं।${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
      ptm: {
        subject: `महत्वपूर्ण सूचना / PTM - ${schoolName}`,
        body: `आदरणीय अभिभावक,\n\n${schoolName} में आगामी PTM / परीक्षा के संबंध में आपकी उपस्थिति आवश्यक है।${extra}\n\nसादर,\n${senderName}\n${schoolName}`,
      },
    };
    return map[type] || map.ptm;
  }

  if (language === 'English') {
    const map = {
      fee: {
        subject: `Fee Payment Reminder - ${name}`,
        body: `Dear Parent,\n\nThis is a gentle reminder from ${schoolName} that the school fee of *${due}* is pending for *${name}*${cls}. Kindly clear the dues at the earliest.${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
      absent: {
        subject: `Absence Alert - ${name}`,
        body: `Dear Parent,\n\nYour child *${name}*${cls} is marked absent today at ${schoolName}. Kindly inform us of the reason for absence.${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
      low_attendance: {
        subject: `Low Attendance Alert - ${name}`,
        body: `Dear Parent,\n\n*${name}*'s${cls} current attendance is *${att}*, which is below the required 75% threshold. Please ensure regular attendance.${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
      result_alert: {
        subject: `Academic Support Needed - ${name}`,
        body: `Dear Parent,\n\nIn the recent assessment, *${name}*${cls} scored ${pct ? `*${pct}*` : ''} and needs extra attention in: *${weak}*. Please connect with the class teacher to plan improvement.${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
      topper: {
        subject: `Congratulations! Top Performer - ${name}`,
        body: `Dear Parent,\n\nHeartiest congratulations! Your child *${name}*${cls} delivered an outstanding performance with *${pct}* in the recent exam. Keep shining!${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
      homework: {
        subject: `Daily Homework Update - ${name}`,
        body: `Dear Parent,\n\nPlease ensure *${name}*${cls} completes today's assigned homework and brings the notebooks tomorrow.${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
      ptm: {
        subject: `Important School Notice / PTM - ${schoolName}`,
        body: `Dear Parent,\n\nGreetings from ${schoolName}. Your presence is requested for the upcoming PTM / school schedule.${extra}\n\nRegards,\n${senderName}\n${schoolName}`,
      },
    };
    return map[type] || map.ptm;
  }

  // Default: Hinglish
  const map = {
    fee: {
      subject: `Fee Reminder - ${name} (${schoolName})`,
      body: `Namaste Parent,\n\n${schoolName} ki taraf se reminder hai ki *${name}*${cls} ki school fee *${due}* pending hai. Kripya jaldi deposit karwane ki kripa karein.${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
    absent: {
      subject: `Absent Today Alert - ${name}`,
      body: `Namaste Parent,\n\nAapka beta/beti *${name}*${cls} aaj ${schoolName} mein absent hai. Kripya absence ka reason reply karke batayein.${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
    low_attendance: {
      subject: `Low Attendance Alert - ${name}`,
      body: `Namaste Parent,\n\n*${name}*${cls} ki attendance abhi sirf *${att}* hai, jo 75% minimum requirement se kam hai. Kripya bachhe ko regular school bhejein.${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
    result_alert: {
      subject: `Result Update & Support - ${name}`,
      body: `Namaste Parent,\n\nRecent exam mein *${name}*${cls} ka result ${pct ? `*${pct}*` : ''} raha. In subjects par extra focus ki zaroorat hai: *${weak}*. Kripya class teacher se baat karein.${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
    topper: {
      subject: `Badhai! Top Performance - ${name}`,
      body: `Namaste Parent,\n\nBahut bahut badhai! *${name}*${cls} ne exam mein *${pct}* laakar bahut shandar performance di hai. Aise hi aage badhte rahein!${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
    homework: {
      subject: `Aaj ka Homework - ${name}`,
      body: `Namaste Parent,\n\n*${name}*${cls} ka aaj ka homework complete karwa kar kal notebook zaroor bhejein.${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
    ptm: {
      subject: `Important Notice / PTM - ${schoolName}`,
      body: `Namaste Parent,\n\n${schoolName} ki taraf se important update hai — aane wali PTM / Exam schedule mein aapki presence zaroori hai.${extra}\n\nDhanyavaad,\n${senderName}\n${schoolName}`,
    },
  };
  return map[type] || map.ptm;
}
