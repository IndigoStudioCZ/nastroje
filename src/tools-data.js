// Veřejné nástroje: subdoména, název a krátký popis pro HTML metadata.
export const TOOLS = [
  ["nastroje", "Online nástroje", "Praktické nástroje Indigo Studio na jednom místě."],
  ["kalkulacka", "Kalkulačka", "Rychlé výpočty přímo v prohlížeči."],
  ["procenta", "Procenta", "Vypočítejte procenta, změnu i podíl."],
  ["trojclenka", "Trojčlenka", "Přímá i nepřímá úměra bez zdržování."],
  ["dph", "DPH", "Přičtěte nebo odečtěte českou DPH."],
  ["spropitne", "Spropitné", "Rozdělte účet a spočítejte spropitné."],
  ["prevody-jednotek", "Převody jednotek", "Délka, hmotnost, objem, plocha a teplota."],
  ["prevody-men", "Převody měn", "Orientační převody podle referenčních kurzů ECB."],
  ["casova-pasma", "Časová pásma", "Zjistěte čas v různých městech světa."],
  ["velikosti-obleceni", "Velikosti oblečení", "Orientační převod běžných velikostí."],
  ["cista-mzda", "Čistá mzda", "Orientační výpočet čisté mzdy v ČR podle aktuálních sazeb."],
  ["hodinova-sazba", "Hodinová sazba", "Přepočet měsíčního cíle na hodinovou sazbu."],
  ["fakturace", "Fakturace", "Jednoduchá faktura k vytištění nebo uložení jako PDF."],
  ["uroky", "Úroky", "Výpočet jednoduchého a složeného úročení."],
  ["splatky", "Splátky", "Orientační výpočet měsíční splátky úvěru."],
  ["kalendar", "Kalendář", "Přehledný měsíční kalendář."],
  ["datum", "Datum", "Rozdíl mezi daty a posun o dny."],
  ["pracovni-dny", "Pracovní dny", "Počet pracovních dnů mezi dvěma daty."],
  ["odpocet", "Odpočet", "Odpočet do vybraného dne a času."],
  ["stopky", "Stopky", "Jednoduché stopky s mezičasy."],
  ["casovac", "Časovač", "Odpočet nastaveného času s upozorněním."],
  ["pocitadlo-slov", "Počítadlo slov", "Počet slov, znaků, vět a odhad čtení."],
  ["formatovani-textu", "Formátování textu", "Úprava velikosti písmen, mezer a řádků."],
  ["qr-kod", "QR kód", "Vytvořte QR kód pro odkaz nebo krátký text."],
  ["generator-hesel", "Generátor hesel", "Bezpečná hesla vytvořená ve vašem zařízení."],
  ["barvy", "Barvy", "Barvy, odstíny a kódy HEX, RGB a HSL."],
  ["kontrast", "Kontrast", "Porovnejte čitelnost dvou barev podle WCAG."],
  ["rozmery-obrazku", "Rozměry obrázku", "Zjistěte rozměry a poměr stran obrázku."],
  ["komprese-obrazku", "Komprese obrázku", "Zmenšete obrázek v prohlížeči."],
  ["metadata", "Metadata souboru", "Základní údaje a metadata vybraného souboru."],
  ["exif", "EXIF fotografií", "Přečtěte a upravte údaje EXIF ve fotografii přímo v prohlížeči."],
  ["upravy-obrazku", "Úpravy obrázku", "Otočte, ořízněte, zmenšete nebo převeďte obrázek v prohlížeči."],
  ["prevod-formatu", "Převod formátů", "Převod dat mezi JSON, YAML, CSV, XML a dalšími formáty."],
  ["prohlizec", "Prohlížeč a zařízení", "Co o vašem zařízení ví prohlížeč a které funkce podporuje."],
  ["bluetooth", "Bluetooth", "Vyhledejte zařízení Bluetooth LE a přečtěte jejich údaje."],
  ["klakson", "Klakson", "Zatrubte jako auto, kamion, vlak, loď nebo historický klaxon."],
];

export const TOOL_BY_HOST = new Map(TOOLS.map(([slug, title, description]) => [
  `${slug}.indigostudio.cz`, { slug, title, description },
]));

