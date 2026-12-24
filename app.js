var $ = function (id) { return document.getElementById(id); };
var KEY = "snoska_v1";
var db = { docs: [], req: {}, crit: 0, ref: "" };
try { db = Object.assign(db, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
var cur = { type: "", fields: {}, text: "", id: null, extra: [] };
var LEVEL = { danger: "Критично", warning: "Обратите внимание", info: "К сведению" };
var SAMPLE = "ДОГОВОР АРЕНДЫ ПОМЕЩЕНИЯ\n\nг. Москва\n\n1. ПРЕДМЕТ\n1.1. Арендодатель передает Арендатору помещение под пекарню площадью 48 кв. м.\n1.2. Срок аренды составляет 11 месяцев.\n\n2. ПЛАТА\n2.1. Арендная плата составляет 90 000 рублей в месяц.\n2.2. Арендодатель вправе изменить арендную плату в одностороннем порядке, уведомив Арендатора за 3 дня.\n2.3. При просрочке Арендатор уплачивает пеню 1% за каждый день просрочки.\n2.4. Обеспечительный платеж в размере 180 000 рублей не возвращается.\n\n3. СРОК И РАСТОРЖЕНИЕ\n3.1. Договор автоматически продлевается на тот же срок.\n3.2. Арендодатель вправе расторгнуть договор в любое время без объяснения причин.\n\n4. ПРОЧЕЕ\n4.1. Арендодатель не несет ответственности за перебои с электричеством и водой.\n4.2. Ремонт выполняется Арендатором в срок до [дата].";

function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast("Браузер не дал сохранить данные"); } }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function plural(n, a, b, c) { var x = n % 10, y = n % 100; return n + " " + (x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c); }
var tt;
function toast(t) { var e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(function () { e.hidden = true; }, 2600); }
function copy(t, msg) {
  function old() { var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); var ok = document.execCommand("copy"); a.remove(); toast(ok ? msg : "Не удалось скопировать"); }
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast(msg); }, old); else old();
}
function download(name, type, data) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(data, { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
function go(p) {
  document.querySelectorAll("main>section").forEach(function (s) { s.classList.toggle("on", s.id === p); });
  document.querySelectorAll("nav button").forEach(function (b) { if (b.dataset.go === p) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $("nav").classList.remove("open"); $("menuBtn").setAttribute("aria-expanded", "false");
  if (p === "cabinet") cabinet();
  window.scrollTo({ top: 0, behavior: "instant" });
}
document.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) { if (b.dataset.go === "create") step("Pick"); go(b.dataset.go); } });
document.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches("mark,#fileLabel")) { e.preventDefault(); e.target.click(); } });
$("menuBtn").onclick = function () { this.setAttribute("aria-expanded", $("nav").classList.toggle("open")); };

// Первый экран: живая сноска
var HERO = ["Плату могут поднять уже завтра. Попросите менять ее только по письменному соглашению.", "Платеж пропадет, даже если вы ничего не нарушили. Нужен срок возврата и список причин для удержания.", "Пропустите дату, и платежи останутся еще на 11 месяцев. Поставьте напоминание."];
function hero(i) { document.querySelectorAll("#heroDemo mark").forEach(function (m, k) { m.classList.toggle("on", k === i); }); $("heroFoot").innerHTML = "<b class='star'>" + (i + 1) + "</b> " + HERO[i]; }
$("heroDemo").onclick = function (e) { var m = e.target.closest("mark"); if (m) hero(+m.dataset.d); };
hero(0);

