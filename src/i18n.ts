// English text is the key; Hindi falls back to English when a string is missing.
const hi: Record<string, string> = {
  Sell: 'बेचें', Orders: 'ऑर्डर', Today: 'आज', Menu: 'मेन्यू', All: 'सब', Chai: 'चाय', Coffee: 'कॉफ़ी', Snacks: 'नाश्ता',
  Token: 'टोकन', Charge: 'पैसे लें', '{n} items': '{n} चीज़ें', '1 item': '1 चीज़', Total: 'कुल', Counter: 'काउंटर', Table: 'टेबल', Parcel: 'पार्सल',
  'Kitchen first, pay later': 'पहले किचन, बाद में पैसे', 'Table number': 'टेबल नंबर', Add: 'जोड़ें', Cash: 'नकद', 'Got it': 'पैसे मिले',
  Given: 'दिए', 'Give back': 'वापस दें', Done: 'हो गया', 'Paid by UPI': 'UPI से मिला', 'Paid in cash': 'नकद मिला', 'New order': 'नया ऑर्डर',
  'Send bill on WhatsApp': 'WhatsApp पर बिल भेजें', 'Print bill': 'बिल छापें', 'Not paid': 'बाकी', Paid: 'मिल गया', 'No orders yet': 'अभी कोई ऑर्डर नहीं',
  'Close day': 'दिन बंद करें', 'Count your cash': 'नकद गिनें', 'Should be': 'होना चाहिए', 'In drawer': 'गल्ले में', Short: 'कम', Extra: 'ज़्यादा',
  'Close and print': 'बंद करें और छापें', '{n} orders': '{n} ऑर्डर', 'Top items': 'सबसे ज़्यादा बिके', 'Day closed': 'दिन बंद', 'Download CSV': 'CSV डाउनलोड',
  '{n} tables not paid': '{n} टेबल बाकी', 'Printer not found': 'प्रिंटर नहीं मिला', 'Turn the printer off and on': 'प्रिंटर बंद करके चालू करें',
  'Bill {no} is saved': 'बिल {no} सेव है', 'Try again': 'फिर कोशिश करें', 'Skip': 'छोड़ें', 'No net, bills are saved': 'नेट नहीं, बिल सेव हो रहे हैं',
  'Update ready': 'नया वर्ज़न तैयार', Update: 'अपडेट', Continue: 'आगे', 'Your cafe': 'आपका कैफ़े', 'Cafe name': 'कैफ़े का नाम', 'UPI ID': 'UPI ID',
  'GST number': 'GST नंबर', Address: 'पता', 'Your menu': 'आपका मेन्यू', 'Add item': 'आइटम जोड़ें', Printer: 'प्रिंटर', 'Connect printer': 'प्रिंटर जोड़ें',
  'Test print': 'टेस्ट प्रिंट', 'Start selling': 'बेचना शुरू करें', 'No printer': 'प्रिंटर नहीं है', Paper: 'काग़ज़', 'Kitchen ticket': 'किचन पर्ची',
  Shop: 'दुकान', Save: 'सेव करें', Delete: 'हटाएं', Name: 'नाम', Price: 'दाम', Group: 'ग्रुप', 'GST %': 'GST %', 'Hide from Sell': 'बेचने में न दिखाएं',
  'Charge GST': 'GST लें', Language: 'भाषा', Connected: 'जुड़ा है', 'Delete order': 'ऑर्डर हटाएं', Kitchen: 'किचन', 'Thank you, come again': 'धन्यवाद, फिर आइए',
  Bill: 'बिल', 'Enter a valid UPI ID': 'सही UPI ID डालें', 'Show the QR to the customer': 'ग्राहक को QR दिखाएं', Back: 'वापस', 'Earlier': 'पहले',
  Sugar: 'चीनी', None: 'नहीं', Less: 'कम', Normal: 'सामान्य', 'Ice cream': 'आइसक्रीम', 'Extra shot': 'एक्स्ट्रा शॉट', 'Print summary': 'सारांश छापें',
}

let lang: 'en' | 'hi' = 'en'
export const setLang = (l: 'en' | 'hi') => { lang = l; document.documentElement.lang = l }
export const t = (key: string, vars: Record<string, string | number> = {}) =>
  (lang === 'hi' ? hi[key] ?? key : key).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