// Pořadí a skupiny katalogu pro serverové vykreslení.
export const TOOL_CATALOG = [
  ["Rozcestníky", ["ceska-republika"]],
  ["Výpočty", ["kalkulacka", "procenta", "trojclenka", "dph", "spropitne"]],
  ["Převody", ["prevody-jednotek", "prevody-men", "casova-pasma", "velikosti-obleceni"]],
  ["Práce a finance", ["cista-mzda", "hodinova-sazba", "fakturace", "uroky", "splatky"]],
  ["Čas a plánování", ["kalendar", "datum", "pracovni-dny", "odpocet", "stopky", "casovac"]],
  ["Text a obsah", ["pocitadlo-slov", "formatovani-textu", "qr-kod", "generator-hesel"]],
  ["Web a soubory", ["barvy", "kontrast", "upravy-obrazku", "rozmery-obrazku", "komprese-obrazku", "exif", "metadata"]],
  ["Vývoj a zařízení", ["prevod-formatu", "prohlizec", "bluetooth"]],
  ["Zábava", ["klakson"]],
];

// Všechny nástroje běží i pod přehledem (nastroje.indigostudio.cz/<slug>, varianta A z PRD 11.2)
// a jdou nainstalovat jako aplikace. Zkratky v nabídce nainstalovaného přehledu (nejvýš čtyři):
export const APP_SHORTCUTS = ["kalkulacka", "dph", "casovac", "prevody-men"];