// Проверка
function paint(text, items) {
  var html = "", at = 0;
  items.filter(function (x) { return x.start != null; }).forEach(function (x) {
    html += esc(text.slice(at, x.start)) + '<mark class="' + x.level + '" tabindex="0" role="button" data-n="' + x.n + '">' + esc(text.slice(x.start, x.end)) + "<sup>" + x.n + "</sup></mark>"; at = x.end;
  });
  return html + esc(text.slice(at));
}
function review(text) {
  var err = $("reviewErr"); err.hidden = true;
  if (text.trim().length < 60) { err.textContent = "Вставьте договор целиком: в коротком отрывке проверять нечего."; err.hidden = false; $("reviewOut").innerHTML = ""; return; }
  var items = checkContract(text), notes = items.filter(function (x) { return !x.same; });
  var crit = notes.filter(function (x) { return x.level === "danger"; }).length;
  db.crit += crit; save();
  $("reviewOut").innerHTML = '<div class="sum"><h3>' + (notes.length ? plural(notes.length, "сноска", "сноски", "сносок") + ", критичных: " + crit : "Типовых рисков не нашлось") + '</h3><div class="row noprint">' +
    (notes.length ? '<button class="btn sm" id="askLaw">Скопировать вопросы юристу</button><button class="btn alt sm" id="copyFix">Скопировать правки</button>' : "") + "</div></div>" +
    '<div class="review"><div class="sheet doc">' + paint(text, items) + '</div><div class="notes">' + (notes.map(function (x) {
      return '<div class="note" data-n="' + x.n + '"><div class="n">' + x.n + '</div><div><span class="tag ' + x.level + '">' + LEVEL[x.level] + "</span><h3>" + esc(x.title) + "</h3><p>" + esc(x.text) + "</p><details><summary>Чем заменить</summary>" + esc(x.fix) + "</details></div></div>";
    }).join("") || '<div class="note"><div class="n">*</div><div><h3>Это не гарантия</h3><p>Проверка знает только типовые условия. Прочитайте договор сами, а крупную сделку покажите юристу.</p></div></div>') + "</div></div>";
  if (notes.length) {
    $("askLaw").onclick = function () { copy("Вопросы по договору:\n" + notes.map(function (x) { return x.n + ". " + x.title + (x.start != null ? ": «" + text.slice(x.start, x.end) + "»" : "") + ". Можно ли это изменить?"; }).join("\n"), "Вопросы скопированы"); };
    $("copyFix").onclick = function () { copy("Предлагаемые правки:\n" + notes.map(function (x) { return x.n + ". " + x.fix; }).join("\n"), "Правки скопированы"); };
  }
  $("reviewOut").scrollIntoView({ block: "start" });
}
$("reviewOut").addEventListener("click", function (e) {
  var x = e.target.closest("[data-n]"); if (!x) return;
  this.querySelectorAll("[data-n]").forEach(function (y) { y.classList.toggle("on", y.dataset.n === x.dataset.n); });
  if (!e.target.closest("summary")) { var o = this.querySelector((x.tagName === "MARK" ? ".note" : "mark") + '[data-n="' + x.dataset.n + '"]'); if (o) o.scrollIntoView({ block: "center" }); }
});
$("reviewGo").onclick = function () { review($("reviewText").value); };
$("reviewSample").onclick = function () { $("reviewText").value = SAMPLE; review(SAMPLE); };

// .docx это zip: достаем word/document.xml встроенными средствами браузера
async function readDocx(file) {
  var buf = await file.arrayBuffer(), v = new DataView(buf), i = buf.byteLength - 22;
  while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error("zip");
  var n = v.getUint16(i + 10, true), p = v.getUint32(i + 16, true);
  for (; n--;) {
    var len = v.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, len));
    if (name === "word/document.xml") {
      var size = v.getUint32(p + 20, true), off = v.getUint32(p + 42, true), how = v.getUint16(p + 10, true);
      var st = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), part = new Blob([new Uint8Array(buf, st, size)]);
      var xml = await new Response(how ? part.stream().pipeThrough(new DecompressionStream("deflate-raw")) : part).text();
      var ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
      return Array.from(new DOMParser().parseFromString(xml, "text/xml").getElementsByTagNameNS(ns, "p")).map(function (q) { return Array.from(q.getElementsByTagNameNS(ns, "t")).map(function (t) { return t.textContent; }).join(""); }).join("\n");
    }
    p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw new Error("doc");
}
$("reviewFile").onchange = async function () {
  var file = this.files[0], err = $("reviewErr"); this.value = ""; if (!file) return;
  try { var t = /\.docx$/i.test(file.name) ? await readDocx(file) : /\.txt$/i.test(file.name) ? await file.text() : null; if (t === null) throw 0; $("reviewText").value = t; review(t); }
  catch (e) { err.textContent = "Не получилось прочитать файл. Скопируйте текст договора и вставьте его в поле."; err.hidden = false; }
};

