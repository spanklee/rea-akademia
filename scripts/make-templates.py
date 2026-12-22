"""Генерира образците public/dokumenti/zayavlenie.pdf и deklaracia-gdpr.pdf.
Данните на академията трябва да съвпадат с data/academy.ts. Пуск: python3 scripts/make-templates.py
"""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONT_DIR = "/usr/share/fonts/truetype/dejavu"
pdfmetrics.registerFont(TTFont("DV", os.path.join(FONT_DIR, "DejaVuSans.ttf")))
pdfmetrics.registerFont(TTFont("DVB", os.path.join(FONT_DIR, "DejaVuSans-Bold.ttf")))

ACADEMY = {
    "company": "„Рея Джи Ай Ес“ ЕООД",
    "brand": "Образователни услуги „Рея“",
    "address": "гр. София, ж.к. Хладилника, ул. „Рилски езера“ № 2-4, ет. 2",
    "email": "rhea_gis@abv.bg",
    "phone": "0886 60 67 89",
}
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "dokumenti")
os.makedirs(OUT, exist_ok=True)
W, H = A4
VIOLET = (0x53 / 255, 0x54 / 255, 0xA3 / 255)


def header(c, title):
    c.setFillColorRGB(*VIOLET)
    c.rect(0, H - 28 * mm, W, 28 * mm, fill=1, stroke=0)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("DVB", 15)
    c.drawString(20 * mm, H - 15 * mm, ACADEMY["brand"])
    c.setFont("DV", 9)
    c.drawString(20 * mm, H - 21 * mm, f'{ACADEMY["company"]} · {ACADEMY["address"]} · {ACADEMY["email"]}')
    c.setFillColorRGB(0.13, 0.13, 0.25)
    size = 16
    while pdfmetrics.stringWidth(title, "DVB", size) > W - 40 * mm:
        size -= 0.5
    c.setFont("DVB", size)
    c.drawCentredString(W / 2, H - 42 * mm, title)


def wrap(c, text, x, y, width, font="DV", size=10.5, leading=15):
    c.setFont(font, size)
    words, line = text.split(), ""
    for w in words:
        test = f"{line} {w}".strip()
        if pdfmetrics.stringWidth(test, font, size) > width:
            c.drawString(x, y, line)
            y -= leading
            line = w
        else:
            line = test
    if line:
        c.drawString(x, y, line)
        y -= leading
    return y


def field(c, label, y, x=20 * mm, w=W - 40 * mm):
    c.setFont("DV", 9.5)
    c.setFillColorRGB(0.3, 0.3, 0.42)
    c.drawString(x, y + 2, label)
    c.setStrokeColorRGB(0.7, 0.7, 0.8)
    c.line(x, y - 9, x + w, y - 9)
    c.setFillColorRGB(0.13, 0.13, 0.25)
    return y - 24


def footer(c):
    c.setFont("DV", 8)
    c.setFillColorRGB(0.45, 0.45, 0.55)
    c.drawString(20 * mm, 12 * mm, "Образец. Попълнете, подпишете и прикачете при онлайн записването или изпратете на " + ACADEMY["email"])


# ——— Заявление ———
c = canvas.Canvas(os.path.join(OUT, "zayavlenie.pdf"), pagesize=A4)
c.setTitle("Заявление за записване — Рея")
header(c, "ЗАЯВЛЕНИЕ ЗА ЗАПИСВАНЕ")
y = H - 56 * mm
y = wrap(c, f'До {ACADEMY["company"]}', 20 * mm, y, W - 40 * mm, "DVB")
y -= 6
for label in [
    "Име, презиме и фамилия на родителя/настойника",
    "Телефон и имейл за връзка",
    "Име, презиме и фамилия на ученика",
    "Клас и училище през текущата учебна година",
    "Код на курса/групата (напр. 01-07) или пробен изпит",
]:
    y = field(c, label, y)
y -= 4
y = wrap(
    c,
    "С настоящото заявявам желанието си детето ми да бъде записано в посочения курс. Запознат/а съм с условията "
    "на обучение, графика и таксата, както и с това, че таксата се заплаща авансово и не се възстановява при пропуснати занятия.",
    20 * mm, y, W - 40 * mm,
)
y -= 26
c.setFont("DV", 10)
c.drawString(20 * mm, y, "Дата: ....................")
c.drawRightString(W - 20 * mm, y, "Подпис на родителя: ..............................")
footer(c)
c.save()

# ——— Декларация ———
c = canvas.Canvas(os.path.join(OUT, "deklaracia-gdpr.pdf"), pagesize=A4)
c.setTitle("Декларация за съгласие за обработка на лични данни — Рея")
header(c, "ДЕКЛАРАЦИЯ ЗА СЪГЛАСИЕ ЗА ОБРАБОТКА НА ЛИЧНИ ДАННИ")
y = H - 56 * mm
y = field(c, "Долуподписаният/ата (име, презиме, фамилия на родителя/настойника)", y)
y = field(c, "в качеството си на родител/настойник на (име, презиме, фамилия на ученика)", y)
y -= 4
paras = [
    f'Декларирам, че съм информиран/а и давам съгласието си {ACADEMY["company"]} (администратор на лични данни) да обработва '
    "личните данни на ученика и моите лични данни — имена, данни за контакт, клас и учебни резултати — за целите на "
    "организацията на обучението, водене на електронен дневник, комуникация и счетоводна отчетност.",
    "Информиран/а съм, че данните се обработват съгласно Регламент (ЕС) 2016/679 (GDPR) и Закона за защита на личните данни, "
    "съхраняват се за срока, необходим за посочените цели и според законовите изисквания, и не се предоставят на трети лица "
    "освен в предвидените от закона случаи или на обработващи лица, действащи от името на администратора.",
    "Запознат/а съм с правото си на достъп, коригиране, изтриване, ограничаване на обработването, преносимост и възражение, "
    "както и с правото да оттегля съгласието си по всяко време чрез писмено искане до администратора, без това да засяга "
    "законосъобразността на обработването преди оттеглянето. Имам право на жалба до Комисията за защита на личните данни.",
    f'Контакт с администратора: {ACADEMY["email"]}, тел. {ACADEMY["phone"]}.',
]
for ptext in paras:
    y = wrap(c, ptext, 20 * mm, y, W - 40 * mm)
    y -= 6
y -= 20
c.setFont("DV", 10)
c.drawString(20 * mm, y, "Дата: ....................")
c.drawRightString(W - 20 * mm, y, "Подпис: ..............................")
c.setFont("DV", 8)
c.setFillColorRGB(0.6, 0.25, 0.3)
c.drawString(20 * mm, 18 * mm, "Текстът е образец и следва да бъде прегледан от администратора на лични данни преди използване.")
footer(c)
c.save()
print("OK", os.listdir(OUT))