// Soubory, které nástroj potřebuje kromě sdílených (app.js, kit.js, ui/<slug>.js): logika, manifest,
// referenční data a knihovny. Service worker je ukládá předem, aby nástroj fungoval offline hned
// po instalaci. Úplnost hlídá scripts/check.mjs podle importů v ui/<slug>.js.
export const TOOL_FILES = {
  dph: ["/tools/core/dph/logic.js", "/tools/core/dph/manifest.json", "/tools/core/dph/texts.json", "/tools/data/cz-dph.json"],
  casovac: ["/tools/core/casovac/logic.js", "/tools/core/casovac/manifest.json", "/tools/core/casovac/texts.json"],
  kalendar: ["/tools/core/kalendar/logic.js", "/tools/core/kalendar/manifest.json", "/tools/core/kalendar/texts.json"],
  datum: ["/tools/core/datum/logic.js", "/tools/core/datum/manifest.json", "/tools/core/datum/texts.json"],
  "pracovni-dny": ["/tools/core/pracovni-dny/logic.js", "/tools/core/pracovni-dny/manifest.json", "/tools/core/pracovni-dny/texts.json", "/tools/data/cz-svatky.json"],
  odpocet: ["/tools/core/odpocet/logic.js", "/tools/core/odpocet/manifest.json", "/tools/core/odpocet/texts.json"],
  stopky: ["/tools/core/stopky/logic.js", "/tools/core/stopky/manifest.json", "/tools/core/stopky/texts.json"],
  prohlizec: ["/tools/core/prohlizec/logic.js", "/tools/core/prohlizec/manifest.json", "/tools/core/prohlizec/texts.json"],
  bluetooth: ["/tools/core/bluetooth/logic.js", "/tools/core/bluetooth/manifest.json", "/tools/core/bluetooth/texts.json"],
  klakson: ["/tools/core/klakson/logic.js", "/tools/core/klakson/manifest.json", "/tools/core/klakson/texts.json"],
  "prevody-men": ["/tools/core/prevody-men/logic.js", "/tools/core/prevody-men/manifest.json", "/tools/core/prevody-men/texts.json"],
  kalkulacka: ["/tools/core/kalkulacka/logic.js", "/tools/core/kalkulacka/manifest.json", "/tools/core/kalkulacka/texts.json"],
  procenta: ["/tools/core/procenta/logic.js", "/tools/core/procenta/manifest.json", "/tools/core/procenta/texts.json"],
  trojclenka: ["/tools/core/trojclenka/logic.js", "/tools/core/trojclenka/manifest.json", "/tools/core/trojclenka/texts.json"],
  spropitne: ["/tools/core/spropitne/logic.js", "/tools/core/spropitne/manifest.json", "/tools/core/spropitne/texts.json"],
  "prevody-jednotek": ["/tools/core/prevody-jednotek/logic.js", "/tools/core/prevody-jednotek/manifest.json", "/tools/core/prevody-jednotek/texts.json"],
  "casova-pasma": ["/tools/core/casova-pasma/logic.js", "/tools/core/casova-pasma/manifest.json", "/tools/core/casova-pasma/texts.json"],
  "velikosti-obleceni": ["/tools/core/velikosti-obleceni/logic.js", "/tools/core/velikosti-obleceni/manifest.json", "/tools/core/velikosti-obleceni/texts.json", "/tools/data/velikosti-obleceni.json"],
  "pocitadlo-slov": ["/tools/core/pocitadlo-slov/logic.js", "/tools/core/pocitadlo-slov/manifest.json", "/tools/core/pocitadlo-slov/texts.json"],
  "formatovani-textu": ["/tools/core/formatovani-textu/logic.js", "/tools/core/formatovani-textu/manifest.json", "/tools/core/formatovani-textu/texts.json"],
  "qr-kod": ["/tools/core/qr-kod/logic.js", "/tools/core/qr-kod/manifest.json", "/tools/core/qr-kod/texts.json"],
  "generator-hesel": ["/tools/core/generator-hesel/logic.js", "/tools/core/generator-hesel/manifest.json", "/tools/core/generator-hesel/texts.json"],
  barvy: ["/tools/core/barvy/logic.js", "/tools/core/barvy/manifest.json", "/tools/core/barvy/texts.json", "/tools/core/kontrast/logic.js"],
  kontrast: ["/tools/core/kontrast/logic.js", "/tools/core/kontrast/manifest.json", "/tools/core/kontrast/texts.json", "/tools/core/barvy/logic.js"],
  "rozmery-obrazku": ["/tools/core/rozmery-obrazku/logic.js", "/tools/core/rozmery-obrazku/manifest.json", "/tools/core/rozmery-obrazku/texts.json"],
  "komprese-obrazku": ["/tools/core/komprese-obrazku/logic.js", "/tools/core/komprese-obrazku/manifest.json", "/tools/core/komprese-obrazku/texts.json"],
  "cista-mzda": ["/tools/core/cista-mzda/logic.js", "/tools/core/cista-mzda/manifest.json", "/tools/core/cista-mzda/texts.json", "/tools/data/cz-mzda-2026.json", "/tools/data/cz-mzda-2027.json"],
  "hodinova-sazba": ["/tools/core/hodinova-sazba/logic.js", "/tools/core/hodinova-sazba/manifest.json", "/tools/core/hodinova-sazba/texts.json"],
  fakturace: ["/tools/core/fakturace/logic.js", "/tools/core/fakturace/manifest.json", "/tools/core/fakturace/texts.json", "/tools/data/cz-dph.json"],
  uroky: ["/tools/core/uroky/logic.js", "/tools/core/uroky/manifest.json", "/tools/core/uroky/texts.json"],
  splatky: ["/tools/core/splatky/logic.js", "/tools/core/splatky/manifest.json", "/tools/core/splatky/texts.json"],
  exif: ["/tools/core/exif/logic.js", "/tools/core/exif/manifest.json", "/tools/core/exif/texts.json"],
  metadata: ["/tools/core/metadata/logic.js", "/tools/core/metadata/manifest.json", "/tools/core/metadata/texts.json"],
  "upravy-obrazku": ["/tools/core/upravy-obrazku/logic.js", "/tools/core/upravy-obrazku/manifest.json", "/tools/core/upravy-obrazku/texts.json"],
  "prevod-formatu": ["/tools/core/prevod-formatu/logic.js", "/tools/core/prevod-formatu/manifest.json", "/tools/core/prevod-formatu/texts.json", "/tools/js-yaml.js"],
};

// Jazykové verze: čeština na kořeni, angličtina pod /en/, vietnamština pod /vi/ (stejně jako web studia).
export const LANGS = ["cs", "en", "vi"];
export const LOCALES = { cs: "cs_CZ", en: "en_US", vi: "vi_VN" };