// Создание
function step(s) { ["Pick", "Fill", "Doc"].forEach(function (x) { $("step" + x).hidden = x !== s; }); window.scrollTo({ top: 0, behavior: "instant" }); }
$("catalog").innerHTML = CATALOG.map(function (c, i) { return '<button class="card" data-c="' + i + '">' + ICONS[c.name] + "<span><b>" + c.name + "</b>" + c.meta + "</span></button>"; }).join("");
$("stepPick").addEventListener("click", function (e) { var b = e.target.closest("[data-c]"); if (b) pick(CATALOG[+b.dataset.c].name, b.closest("#dealOut") ? guessFields($("deal").value) : {}); });
$("dealGo").onclick = function () {
  var t = $("deal").value.trim(), out = $("dealOut");
  if (!t) { out.innerHTML = '<p class="err">Напишите хотя бы одно предложение о сделке.</p>'; return; }
  var g = guessDocs(t), btn = function (n) { var i = CATALOG.findIndex(function (c) { return c.name === n; }); return '<button class="card" data-c="' + i + '">' + ICONS[n] + "<span><b>" + n + "</b>" + CATALOG[i].meta + "</span></button>"; };
  out.innerHTML = g.length ? '<p style="margin:20px 0 12px"><b>' + (g.length > 1 ? "Подойдут эти документы. С какого начнем?" : "Похоже, вам нужен этот документ") + '</b></p><div class="cards">' + g.map(btn).join("") + "</div>"
    : '<p style="margin:20px 0 12px"><b>Не хватает деталей. Что происходит в сделке?</b></p><div class="cards">' + ["Договор купли-продажи", "Договор оказания услуг", "Договор аренды квартиры"].map(btn).join("") + "</div>";
};
function isParty(k) { return /^(Заказчик|Исполнитель|Подрядчик|Продавец|Покупатель|Арендодатель|Арендатор|Поставщик|Принципал|Агент|Сторона|Работодатель|Работник)/.test(k); }
function pick(name, g) {
  var c = CATALOG.find(function (x) { return x.name === name; });
  cur = { type: name, fields: { "Дата": new Date().toLocaleDateString("ru-RU"), "Дата сделки": new Date().toLocaleDateString("ru-RU") }, text: "", id: null };
  c.fields.forEach(function (k) {
    if (g.city && k === "Город") cur.fields[k] = g.city;
    if (g.price && /^(Цена|Стоимость|Арендная плата|Оклад)$/.test(k)) cur.fields[k] = g.price;
    if (g.term && /^(Срок аренды|Срок оказания|Срок поставки|Срок действия|Срок конфиденциальности)$/.test(k)) cur.fields[k] = g.term;
  });
  fill(); step("Fill");
}
function fill() {
  var c = CATALOG.find(function (x) { return x.name === cur.type; });
  $("fillTitle").textContent = cur.type; $("fillErr").hidden = true; $("deadline").value = cur.deadline || "";
  $("fillFields").innerHTML = c.fields.map(function (k, i) { return '<div class="field"><label for="f' + i + '">' + esc(k) + '</label><input id="f' + i + '" data-k="' + esc(k) + '" value="' + esc(cur.fields[k] || "") + '"></div>'; }).join("");
}
$("backPick").onclick = function () { step("Pick"); };
$("useReq").onclick = function () {
  if (!db.req.name) { toast("Сначала сохраните реквизиты в кабинете"); return; }
  var inputs = Array.from(document.querySelectorAll("#fillFields input")), p = inputs.find(function (i) { return isParty(i.dataset.k) && !i.value; }), c = inputs.find(function (i) { return i.dataset.k === "Город" && !i.value; });
  if (p) p.value = db.req.name; if (c && db.req.city) c.value = db.req.city;
  toast(p ? "Реквизиты в поле «" + p.dataset.k + "»" : "Свободного поля для стороны нет");
};
$("fillForm").onsubmit = function (e) {
  e.preventDefault(); var empty = [];
  document.querySelectorAll("#fillFields input").forEach(function (i) { var v = i.value.trim(); cur.fields[i.dataset.k] = v; i.parentNode.classList.toggle("bad", !v); if (!v) empty.push(i); });
  if (empty.length) { $("fillErr").textContent = "Осталось заполнить: " + empty.map(function (i) { return i.dataset.k; }).join(", ") + ". Если данных нет, поставьте прочерк."; $("fillErr").hidden = false; empty[0].focus(); return; }
  cur.deadline = $("deadline").value;
  cur.text = complete(TEMPLATES[cur.type](cur.fields).replace(/ {6,}(?=\S)/g, "\n").replace(/рублей рублей/g, "рублей"));
  var d = { id: cur.id || Date.now(), type: cur.type, fields: cur.fields, deadline: cur.deadline, text: cur.text, made: new Date().toLocaleDateString("ru-RU") }, i = db.docs.findIndex(function (x) { return x.id === d.id; });
  if (i >= 0) db.docs[i] = d; else db.docs.push(d);
  cur.id = d.id; save(); show();
};
// Шаблон проверяется теми же правилами. Чего не хватает, добавляется в заключительные положения
function complete(text) {
  var add = checkContract(text).filter(function (x) { return /^m-(exit|court|act|liab)$/.test(x.id); });
  var head = text.match(/(\d+)\. ЗАКЛЮЧИТЕЛЬНЫЕ ПОЛОЖЕНИЯ\n/); if (!head || !add.length) return text;
  var at = text.indexOf("\n\n", head.index), block = text.slice(head.index, at), n = block.split("\n").length - 1;
  return text.slice(0, at) + add.map(function (x) { return "\n" + head[1] + "." + (++n) + ". " + x.fix; }).join("") + text.slice(at);
}
function show() { $("docText").textContent = cur.text; step("Doc"); }
$("docEdit").onclick = function () { fill(); step("Fill"); };
$("docCheck").onclick = function () { $("reviewText").value = cur.text; go("review"); review(cur.text); };
$("docPrint").onclick = function () { window.print(); };
$("docSave").onclick = function () { download(cur.type.replace(/[^а-яa-z0-9]+/gi, "_") + ".doc", "application/msword", ["\ufeff", '<html><head><meta charset="utf-8"></head><body style="font:12pt Times New Roman">' + cur.text.split("\n").map(function (p) { return "<p>" + (esc(p) || "&nbsp;") + "</p>"; }).join("") + "</body></html>"]); };

