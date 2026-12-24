// Запуск: node tests/rules.test.js
var assert = require("assert");
var r = require("../rules.js");

function titles(text) { return r.checkContract(text).filter(function (x) { return !x.same; }).map(function (x) { return x.title; }); }

// Опасные условия находятся
assert(titles("Цена 100 рублей. Исполнитель вправе изменить цену в одностороннем порядке.").includes("Условия можно изменить без вас"));
assert(titles("Пеня 1% за каждый день просрочки.").includes("Высокая неустойка: 1% в день"));
assert(titles("Аванс не возвращается.").includes("Деньги не вернут"));

// Обычная неустойка 0,1% замечания не вызывает
assert(!titles("Пеня 0,1% за каждый день просрочки.").some(function (t) { return t.indexOf("неустойка") >= 0; }));

// Форс-мажор не считается отказом от ответственности
assert(!titles("Стороны не несут ответственности при обстоятельствах непреодолимой силы.").includes("Сторона снимает с себя ответственность"));

// Подбор документа по описанию
assert.deepStrictEqual(r.guessDocs("продаю машину знакомому"), ["Договор купли-продажи автомобиля"]);
assert(r.guessDocs("сдаю квартиру на год").includes("Договор аренды квартиры"));
assert.strictEqual(r.guessFields("сайт за 60 000 руб на 2 месяца").term, "2 месяца");

console.log("Все проверки пройдены");