// Názvy a popisy nástrojů v angličtině a vietnamštině (čeština je v TOOLS). Vietnamsky formálně.
export const TOOL_I18N = {
  nastroje: { en: ["Online tools", "Practical Indigo Studio tools in one place."], vi: ["Công cụ trực tuyến", "Các công cụ hữu ích của Indigo Studio tại một nơi."] },
  kalkulacka: { en: ["Calculator", "Quick calculations right in your browser."], vi: ["Máy tính", "Tính toán nhanh ngay trên trình duyệt."] },
  procenta: { en: ["Percentages", "Work out percentages, changes and shares."], vi: ["Phần trăm", "Tính phần trăm, mức thay đổi và tỷ lệ."] },
  trojclenka: { en: ["Rule of three", "Direct and inverse proportion in seconds."], vi: ["Quy tắc tam suất", "Tỷ lệ thuận và tỷ lệ nghịch trong vài giây."] },
  dph: { en: ["Czech VAT", "Add or remove Czech VAT."], vi: ["Thuế GTGT Séc", "Cộng hoặc trừ thuế GTGT của Séc."] },
  spropitne: { en: ["Tip", "Split the bill and work out the tip."], vi: ["Tiền boa", "Chia hóa đơn và tính tiền boa."] },
  "prevody-jednotek": { en: ["Unit converter", "Length, weight, volume, area and temperature."], vi: ["Đổi đơn vị", "Chiều dài, khối lượng, thể tích, diện tích và nhiệt độ."] },
  "prevody-men": { en: ["Currency converter", "Indicative conversions using ECB reference rates."], vi: ["Đổi tiền tệ", "Quy đổi tham khảo theo tỷ giá tham chiếu của ECB."] },
  "casova-pasma": { en: ["Time zones", "See the time in cities around the world."], vi: ["Múi giờ", "Xem giờ tại các thành phố trên thế giới."] },
  "velikosti-obleceni": { en: ["Clothing sizes", "Indicative conversion of common sizes."], vi: ["Cỡ quần áo", "Quy đổi tham khảo các cỡ thông dụng."] },
  "cista-mzda": { en: ["Czech net salary", "Indicative Czech net salary at current rates."], vi: ["Lương thực nhận tại Séc", "Ước tính lương thực nhận tại Séc theo mức hiện hành."] },
  "hodinova-sazba": { en: ["Hourly rate", "Turn a monthly target into an hourly rate."], vi: ["Đơn giá theo giờ", "Quy đổi mục tiêu thu nhập tháng thành đơn giá theo giờ."] },
  fakturace: { en: ["Invoice", "A simple invoice to print or save as PDF."], vi: ["Hóa đơn", "Hóa đơn đơn giản để in hoặc lưu thành PDF."] },
  uroky: { en: ["Interest", "Simple and compound interest."], vi: ["Lãi suất", "Tính lãi đơn và lãi kép."] },
  splatky: { en: ["Loan payments", "Indicative monthly loan payment."], vi: ["Trả góp", "Ước tính khoản trả góp hằng tháng."] },
  kalendar: { en: ["Calendar", "A clear monthly calendar."], vi: ["Lịch", "Lịch tháng rõ ràng."] },
  datum: { en: ["Dates", "Difference between dates and adding days."], vi: ["Ngày tháng", "Khoảng cách giữa hai ngày và cộng thêm ngày."] },
  "pracovni-dny": { en: ["Czech working days", "Working days between two dates in the Czech Republic."], vi: ["Ngày làm việc tại Séc", "Số ngày làm việc giữa hai ngày tại Cộng hòa Séc."] },
  odpocet: { en: ["Countdown", "Count down to a chosen day and time."], vi: ["Đếm ngược", "Đếm ngược đến ngày giờ đã chọn."] },
  stopky: { en: ["Stopwatch", "A simple stopwatch with laps."], vi: ["Đồng hồ bấm giờ", "Đồng hồ bấm giờ đơn giản có ghi vòng."] },
  casovac: { en: ["Timer", "Count down a set time with an alert."], vi: ["Hẹn giờ", "Đếm ngược khoảng thời gian đã đặt kèm thông báo."] },
  "pocitadlo-slov": { en: ["Word counter", "Words, characters, sentences and reading time."], vi: ["Đếm từ", "Số từ, ký tự, câu và thời gian đọc ước tính."] },
  "formatovani-textu": { en: ["Text formatting", "Change letter case, spaces and lines."], vi: ["Định dạng văn bản", "Đổi chữ hoa thường, khoảng trắng và dòng."] },
  "qr-kod": { en: ["QR code", "Create a QR code for a link or short text."], vi: ["Mã QR", "Tạo mã QR cho liên kết hoặc văn bản ngắn."] },
  "generator-hesel": { en: ["Password generator", "Strong passwords created on your device."], vi: ["Tạo mật khẩu", "Mật khẩu mạnh được tạo ngay trên thiết bị của Quý khách."] },
  barvy: { en: ["Colors", "Colors, shades and HEX, RGB and HSL codes."], vi: ["Màu sắc", "Màu, sắc độ và mã HEX, RGB, HSL."] },
  kontrast: { en: ["Contrast", "Compare the legibility of two colors against WCAG."], vi: ["Độ tương phản", "So sánh độ dễ đọc của hai màu theo WCAG."] },
  "rozmery-obrazku": { en: ["Image dimensions", "Find an image's dimensions and aspect ratio."], vi: ["Kích thước ảnh", "Xem kích thước và tỷ lệ khung hình của ảnh."] },
  "komprese-obrazku": { en: ["Image compression", "Shrink an image in your browser."], vi: ["Nén ảnh", "Giảm dung lượng ảnh ngay trên trình duyệt."] },
  metadata: { en: ["File metadata", "Basic details and metadata of a file."], vi: ["Siêu dữ liệu tệp", "Thông tin cơ bản và siêu dữ liệu của tệp."] },
  exif: { en: ["Photo EXIF", "Read and edit EXIF data in a photo right in your browser."], vi: ["EXIF của ảnh", "Đọc và chỉnh sửa dữ liệu EXIF của ảnh ngay trên trình duyệt."] },
  "upravy-obrazku": { en: ["Image editor", "Rotate, crop, resize or convert an image in your browser."], vi: ["Chỉnh sửa ảnh", "Xoay, cắt, đổi cỡ hoặc chuyển định dạng ảnh ngay trên trình duyệt."] },
  "prevod-formatu": { en: ["Format converter", "Convert data between JSON, YAML, CSV, XML and more."], vi: ["Chuyển đổi định dạng", "Chuyển dữ liệu giữa JSON, YAML, CSV, XML và các định dạng khác."] },
  prohlizec: { en: ["Browser and device", "What your browser knows about your device and which features it supports."], vi: ["Trình duyệt và thiết bị", "Những gì trình duyệt biết về thiết bị của Quý khách và các tính năng được hỗ trợ."] },
  bluetooth: { en: ["Bluetooth", "Find Bluetooth LE devices and read their data."], vi: ["Bluetooth", "Tìm thiết bị Bluetooth LE và đọc dữ liệu của chúng."] },
  klakson: { en: ["Horn", "Honk like a car, truck, train, ship or a vintage klaxon."], vi: ["Còi xe", "Bấm còi như ô tô, xe tải, tàu hỏa, tàu thủy hoặc còi cổ."] },
};