// Кабинет
function parties(d) { return Object.keys(d.fields).filter(isParty).map(function (k) { return d.fields[k]; }).filter(function (v) { return v && v !== "-"; }); }
function left(d) { var a = new Date(); a.setHours(0, 0, 0, 0); return Math.round((new Date(d + "T00:00") - a) / 864e5); }
function cabinet() {
  var q = norm($("find").value.trim()), all = [];
  db.docs.forEach(function (d) { parties(d).forEach(function (p) { if (all.indexOf(p) < 0) all.push(p); }); });
  var dl = db.docs.filter(function (d) { return d.deadline; }).sort(function (a, b) { return a.deadline < b.deadline ? -1 : 1; });
  $("stats").innerHTML = [["Документы", db.docs.length], ["Стороны договоров", all.length], ["Сроки впереди", dl.filter(function (d) { return left(d.deadline) >= 0; }).length], ["Найдено критичных мест", db.crit]].map(function (x) { return "<div>" + x[0] + "<b>" + x[1] + "</b></div>"; }).join("");
  var list = db.docs.filter(function (d) { return !q || norm(d.type + " " + parties(d).join(" ")).indexOf(q) >= 0; }).slice().reverse();
  $("docs").innerHTML = list.map(function (d) { return "<li><span>" + esc(d.type) + "<small>" + esc(parties(d).join(" и ")) + ", " + d.made + '</small></span><span><button class="link" data-open="' + d.id + '">Открыть</button><button class="link" data-del="' + d.id + '">Удалить</button></span></li>'; }).join("") || "<li><span>" + (q ? "Ничего не нашлось" : "Здесь появятся созданные договоры") + '</span>' + (q ? "" : '<button class="link" data-go="create">Создать первый</button>') + "</li>";
  $("dates").innerHTML = dl.map(function (d) { var n = left(d.deadline); return "<li><span>" + esc(d.type) + '<small class="' + (n < 14 ? "soon" : "") + '">' + new Date(d.deadline + "T00:00").toLocaleDateString("ru-RU") + ", " + (n < 0 ? "срок прошел" : n === 0 ? "сегодня" : "через " + plural(n, "день", "дня", "дней")) + '</small></span><button class="link" data-ics="' + d.id + '">В календарь</button></li>'; }).join("") || "<li>Укажите дату при создании договора, и она появится здесь</li>";
  $("reqName").value = db.req.name || ""; $("reqCity").value = db.req.city || "";
  if (!db.ref) { db.ref = Math.random().toString(36).slice(2, 8); save(); }
  $("ref").value = location.href.split("#")[0] + "#friend=" + db.ref;
}
$("find").oninput = cabinet;
$("cabinet").addEventListener("click", function (e) {
  var b = e.target, by = function (id) { return db.docs.find(function (d) { return d.id === +id; }); }, d;
  if (b.dataset.open) { d = by(b.dataset.open); cur = { type: d.type, fields: Object.assign({}, d.fields), text: d.text, id: d.id, deadline: d.deadline }; show(); go("create"); }
  if (b.dataset.del) { d = by(b.dataset.del); var i = db.docs.indexOf(d); db.docs.splice(i, 1); save(); cabinet(); toast("Договор удален"); }
  if (b.dataset.ics) { d = by(b.dataset.ics); var day = d.deadline.replace(/-/g, ""), nx = new Date(d.deadline + "T12:00"); nx.setDate(nx.getDate() + 1);
    download("napominanie.ics", "text/calendar", [["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Snoska//RU", "BEGIN:VEVENT", "UID:" + d.id + "@snoska", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART;VALUE=DATE:" + day, "DTEND;VALUE=DATE:" + nx.toISOString().slice(0, 10).replace(/-/g, ""), "SUMMARY:" + d.type + ": срок", "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:Через неделю срок договора", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n")]); }
});
$("reqSave").onclick = function () { db.req = { name: $("reqName").value.trim(), city: $("reqCity").value.trim() }; save(); toast("Реквизиты сохранены"); };
$("refCopy").onclick = function () { copy($("ref").value, "Ссылка скопирована"); };
var wipeArmed = false;
$("wipe").onclick = function () { if (!wipeArmed) { wipeArmed = true; this.textContent = "Точно удалить? Нажмите еще раз"; return; } wipeArmed = false; this.textContent = "Удалить все мои данные"; db = { docs: [], req: {}, crit: 0, ref: "" }; save(); toast("Данные удалены"); };

// Калькулятор тарифа
function calc() {
  var n = +$("cN").value, p = parseInt($("cP").value.replace(/\D/g, ""), 10) || 0, t = n <= 3 ? ["Пробный", 0] : n <= 5 ? ["Для ИП", 490] : n <= 15 ? ["Базовый", 1490] : ["Для компании", 3990], f = function (x) { return x.toLocaleString("ru-RU") + " ₽"; }, d = n * p - t[1];
  $("cNo").textContent = n;
  $("cOut").textContent = "Подойдет тариф «" + t[0] + "» за " + f(t[1]) + ". " + (d > 0 ? "Разница с вашими расходами: " + f(d) + " в месяц." : "При такой цене проверки выгоды нет.");
}
$("cN").oninput = $("cP").oninput = calc; calc();
if (/^#friend=[a-z0-9]{1,12}$/.test(location.hash)) setTimeout(function () { toast("Вас пригласили: скидка 20% на первый месяц"); }, 600);