// Názvy skupin v přehledu (TOOL_CATALOG) a rozcestníku v angličtině a vietnamštině.
export const GROUP_I18N = {
  Rozcestníky: { en: "Directories", vi: "Danh mục" },
  Výpočty: { en: "Calculations", vi: "Tính toán" },
  Převody: { en: "Conversions", vi: "Quy đổi" },
  "Práce a finance": { en: "Work and finance", vi: "Công việc và tài chính" },
  "Čas a plánování": { en: "Time and planning", vi: "Thời gian và kế hoạch" },
  "Text a obsah": { en: "Text and content", vi: "Văn bản và nội dung" },
  "Web a soubory": { en: "Web and files", vi: "Web và tệp" },
  "Vývoj a zařízení": { en: "Development and devices", vi: "Lập trình và thiết bị" },
  Zábava: { en: "Fun", vi: "Giải trí" },
};
export const DIRECTORY_I18N = { cs: "Česká republika", en: "Czech Republic", vi: "Cộng hòa Séc" };

// Název a popis nástroje v daném jazyce.
export function toolText(slug, lang) {
  const tool = TOOLS.find(([id]) => id === slug);
  if (lang === "cs" || !TOOL_I18N[slug]?.[lang]) return { title: tool[1], description: tool[2] };
  const [title, description] = TOOL_I18N[slug][lang];
  return { title, description };
}
