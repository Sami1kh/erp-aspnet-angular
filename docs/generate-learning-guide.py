# -*- coding: utf-8 -*-
"""Generate the Arabic ERP learning-guide PDF (ASP.NET Core + Angular)."""
import os
from xml.sax.saxutils import escape

import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    PageBreak, Paragraph, Preformatted, SimpleDocTemplate, Spacer, Table, TableStyle,
)

OUT = r"C:\Users\lenovo\Desktop\erp asp\ERP-ASP.NET-Core-Learning-Guide.pdf"

# ---------- Fonts (Arial has full Arabic coverage on Windows) ----------
FONTS_DIR = r"C:\Windows\Fonts"
pdfmetrics.registerFont(TTFont("Arial", os.path.join(FONTS_DIR, "arial.ttf")))
pdfmetrics.registerFont(TTFont("Arial-Bold", os.path.join(FONTS_DIR, "arialbd.ttf")))

reshaper = arabic_reshaper.ArabicReshaper()


def ar(text: str) -> str:
    """Reshape + reorder Arabic text so ReportLab renders it RTL correctly."""
    return get_display(reshaper.reshape(text))


PAGE_W = 493  # A4 usable width in points (595 - 2*51pt margins)


def wrap_lines(text: str, font: str, size: float, max_width: float):
    """Word-wrap LOGICAL text first; shaping is applied per line afterwards.

    Applying get_display() to a whole paragraph reverses line order after
    ReportLab re-wraps it, so we pre-wrap into <br/>-joined shaped lines.
    """
    words = text.split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if not cur or pdfmetrics.stringWidth(trial, font, size) <= max_width:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def shaped(text: str, style, max_width: float = PAGE_W):
    lines = wrap_lines(text, style.fontName, style.fontSize, max_width)
    return Paragraph("<br/>".join(ar(escape(line)) for line in lines), style)


# ---------- Styles ----------
DARK = colors.HexColor("#14304D")
BLUE = colors.HexColor("#0D6EFD")

body = ParagraphStyle("BodyAr", fontName="Arial", fontSize=11, leading=18,
                      alignment=TA_RIGHT, spaceAfter=6)
bullet = ParagraphStyle("BulletAr", parent=body, leftIndent=20, firstLineIndent=0,
                        bulletIndent=4, spaceAfter=3)
h1 = ParagraphStyle("H1Ar", fontName="Arial-Bold", fontSize=17, leading=24,
                    textColor=DARK, alignment=TA_RIGHT, spaceBefore=14, spaceAfter=8)
h2 = ParagraphStyle("H2Ar", fontName="Arial-Bold", fontSize=13, leading=19,
                    textColor=colors.HexColor("#1F4E79"), alignment=TA_RIGHT,
                    spaceBefore=10, spaceAfter=4)
note_style = ParagraphStyle("NoteAr", parent=body, fontSize=10.5, leading=17, spaceAfter=0)
cover_title = ParagraphStyle("CoverTitle", fontName="Arial-Bold", fontSize=30, leading=42,
                             textColor=DARK, alignment=TA_CENTER)
cover_sub = ParagraphStyle("CoverSub", fontName="Arial", fontSize=15, leading=24,
                           textColor=colors.HexColor("#444444"), alignment=TA_CENTER)
toc_style = ParagraphStyle("TocAr", parent=body, fontSize=12, leading=22, alignment=TA_RIGHT)
code_style = ParagraphStyle("Code", fontName="Courier", fontSize=7.8, leading=10.5,
                            alignment=TA_LEFT, backColor=colors.HexColor("#F2F4F7"),
                            borderPadding=(6, 6, 6), spaceAfter=8)
qa_q = ParagraphStyle("QaQ", parent=body, fontName="Arial-Bold",
                      textColor=DARK, spaceBefore=8, spaceAfter=2)


def P(text, style=body):
    width = 466 if style is note_style else PAGE_W
    if style is bullet:
        width = PAGE_W - 20
    return shaped(text, style, width)


def B(text):
    return shaped("•  " + text, bullet, PAGE_W - 20)


def H1(text):
    return shaped(text, h1)


def H2(text):
    return shaped(text, h2)


# Arabic comments inside code snippets would render as black squares in
# Courier, so translate the known phrases; strip anything left over.
CODE_AR = {
    "يعتمد على": "depends on",
    "صفر اعتماديات خارجية": "zero external deps",
    "ينفذ واجهات": "implements interfaces of",
    "كود الصنف الفريد": "unique item code",
    "مفتاح أجنبي": "foreign key",
    "علاقة تنقل": "navigation",
    "محسوب، لا يُحفظ": "computed, not stored",
    "أموال بدقة عشرية": "money, decimal precision",
    "لا تكرار لكود الصنف": "SKU must be unique",
    "لا تحذف تصنيفًا له منتجات": "never delete a category that has products",
    "إخفاء المحذوف ناعميًّا": "hide soft-deleted rows",
    "بقية الكيانات": "remaining entities",
    "كمية مطلوبة لكل منتج": "required qty per product",
    "حساب سطر البند والمجموع الفرعي": "line total & subtotal",
    "خصم المخزون مرة لكل منتج مميز": "deduct stock once per distinct product",
    "كل شيء أو لا شيء": "all or nothing",
    "حماية من": "guard against",
    "كان 10 فأصبح 8": "was 10, now 8",
    "ضريبة": "VAT",
    "بند لكل منتج": "one item per product",
    "الأدوار داخل التوكن": "roles inside token",
}


def CODE(text):
    for ar_phrase, en in CODE_AR.items():
        text = text.replace(ar_phrase, en)
    # drop any remaining Arabic glyphs (would be black squares in Courier)
    text = "".join(ch for ch in text if not ("؀" <= ch <= "ۿ"))
    # NOTE: Preformatted renders text literally (no XML parsing), so do NOT
    # escape <, > or & here - escaping would show "&lt;" in the output.
    return Preformatted(text.strip("\n"), code_style)


def NOTE(text):
    t = Table([[P(text, note_style)]], colWidths=[170 * mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#EAF2FB")),
        ("BOX", (0, 0), (-1, -1), 0.7, BLUE),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return t


story = []

# ================= Cover =================
story += [Spacer(1, 38 * mm)]
story.append(shaped("نظام ERP متكامل", cover_title))
story.append(Spacer(1, 4 * mm))
story.append(shaped("ASP.NET Core 8  +  Angular 20", cover_sub))
story.append(Spacer(1, 8 * mm))
story.append(shaped(
    "دليل التعلم من الصفر إلى مستوى Mid-Level شرح كامل للمشروع المرفق طبقةً طبقة، مع سيناريوهات عملية وأسئلة انترفيو بإجابات نموذجية",
    cover_sub))
story.append(Spacer(1, 18 * mm))
story.append(NOTE(
    "المشروع المرفق: مجلد ERP (الـ API بأربع طبقات + الواجهة Angular في مجلد frontend). "
    "الحساب التجريبي بعد التشغيل: admin@erp.local وكلمة المرور Admin@123 — الدور Admin. "
    "هذا الدليل يشرح كل ملف مهم ولماذا كُتب بهذا الشكل، بالترتيب الذي يُبنى به أي مشروع ERP حقيقي."))
story.append(PageBreak())

# ================= TOC =================
story.append(H1("محتويات الدليل"))
toc = [
    "1. خارطة المشروع: لماذا ERP؟ وما أقسامه؟",
    "2. معمارية الطبقات الأربع وقاعدة الاعتماديات",
    "3. طبقة Domain: الكيانات و BaseEntity والحذف الناعم",
    "4. EF Core: الـ DbContext والإعدادات Fluent API والعلاقات",
    "5. Repository و Unit of Work: لماذا؟ وكيف؟",
    "6. طبقة Application: الـ DTOs والخدمات والتحقق والتحويلات",
    "7. المصادقة والأمان: Identity و JWT والأدوار",
    "8. طبقة API: الـ Controllers والاستجابة الموحدة ومعالجة الأخطاء",
    "9. أهم سيناريو: فاتورة البيع والـ Transaction وخصم المخزون وضريبة 14%",
    "10. الترقيم والبحث والترتيب والداشبورد",
    "11. الاختبارات الآلية xUnit على قاعدة ذاكرة حقيقية",
    "12. واجهة Angular: البنية والمكونات Standalone",
    "13. Angular: التوجيه Routing والحراس Guards والمعترضات Interceptors",
    "14. Angular: النماذج التفاعلية Reactive Forms وبناء الفاتورة FormArray",
    "15. ربط الطرفين: CORS والبيئة وخدمة ErpService وتشغيل النظام كاملًا",
    "16. تشغيل المشروع خطوة بخطوة",
    "17. أسئلة انترفيو من Junior إلى Mid-Level بإجابات نموذجية",
    "18. أخطاء شائعة وحلولها Troubleshooting",
    "19. ماذا بعد؟ خطة تطوير ونقاط جاهزة للـ CV",
]
for line in toc:
    story.append(shaped(line, toc_style))
story.append(Spacer(1, 6 * mm))
story.append(NOTE("طريقة الاستخدام: اقرأ كل فصل ثم افتح الملف المقابل في كود المشروع وطبّق بنفسك. "
                  "الفصول من 9 و13 و14 هي الأهم عمليًّا في الانترفيو."))
story.append(PageBreak())

# ================= 1 =================
story.append(H1("1. خارطة المشروع: لماذا ERP؟ وما أقسامه؟"))
story.append(P("نظام ERP هو نظام إدارة موارد المؤسسة: برنامج واحد يجمع أقسام الشركة "
               "(المخزون، المبيعات، المشتريات، العملاء، الموارد البشرية) في مكان واحد بقاعدة بيانات واحدة. "
               "هو المشروع المثالي للـ CV لأنه يجمع كل ما يُطلب من مطور .NET: قواعد بيانات، علاقات، "
               "صلاحيات، تقارير، وواجهة كاملة."))
story.append(P("مشروعنا ينقسم إلى جزأين: خلفية ASP.NET Core بالخلفية (API) وواجهة Angular بالواجهة. "
               "الواجهة لا تحتوي أي منطق عمل حقيقي؛ كل القواعد (خصم المخزون، الضريبة، الصلاحيات) تُنفّذ في السيرفر."))
story.append(H2("أقسام النظام الستة"))
for t in [
    "المصادقة Auth: تسجيل دخول المستخدمين بأدوار مختلفة (Admin و Sales و Accountant و HR).",
    "الكتالوج: التصنيفات Categories والمنتجات Products مع الكميات والأسعار وكود الصنف SKU.",
    "إدارة العملاء والموردين Customers و Suppliers.",
    "المبيعات: فواتير البيع Sales Invoices بحساب الضريبة وخصم المخزون.",
    "المشتريات: أوامر الشراء Purchases التي تزيد المخزون عند الاستلام.",
    "الموارد البشرية: الأقسام Departments والموظفون Employees، ثم لوحة متابعة Dashboard تجمع مؤشرات كل الأقسام.",
]:
    story.append(B(t))
story.append(NOTE("قاعدة ذهبية ستتكرر في الدليل كله: الواجهة تعرض وتجمع البيانات، والسيرفر هو صاحب القرار. "
                  "أي قاعدة عمل تضعها في الواجهة فقط يمكن تجاوزها؛ لذلك كل تحقق مهم موجود في الـ API أيضًا."))

# ================= 2 =================
story.append(H1("2. معمارية الطبقات الأربع وقاعدة الاعتماديات"))
story.append(P("بدل وضع كل شيء في مشروع واحد، قسّمنا الحل إلى أربعة مشاريع. هذا هو النمط نفسه "
               "المستخدم في Clean Architecture لكن بصورة مبسطة موثقة: كل طبقة مسؤولية واحدة واضحة، "
               "والاعتماديات تسير في اتجاه واحد فقط من الخارج إلى الداخل."))
story.append(CODE(r"""
ERP.API             Controllers + Program.cs + Middleware + Swagger
   |  يعتمد على
ERP.Application     DTOs + Services + Validators + Interfaces
   |  يعتمد على
ERP.Domain          Entities + Enums (صفر اعتماديات خارجية)
   ^
ERP.Infrastructure  EF Core + Identity + JWT (ينفذ واجهات Application)
"""))
story.append(H2("قاعدة الاعتماديات ولماذا تهم في الانترفيو"))
for t in [
    "الـ Domain لا يعرف EF Core ولا ASP.NET؛ هو كيانات (Classes) فقط، لذلك يمكن اختباره وحده وتغيير قاعدة البيانات دون لمسه.",
    "الـ Application يحتوي قواعد العمل ويعرّف واجهات (Interfaces) لما يحتاجه من الخارج، مثل المستودعات وخدمة التوكن.",
    "الـ Infrastructure ينفّذ تلك الواجهات فعليًّا: هنا يعيش EF Core و Identity، ويمكن استبدالهما دون تغيير منطق العمل.",
    "الـ API هي نقطة التجميع Composition Root: هنا فقط تُربط الطبقات ببعضها في Program.cs (حقن الاعتماديات).",
]:
    story.append(B(t))
story.append(NOTE("سؤال انترفيو كلاسيكي: ماذا يحدث لو أردنا تغيير قاعدة البيانات من SQL Server إلى PostgreSQL؟ "
                  "الإجابة: نغير مشروع Infrastructure فقط (الحزمة والاتصال والإعدادات)؛ بقية الطبقات لا تتأثر. "
                  "هذا هو ثمن ومكسب المعمارية الطبقية."))

# ================= 3 =================
story.append(H1("3. طبقة Domain: الكيانات و BaseEntity والحذف الناعم"))
story.append(P("الكيان Entity هو تمثيل لشيء حقيقي في البيزنس: منتج، عميل، فاتورة. كل كياناتنا ترث من "
               "صنف أساسي واحد يمنحها الهوية وحقول التدقيق (متى أُنشئت ومتى عُدّلت) وعلم الحذف الناعم."))
story.append(CODE(r"""
public abstract class BaseEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; }
}

public class Product : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;   // كود الصنف الفريد
    public decimal Price { get; set; }
    public int StockQuantity { get; set; }
    public int ReorderLevel { get; set; } = 5;
    public Guid CategoryId { get; set; }               // مفتاح أجنبي
    public Category Category { get; set; } = null!;   // علاقة تنقل
    public bool IsLowStock => StockQuantity <= ReorderLevel; // محسوب، لا يُحفظ
}
"""))
story.append(H2("الحذف الناعم Soft Delete"))
story.append(P("بدل حذف الصف من قاعدة البيانات نهائيًّا، نضع IsDeleted = true ويبقى السجل موجودًا. "
               "السبب في نظام ERP حاسم: لا يجوز اختفاء فاتورة قديمة من التقارير لأن منتجها حُذف. "
               "نخفي المحذوفات عن الاستعلامات العادية باستخدام مرشحات استعلام Query Filters في EF Core (الفصل التالي)."))
story.append(H2("العلاقات الأساسية في نموذج البيانات"))
for t in [
    "منتج ينتمي لتصنيف واحد Category وله مورد اختياري Suppliers.",
    "فاتورة بيع تخص عميلًا واحدًا ولها بنود كثيرة InvoiceItems، وكل بند يشير لمنتج واحد.",
    "أمر شراء يخص موردًا واحدًا وله بنود PurchaseItems، وعند استلامه تزيد كميات المخزون.",
    "موظف ينتمي لقسم واحد Department.",
]:
    story.append(B(t))
story.append(NOTE("لاحظ أن كائنات الحسابات (المستخدمون) ليست في الـ Domain: صنف AppUser الذي يرث IdentityUser "
                  "يعيش في Infrastructure حتى لا تتلوث الطبقة النقية باعتماديات الهوية. هذا قرار معمارية مقصود ويُشرح في الانترفيو."))

# ================= 4 =================
story.append(H1("4. EF Core: الـ DbContext والإعدادات والعلاقات"))
story.append(P("EF Core هو طبقة الوصول للبيانات: كائن AppDbContext واحد يمثل الجلسة مع قاعدة البيانات. "
               "يرث من IdentityDbContext ليحصل على جداول المستخدمين والأدوار الجاهزة، ويضيف مجموعات كيانات البيزنس "
               "كمجموعات DbSet لكل نوع."))
story.append(CODE(r"""
public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.Property(p => p.Name).IsRequired().HasMaxLength(200);
        builder.Property(p => p.SKU).IsRequired().HasMaxLength(50);
        builder.Property(p => p.Price).HasPrecision(18, 2);   // أموال بدقة عشرية
        builder.HasIndex(p => p.SKU).IsUnique();              // لا تكرار لكود الصنف
        builder.HasOne(p => p.Category).WithMany(c => c.Products)
               .HasForeignKey(p => p.CategoryId)
               .OnDelete(DeleteBehavior.Restrict);           // لا تحذف تصنيفًا له منتجات
        builder.HasQueryFilter(p => !p.IsDeleted);            // إخفاء المحذوف ناعميًّا
    }
}
"""))
story.append(H2("لماذا Fluent API بدل Data Annotations؟"))
for t in [
    "الإعدادات مجمعة في Infrastructure ولا تلوث كيانات الـ Domain بـ attributes خاصة بقاعدة البيانات.",
    "الدقة العشرية HasPrecision ضرورية للأموال: لا تستخدم float أبدًا للأسعار؛ decimal هو الصحيح.",
    "سلوك الحذف Restrict على العلاقات المهمة يمنع حذف عميل له فواتير أو تصنيف له منتجات، بينما بنود الفاتورة تنحذف مع فاتورتها Cascade.",
    "المرشح العام HasQueryFilter يجعل كل استعلام يتجاهل المحذوف تلقائيًّا دون كتابة شرط في كل مكان.",
]:
    story.append(B(t))
story.append(H2("SQLite مقابل SQL Server"))
story.append(P("المشروع يقرأ إعداد Database:Provider من appsettings: عند القيمة Sqlite يعمل فورًا بملف قاعدة "
               "محلي واحد لسهولة التجربة والانترفيو، وعند SqlServer يستخدم قاعدة حقيقية مع Migrations. "
               "في بيئة التطوير نستخدم EnsureCreated لإنشاء الجداول من النموذج مباشرة، وفي الإنتاج تُستخدم Migrations. "
               "الاختبارات تستخدم SQLite في الذاكرة (الفصل 11)."))
story.append(NOTE("حقل التدقيق يُدار مركزيًّا: تجاوزنا SaveChanges في الـ DbContext لتعيين CreatedAt عند الإضافة "
                  "و UpdatedAt عند التعديل تلقائيًّا، فلا ينسى أي مطور تحديثها يدويًّا."))

# ================= 5 =================
story.append(H1("5. Repository و Unit of Work: لماذا؟ وكيف؟"))
story.append(P("طبقة المستودع Repository تعزل كود الوصول للبيانات خلف واجهة بسيطة (أضف، احذف، ابحث، أعد صفحة) "
               "بعيدًا عن تفاصيل EF. ووحدة العمل Unit of Work تجمع عدة مستودعات وتنسّق حفظها دفعة واحدة حتى تتحقق "
               "الذرية Atomicity: إما تنجح العملية كلها أو لا تُحفظ أي نتيجة جزئية."))
story.append(CODE(r"""
public interface IUnitOfWork
{
    IGenericRepository<Product> Products { get; }
    IGenericRepository<Customer> Customers { get; }
    IGenericRepository<SalesInvoice> SalesInvoices { get; }
    // ... بقية الكيانات
    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task<IAppTransaction> BeginTransactionAsync(CancellationToken ct = default);
}
"""))
story.append(H2("نقاط دقيقة في تنفيذنا"))
for t in [
    "مستودع عام واحد GenericRepository<T> يخدم كل الكيانات بدل نسخ الكود ثماني مرات.",
    "الاستعلامات للقراءة تستخدم AsNoTracking لتوفير الذاكرة، بينما القراءة بغرض التعديل تكون متتبعة Tracked حتى يلتقط EF التغييرات.",
    "المسارات النصية للعلاقات (مثل \"Items.Product\") تُمرر للـ Include بدل أنواع EF حتى لا تتسرب اعتماديات الإطار إلى الطبقات الداخلية.",
    "المعاملة مجردة خلف IAppTransaction حتى لا تعتمد طبقة Application على أنواع EF Core؛ التنفيذ الفعلي في UnitOfWork داخل Infrastructure.",
]:
    story.append(B(t))
story.append(NOTE("في الانترفيو يُسأل دائمًا: Repository ضد EF DbContext مباشرة؟ الإجابة المتوازنة: المستودع يسهّل "
                  "الاختبار ويعزل التعقيد، لكنه لا يُستخدم بطريقة معقدة (تسريب IQueryable). مشروعنا يريك الطريق الأوسط العملي."))

# ================= 6 =================
story.append(H1("6. طبقة Application: الـ DTOs والخدمات والتحقق والتحويلات"))
story.append(P("هذه قلب النظام. الكيانات للبيانات الداخلية ولا تُعرَض كما هي للواجهة أبدًا؛ نستخدم كائنات نقل "
               "بيانات DTOs منفصلة للإدخال Create/Update وللعرض، حتى لا يستطيع العميل تعديل حقول حساسة كالمخزون "
               "أو التلاعب بالهويات."))
story.append(CODE(r"""
public class CreateProductDto
{
    public string Name { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public Guid CategoryId { get; set; }
}

public class CreateProductDtoValidator : AbstractValidator<CreateProductDto>
{
    public CreateProductDtoValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.SKU).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Price).GreaterThan(0);
        RuleFor(x => x.CategoryId).NotEmpty();
    }
}
"""))
story.append(H2("تقسيم المسؤوليات داخل كل خدمة"))
for t in [
    "التحقق الشكلي من البيانات في FluentValidation (اسم فارغ، سعر سالب) ويعمل تلقائيًّا في طبقة الـ API.",
    "التحقق البيزنس في الخدمة نفسها: تكرار الـ SKU، وجود التصنيف، كفاية المخزون، مع استثناءات مخصصة BusinessException و NotFoundException.",
    "التحويل Entity إلى DTO يدوي بامتدادات صريحة ToDto و UpdateFrom: بدون انعكاسات وقت تشغيل وبدون اعتماديات خارجية، وكل تحويل يراه المترجم.",
    "كل عملية قائمة تعيد PagedResult موحدًا: عناصر الصفحة وعدد الكل وعدد الصفحات ووجود سابق/تالٍ.",
]:
    story.append(B(t))
story.append(P("قررنا الابتعاد عن AutoMapper عمدًا: النسخ الحديثة الشائعة تحمل ثغرات معلنة في NuGet وقيود ترخيص، "
               "والتحويل اليدوي في مشروع بهذا الحجم واضح وسريع وآمن نوعيًّا. اذكر هذا القرار بثقة في الانترفيو مع بدائله."))
story.append(NOTE("نمط الاستثناءات: الخدمة ترمي BusinessException عند كسر قاعدة عمل، والـ API يترجمها آليًّا إلى رد HTTP 400 "
                  "بشكل موحد (الفصل 8). هكذا تبقى الخدمات نظيفة بلا HTTP."))

# ================= 7 =================
story.append(H1("7. المصادقة والأمان: Identity و JWT والأدوار"))
story.append(P("المصادقة Authentication تعني من أنت، والتفويض Authorization يعني ماذا يحق لك. "
               "نستخدم ASP.NET Identity لإدارة المستخدمين وتجزئة كلمات المرور Hashing وسياسات القوة، "
               "ونُصدر توكن JWT عند تسجيل الدخول تحمله الواجهة في كل طلب تالٍ."))
story.append(CODE(r"""
var claims = new List<Claim>
{
    new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
    new(ClaimTypes.Name, user.UserName ?? string.Empty),
    new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
    new("fullName", user.FullName)
};
foreach (var role in roles)
    claims.Add(new Claim(ClaimTypes.Role, role));   // الأدوار داخل التوكن

var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings.SecretKey));
var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
"""))
story.append(H2("كيف يعمل JWT ببساطة؟"))
for t in [
    "التوكن ثلاث قطع مفصولة بنقط: رأس Header وبايلود Payload (الادعاءات) وتوقيع Signature بمفتاح سري.",
    "السيرفر لا يخزّن التوكن؛ عند كل طلب يتحقق من التوقيع والانتهاء والجهة المصدرة والجمهور، فإن تغير حرف واحد فشل التحقق.",
    "الأدوار Roles مثل Admin و Sales و Accountant و HR تُزرع في البذرة Idempotent ولا تتكرر عند إعادة التشغيل.",
    "الإنشاء في الـ API مقيد بدور Admin فقط، والحذف كذلك؛ الاستعلامات متاحة لأي مستخدم مسجل، وكل قاعدة مشروحة في الـ Controller.",
    "زر القفل في Swagger يسمح بإلصاق التوكن وتجربة كل نقطة محمية مباشرة من المتصفح.",
]:
    story.append(B(t))
story.append(NOTE("لا تخزّن كلمة مرور أبدًا كنص واضح. Identity يستخدم تجزئة آمنة مع ملح Salt ومعايرة PBKDF2، "
                  "ومفتاح JWT السري في هذا المشروع التجريبي يجب تغييره في أي بيئة حقيقية وحفظه في متغيرات بيئة أو مخزن أسرار."))

# ================= 8 =================
story.append(H1("8. طبقة API: الـ Controllers والاستجابة الموحدة ومعالجة الأخطاء"))
story.append(P("الوحدات Tags في الـ API رفيعة: تستقبل الطلب، تستدعي الخدمة، وتعيد النتيجة داخل غلاف موحد. "
               "منطق العمل كله في Application، فتسهل إعادة استخدام الخدمات مستقبلًا مع واجهة أخرى."))
story.append(CODE(r"""
try { await _next(context); }
catch (Exception ex)
{
    var (statusCode, message) = ex switch
    {
        NotFoundException        => (HttpStatusCode.NotFound, ex.Message),
        UnauthorizedAppException => (HttpStatusCode.Unauthorized, ex.Message),
        BusinessException        => (HttpStatusCode.BadRequest, ex.Message),
        ValidationException v    => (HttpStatusCode.BadRequest, "Validation failed."),
        _                        => (HttpStatusCode.InternalServerError, "Unexpected error")
    };
    // تُكتب الاستجابة JSON بالغلاف الموحد ApiResponse
}
"""))
story.append(H2("الغلاف الموحد ApiResponse"))
for t in [
    "كل رد له الشكل نفسه: success و message و data و errors؛ فلا تحتاج الواجهة تخمين شكل كل نقطة.",
    "المعالج العام ExceptionMiddleware هو أول ما يُركّب في خط الأنابيب فيلتقط أخطاء أي Controller ويترجمها وفق الجدول أعلاه.",
    "أخطاء التحقق من FluentValidation تُحوّل إلى 400 مع قائمة رسائل لكل حقل، فيعرضها الفرونت بجانب الحقول.",
    "التحقق من التوكن والصلاحيات يتم في خط الأنابيب قبل الوصول للـ Controller، وأي طلب بلا توكن يحصل على 401 فورًا.",
]:
    story.append(B(t))
story.append(NOTE("رموز الحالة تُستخدم بمعناها الصحيح: 201 عند إنشاء مورد مع رابط مكانه CreatedAtAction، "
                  "و 404 للغير موجود، و 400 لكسر قاعدة عمل، و 401 لعدم تسجيل الدخول. الانترفيو يلاحظ هذا."))

# ================= 9 =================
story.append(H1("9. أهم سيناريو: فاتورة البيع والخصم وضريبة 14%"))
story.append(P("إنشاء فاتورة ليس إدخال صفوف فحسب: يجب التحقق من العميل والمنتجات وكفاية المخزون وحساب "
               "المجموع الفرعي والخصم وضريبة القيمة المضافة 14% ثم خصم الكميات من المخزون وحفظ الفاتورة ببنودها. "
               "لو فشل أي جزء وجب التراجع عن الكل. لذلك يعمل السيناريو داخل معاملة قاعدة بيانات واحدة."))
story.append(CODE(r"""
await using var transaction = await _uow.BeginTransactionAsync(ct);
try
{
    foreach (var item in dto.Items)
    {
        var product = await _uow.Products.GetByIdAsync(item.ProductId)
            ?? throw new NotFoundException(nameof(Product), item.ProductId);
        if (product.StockQuantity < needed)   // كمية مطلوبة لكل منتج
            throw new BusinessException($"Insufficient stock for '{product.Name}'. Available: ...");
        // حساب سطر البند والمجموع الفرعي
    }
    product.StockQuantity -= totalQuantity;    // خصم المخزون مرة لكل منتج مميز
    var taxAmount = Math.Round((subTotal - discount) * 0.14m, 2);
    await _uow.SalesInvoices.AddAsync(invoice);
    await _uow.SaveChangesAsync(ct);
    await transaction.CommitAsync(ct);          // كل شيء أو لا شيء
}
catch { await transaction.RollbackAsync(ct); throw; }
"""))
story.append(H2("تفاصيل تستحق أن تُشرح شفهيًّا"))
for t in [
    "تجميع الكميات لكل منتج مميز قبل التحقق، حتى لا يُخدع النظام ببندين لنفس المنتج كلٌّ منهما منفردًا أقل من المخزون.",
    "سعر البند: إن أرسل العميل صفرًا نستخدم سعر المنتج الحالي؛ وإلا نستخدم السعر المرسل (حالات خصم خاصة).",
    "رقم الفاتورة يُولّد بصيغة INV-YYYYMMDD-#### من عدّ الفواتير الحالية داخل المعاملة.",
    "إلغاء فاتورة عملية عكسية: تعيد كل بند إلى المخزون ثم تغيّر الحالة إلى Cancelled داخل معاملة أيضًا، ولا تُحذف الفاتورة.",
    "استلام أمر شراء معكوس الاتجاه: يزيد المخزون ويحوّل الحالة من Pending إلى Received.",
]:
    story.append(B(t))
story.append(NOTE("المعادلة: الإجمالي = (المجموع الفرعي − الخصم) + ضريبة 14% من الصافي، مع تقريب الضريبة لمنزلتين عشريتين. "
                  "مثال رقمي للتجربة: منتج 45,000 جنيه × 1 = فاتورة إجماليها 51,300. جرّب ذلك في Swagger بنفسك."))

# ================= 10 =================
story.append(H1("10. الترقيم والبحث والترتيب والداشبورد"))
story.append(P("القوائم في ERP قد تضم آلاف السجلات؛ لا تُرسل كلها أبدًا. كل قائمة تقبل معلمات موحدة "
               "رقم الصفحة وحجمها وكلمة بحث ومرتّبًا واتجاهًا، وترد بعدد الصفحات ومعلومات التنقل."))
story.append(CODE(r"""
public class PaginationRequest
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? Search { get; set; }
    public string? SortBy { get; set; }          // name | price | stock | createdAt
    public string SortDirection { get; set; } = "desc";
    public int EffectivePageSize => Math.Clamp(PageSize, 1, 100); // حماية من pageSize=100000
}
"""))
story.append(H2("الداشبورد"))
for t in [
    "عدّ العملاء والمنتجات والموردين والموظفين مع تنبيه المنتجات منخفضة المخزون (الكمية أقل من حد إعادة الطلب).",
    "إيرادات وعدد فواتير اليوم والشهر الحالي عبر نطاق تاريخي [بداية الشهر، بداية الشهر التالي) وهو أسلوب آمن عبر المزودات.",
    "آخر خمس فواتير لعرضها في الواجهة مباشرة، مع استبعاد الملغية من الإيرادات.",
]:
    story.append(B(t))
story.append(NOTE("أمان الترتيب: عمود الترتيب يُختار من قائمة بيضاء داخل الخدمة ولا يُبنى نص SQL من مدخلات المستخدم أبدًا."))

# ================= 11 =================
story.append(H1("11. الاختبارات الآلية xUnit"))
story.append(P("الاختبارات الجيدة تثبت قواعد العمل لا شكل الشاشات. اختباراتنا تعمل Against قاعدة SQLite حقيقية "
               "في الذاكرة: نفس EF Core ونفس المعاملات، بلا محاكاة Mocks مخادعة لسيناريو الفاتورة."))
story.append(CODE(r"""
_connection = new SqliteConnection("DataSource=:memory:");
_connection.Open();
_context = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
    .UseSqlite(_connection).Options);
_context.Database.EnsureCreated();
// زرع منتج وعميل ثم:
var invoice = await _service.CreateAsync(dto);
Assert.Equal(228m, invoice.Total);          // 200 + ضريبة 28
Assert.Equal(8, _product.StockQuantity);    // كان 10 فأصبح 8
"""))
story.append(H2("حالات الاختبار الثلاثة"))
for t in [
    "حساب الإجمالي مع الضريبة وخصم المخزون عند إنشاء فاتورة ناجحة.",
    "رمي BusinessException عند طلب كمية أكبر من المخزون مع بقاء المخزون كما هو (دليل عمل التراجع Rollback).",
    "منع تعديل المخزون يدويًّا إلى قيمة سالبة عبر ميزة AdjustStock.",
]:
    story.append(B(t))
story.append(NOTE("شغّل dotnet test من جذر الحل؛ سترى Passed: 3. أضف لاحقًا اختبارات للتحقق من FluentValidation "
                  "واختبارات رفض الوصول بدون توكن على مستوى الـ API إن أردت التوسع."))

# ================= 12 =================
story.append(H1("12. واجهة Angular: البنية والمكونات Standalone"))
story.append(P("طُورت الواجهة بـ Angular 20 بأسلوب Standalone Components الحديث: كل مكون يعلن اعتمادياته "
               "بنفسه في مصفوفة imports بدل وحدات NgModule، والتوجيه والخدمات تُسجّل مركزيًّا في التهيئة. "
               "النمط نفسه هو مستقبل الإطار رسميًّا."))
story.append(CODE(r"""
src/app/
  core/
    models/models.ts          // واجهات TypeScript مطابقة لعقود الـ API
    services/auth.service.ts  // حالة الجلسة (Signals + localStorage)
    services/erp.service.ts   // عميل API موحد لكل الموارد
    guards/auth.guard.ts      // حماية المسارات والمسارات حسب الدور
    interceptors/auth.interceptor.ts  // حقن التوكن ومعالجة 401
  layout/main-layout.component.ts    // الهيكل: قائمة جانبية + ترويسة
  features/
    auth/login.component.ts
    dashboard/dashboard.component.ts
    products / categories / customers / suppliers
    invoices (+ invoice-create) / purchases / employees
"""))
story.append(H2("مبادئ تنظيم الواجهة"))
for t in [
    "الخدمات في core قابلة للمشاركة؛ صفحات المزايا Features مستقلة وقابلة للنمو دون تشابك.",
    "كل استدعاء API يمر عبر ErpService أو AuthService؛ لا HttpClient مباشر داخل المكونات فتتوحد معالجة الأخطاء والغلاف.",
    "الواجهات TypeScript مطابقة حرفيًّا لعقود DTOs الخلفية، وأسماء الحقول بحروف صغيرة camelCase كما يرسلها الـ API.",
    "التصميم بـ Bootstrap 5: جداول ونماذج وبطاقات جاهزة بحجم حزمة معقول وبدون مكتبة واجهة ضخمة.",
]:
    story.append(B(t))

# ================= 13 =================
story.append(H1("13. Angular: التوجيه والحراس والمعترضات"))
story.append(P("ثلاث قطع تعمل معًا كمنظومة أمان في الواجهة: الحارس يمنع فتح الصفحة أصلًا بلا جلسة، "
               "ومعترض HTTP يلصق التوكن في كل طلب، ومعترض أخطاء يطرد الجلسة المنتهية إلى صفحة الدخول."))
story.append(CODE(r"""
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  const apiReq = token && req.url.startsWith(environment.apiUrl)
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;
  return next(apiReq);
};

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/login']);
};
"""))
story.append(H2("حالة الجلسة بـ Signals"))
for t in [
    "AuthService يحتفظ بالمستخدم الحالي في signal ويحفظه في localStorage؛ التحديث الصفحي يُبقي الجلسة.",
    "القائمة الجانبية تُخفي روابط الموظفين (Admin وHR) والمشتريات (Admin وAccountant) حسب الدول، لكن الحماية الحقيقية في السيرفر.",
    "مسار invoices/new محمي بحارس أدوار إضافي يقرأ data من تعريف المسار، تمامًا كوسم Authorize في الـ API.",
    "عند انتهاء التوكن ترجع الخلفية بـ 401 فيمسح المعترض الجلسة ويحوّل إلى /login دون انهيار الصفحة.",
]:
    story.append(B(t))
story.append(NOTE("لا تعتمد على إخفاء الروابط وحده: مستخدم متقدم يستطيع فتح المسار يدويًّا. القاعدة: الواجهة للراحة، "
                  "والسيرفر للحماية. مشروعنا يطبق الاثنين."))

# ================= 14 =================
story.append(H1("14. Angular: النماذج التفاعلية وبناء الفاتورة"))
story.append(P("الشاشة الأهم في الواجهة هي إنشاء الفاتورة: عميل وخصم وحالة، ثم جدول بنود ديناميكي "
               "يضيف ويحذف صفوفًا (منتج، كمية، سعر) مع حساب حي للمجموع والضريبة والإجمالي قبل الإرسال."))
story.append(CODE(r"""
form = this.fb.group({
  customerId: ['', Validators.required],
  status: [2],
  discountAmount: [0],
  items: this.fb.array([])              // بند لكل منتج
});

addItem(): void {
  this.items.push(this.fb.group({
    productId: ['', Validators.required],
    quantity: [1, [Validators.required, Validators.min(1)]],
    unitPrice: [0]
  }));
}

private recalc(): void {
  const subTotal = this.items.controls.reduce(
    (sum, c) => sum + (Number(c.value.quantity) || 0) * (Number(c.value.unitPrice) || 0), 0);
  const tax = Math.round(Math.max(subTotal - discount, 0) * 0.14 * 100) / 100;
  this.totals = { subTotal, discount, tax, total: ... };
}
this.form.valueChanges.subscribe(() => this.recalc());
"""))
story.append(H2("لماذا Reactive Forms هنا؟"))
for t in [
    "المصفوفة FormArray تمثل البنود المتكررة طبيعيًّا؛ كل بند مجموعة تحقق مستقلة ولا يمكن إرسال بند ناقص.",
    "عند اختيار منتج يُملأ سعره الحالي تلقائيًّا، ويمكن لمستخدم البيع تعديله؛ والكميات تظهر بقرب اسم المنتج.",
    "الحساب الحي مجرد معاينة: الخلفية تعيد حساب كل شيء وتتحقق من المخزون داخل معاملتها، فلا ثقة بالأرقام القادمة من المتصفح.",
    "زر الإنشاء يُعطّل ما دام النموذج غير صالح، ورسالة الخطأ من الـ API (مثل نفاد المخزون) تُعرض كما هي في أعلى الشاشة.",
]:
    story.append(B(t))
story.append(NOTE("نفس النمط FormArray مستخدم في شاشة أمر الشراء. القاعدة العامة: أي جدول قابل للتكرار في البيزنس = FormArray."))

# ================= 15 =================
story.append(H1("15. ربط الطرفين وتشغيل النظام كاملًا"))
story.append(P("عنوان الخلفية معرف في ملف بيئة واحد environment.ts، وخدمة ErpService تبني المعلمات "
               "UrlParams للترقيم والبحث والترتيب والفلاتر، وتفك غلاف ApiResponse في كل طريقة. "
               "المتصفح (4200) والـ API (5055) منشآن مختلفان لذلك يسمح CORS الخلفية بالاتصال من منشآت التطوير المذكورة."))
story.append(CODE(r"""
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5055/api'
};
"""))
story.append(H2("أوامر التشغيل"))
story.append(CODE(r"""
# Terminal 1: API
dotnet run --project src\ERP.API\ERP.API.csproj --urls http://localhost:5055

# Terminal 2: Angular
cd frontend
npm install
npx ng serve --port 4200
"""))
story.append(P("ثم افتح http://localhost:4200 وسجّل دخولًا بـ admin@erp.local و Admin@123. "
               "بديلًا يتوفر Docker Compose يشغّل قاعدة SQL Server والـ API والواجهة (nginx) بثلاثة خدمات."))
story.append(NOTE("ملاحظة إنتاجية: في النشر الحقيقي يُبنى الـ Angular بناء إنتاج ويُقدّم من نفس نطاق الـ API "
                  "أو خلف خادم ويب، ويُضبط apiUrl على المسار النسبي، ولا يُترك CORS مفتوحًا لكل المنشآت."))

# ================= 16 =================
story.append(H1("16. تشغيل المشروع خطوة بخطوة"))
for i, t in enumerate([
    "ثبّت .NET 8 SDK من موقع مايكروسوفت، وثبّت Node.js 20 أو أحدث.",
    "من داخل مجلد ERP شغّل الـ API: dotnet run مع --urls http://localhost:5055. أول تشغيل يبني قاعدة SQLite المحلية (erp.db) ويزرع البيانات التجريبية والأدوار والمشرف.",
    "جرّب Swagger على /swagger بلا توكن لمشاهدة رفض البوابة 401، ثم من POST /api/auth/login خذ التوكن والصقه في Authorize.",
    "الآن شغّل الواجهة من مجلد frontend: npm install مرة واحدة ثم npx ng serve، وافتح المنفذ 4200 وسجل الدخول.",
    "جرّب السيناريو الكامل: أنشئ منتجًا ثم عميلًا ثم فاتورة بكمية واحدة؛ لاحظ نقص المخزون وزيادة إيرادات الشهر في الداشبورد، ثم ألغِ الفاتورة وراقب عودة الكمية.",
    "أعد التشغيل مرة أخرى وتأكد أن البذرة لا تتكرر (البيانات تبقى كما هي).",
    "للتحقق من الاختبارات: dotnet test من جذر الحل، المتوقع 3 ناجحة.",
], 1):
    story.append(B(f"{i}. {t}"))
story.append(NOTE("لا تحتاج تثبيت SQL Server للتجربة: القاعدة الافتراضية SQLite في ملف واحد. "
                  "للانتقال للإنتاج غيّر Database:Provider إلى SqlServer وولّد Migrations بالأوامر الموثقة في README."))

# ================= 17 =================
story.append(H1("17. أسئلة انترفيو من Junior إلى Mid-Level"))
story.append(P("الإجابات مختصرة لكن كاملة؛ الهدف أن تستطيع شرح كل إجابة على سبورة بيضاء، لا حفظها حرفيًّا."))

qa_backend = [
    ("س1: لماذا فصلت المشروع إلى أربع طبقات؟",
     "لفصل المسؤوليات وعزل الاعتماديات: الـ Domain نقي بلا إطارات، والـ Application لقواعد العمل خلف واجهات، "
     "والـ Infrastructure لتنفيذ EF والهوية، والـ API للربط فقط. المكسب: قابلية اختبار واستبدال قاعدة البيانات دون لمس منطق العمل."),
    ("س2: ما الفرق بين Repository و Unit of Work؟ ولماذا نحتاجهما مع EF Core؟",
     "المستودع غلاف حول عمليات الكيان، ووحدة العمل تنسق حفظ كل المستودعات معًا وتدير المعاملة. "
     "معًا نضمن أن إنشاء الفاتورة وخصم المخزون إما ينجحان معًا أو يتراجعان معًا، ونعزل تفاصيل EF عن منطق العمل."),
    ("س3: كيف يعمل JWT؟ ولماذا لا نخزن الجلسة في السيرفر؟",
     "التوكن موقع رقميًّا ويحمل الادعاءات والأدوار وتاريخ الانتهاء؛ التحقق حسابي بالتوقيع لا بحث في قاعدة. "
     "المكسب قابلية التوسع الأفقي بلا حالة مشتركة، والثمن أن إلغاء التوكن قبل انتهائه يتطلب قائمة إلغاء أو توكن قصير العمر."),
    ("س4: الفرق بين Authentication و Authorization؟ وأين يحدث كلٌّ منهما هنا؟",
     "المصادقة تثبت الهوية (دخول بـ Identity وتوقيع JWT)، والتفويض يقرر الصلاحية بأدوار على الـ Endpoints "
     "مثل حصر حذف المنتجات بـ Admin، وينفذها Middleware قبل الـ Controller وفي الواجهة بحراس المسارات."),
    ("س5: كيف تمنع الـ Race Condition في المخزون عند طلبين متزامنين؟",
     "المعاملة داخل قاعدة البيانات وحدها لا تكفي ضد التزامن الشديد؛ الحلول: مستوى عزل مناسب، أو تحديث شرطي ذري "
     "(UPDATE ... WHERE StockQuantity >= @qty وفحص الصفوف المتأثرة)، أو عمود RowVersion للتفاؤل المتزامن. "
     "في مشروعنا المعاملة تجمع الخطوات وتعيد التراجع عند نقص الكمية، وهي نقطة بداية صحيحة تُستكمل بالحل الذري عند التوسع."),
    ("س6: متى تستخدم EnsureCreated ومتى Migrations؟",
     "EnsureCreated أداة تطوير سريعة تبني الجداول من النموذج دون سجل هجرات، ولا تصلح لتطور المخطط. "
     "Migrations هي الطريق الإنتاجي: كل تغيير مخطط يصبح خطوة موثقة قابلة للمراجعة والتطبيق على أي بيئة."),
    ("س7: لماذا لا تعرض الكيانات مباشرة في الـ API؟",
     "لأنها تكشف بنية التخزين وعلاقات دائرية وحقولًا حساسة، ولأن العميل قد يتلاعب بما يجب ألا يلمسه كنفس المخزون أو المعرفات. "
     "الـ DTOs عقد واضح ومستقر بين الطرفين."),
    ("س8: اشرح الحذف الناعم ومرشحات الاستعلام؟",
     "نعلّم الصف IsDeleted بدل حذفه ونخفيه بمرشح عام في كل استعلام. نحفظ تاريخ التقارير والفواتير، "
     "والتكلفة أن كل استعلام مخصص يحتاج انتباهًا للمرشحات في العلاقات."),
    ("س9: كيف تتعامل مع الأخطاء بشكل موحد؟",
     "الخدمات ترمي استثناءات دلالية، وMiddleware واحد يترجمها لرموز HTTP وأشكال JSON موحدة داخل ApiResponse، "
     "مع تسجيل كامل في السيرفر وعدم تسريب تفاصيل داخلية في الإنتاج."),
    ("س10: متى لا تحتاج Repository أصلًا؟",
     "عندما تكون العمليات مباشرة وبسيطة داخل الـ API فاستخدام DbContext مباشرة أبسط وأوضح. "
     "القيمة الحقيقية للمستودع تظهر في الأنظمة الكبيرة والاختبارات وعزل منطق البيانات."),
]
for q, a in qa_backend:
    story.append(shaped(q, qa_q))
    story.append(P(a))

story.append(H2("أسئلة Angular"))
qa_front = [
    ("س11: كيف تحمي صفحات الواجهة؟ وهل يكفي ذلك أمنيًّا؟",
     "بثلاث طبقات: حارس مسار يمنع الدخول بلا جلسة، حارس أدوار حسب بيانات المسار، ومعترض يضيف التوكن ويطرد المنتهي عند 401. "
     "لا يكفي وحده: الحماية الحقيقية في الـ API بالتوكن والأدوار، والواجهة طبقة راحة وتجربة استخدام."),
    ("س12: ما فائدة Interceptor ولماذا لا نضيف الهيدر في كل خدمة؟",
     "لأن الربط مركزي: كل طلب API يحصل على التوكن تلقائيًّا، وكل 401 يُعالج بمكان واحد. "
     "تعديل سياسة الهيدر يتم مرة واحدة بدل تفتيش عشرات الخدمات."),
    ("س13: الفرق بين Template-driven و Reactive Forms؟ ومتى اخترت الثانية؟",
     "النموذج القالبي بسيط لكنه محدود مع الجداول الدينامكية. النموذج التفاعلي برمجي وقابل للاختبار ويدعم FormArray للبنود المتكررة، "
     "لذلك اعتمدناه في الفاتورة والمشتريات والمنتجات."),
    ("س14: كيف تحافظ على الجلسة بعد تحديث الصفحة؟",
     "نحفظ بيانات التوكن والمستخدم في localStorage ونحمّلها عند بدء الخدمة في Signal؛ "
     "المعاينة بـ Signal تُحدّث الواجهة فور أي تغير في القراءة كمثل الترويسة عند تسجيل الخروج."),
    ("س15: كيف تقلل إعادة الجلب عند قوائم كبيرة؟",
     "الترقيم من السيرفر مع البحث والترتيب عبر معلمات موحدة؛ الواجهة تطلب صفحة واحدة فقط وتعرض معلومات التنقل من رد الخادم. "
     "عند الحاجة لبيانات مرجعية كالتصنيفات تُجلب مرة واحدة بحجم أقصى 100 للاختيارات."),
]
for q, a in qa_front:
    story.append(shaped(q, qa_q))
    story.append(P(a))

# ================= 18 =================
story.append(H1("18. أخطاء شائعة وحلولها"))
troubles = [
    ("401 رغم إرسال التوكن:",
     "تأكد أن زر Authorize أُعطي التوكن وحده بلا بادئة، وأن مفتاح التوقيع في appsettings لم يتغير بين إصدار التوكن والطلب، وأن التوكن لم تنتهِ صلاحيته (ساعتان افتراضيًّا)."),
    ("أخطاء CORS في المتصفح:",
     "منشأ الواجهة 4200 يجب أن يكون ضمن Cors:AllowedOrigins في الـ API، وأعد تشغيل الـ API بعد أي تغيير إعدادات."),
    ("الواجهة لا تصل للـ API (فشل شبكة):",
     "تحقق أن الـ API يعمل على 5055 كما في environment.ts؛ إن شغلت الـ API بمنفذ آخر عدّل القيمة في ملف البيئة ثم أعد تشغيل الواجهة."),
    ("البيانات التجريبية اختفت أو تكررت:",
     "الملف erp.db هو قاعدة SQLite؛ احذفه من مجلد المشروع ليعاد إنشاؤه وزراعته من الصفر عند التشغيل التالي. البذرة محمية بشرط عدم وجود تصنيفات فلا تتكرر."),
    ("خطأ قاعدة عند التبديل إلى SQL Server:",
     "ولّد Migrations أولًا بأمر dotnet ef migrations add Initial ثم شغّل؛ وغيّر نص الاتصال لخادمك. التطبيق لديه احتياطي EnsureCreated في التطوير لكن الهجرات هي الطريق الصحيح."),
    ("منتج لا يظهر بعد حذفه:",
     "هذا مقصود مع الحذف الناعم والمرشح العام؛ السجل باقٍ في القاعدة بـ IsDeleted = true ولا يظهر في القوائم."),
    ("الفاتورة ترفض رغم أن الكمية كافية ظاهريًّا:",
     "تُجمع كميات المنتج نفسه عبر البنود قبل التحقق، وقد تكون الكمية المتاحة أقل من مجموع البنود. راجع رسالة الخطأ فهي تذكر المتاح والمطلوب."),
]
for title, body_text in troubles:
    story.append(shaped(title, qa_q))
    story.append(P(body_text))

# ================= 19 =================
story.append(H1("19. ماذا بعد؟ خطة تطوير ونقاط جاهزة للـ CV"))
story.append(H2("خطوات التطوير التالية حسب الأولوية"))
for t in [
    "إضافة اختبارات تكاملية للـ API بهوية مزيفة واختبارات صلاحيات لكل دور.",
    "تقارير PDF للفواتير (QuestPDF) وتقارير مبيعات مجمعة شهرية.",
    "رفع ملفات صور المنتجات بتخزين محلي آمن مع التحقق من النوع والحجم.",
    "إشعارات مخزون منخفض وإشعارات بريد عند استلام أمر شراء.",
    "نشر كامل بـ Docker Compose الموجود أصلًا وربط CI ببناء واختبار آليين عند كل Push.",
    "تحسين الواجهة بمكتبة مكونات (حوار تأكيد بدل confirm، وجداول فرز) بعد إتقان الأساسيات هنا.",
]:
    story.append(B(t))
story.append(H2("نقاط CV جاهزة للنسخ (بالإنجليزية كما تظهر عادة في السير الذاتية)"))
story.append(CODE(r"""
ERP Management System — ASP.NET Core 8 + Angular (Full-Stack)
ASP.NET Core 8 · EF Core · SQL Server/SQLite · Identity · JWT · Angular 20 · xUnit · Docker

- Built a modular ERP REST API following layered architecture serving auth,
  catalog, CRM, sales & purchases with stock control, HR, and dashboard analytics.
- Implemented JWT authentication with role-based authorization (Admin/Sales/
  Accountant/HR) using ASP.NET Identity; secured endpoints per role.
- Designed invoice/purchase workflows with database transactions ensuring atomic
  stock deduction/restoration; handled VAT (14%), discounts, insufficient stock.
- Applied Repository + Unit-of-Work, DTOs with explicit mapping, FluentValidation,
  global exception middleware, soft delete, audit fields, server-side paging/search.
- Wrote xUnit integration tests over in-memory SQLite; containerized API + SQL
  Server + Angular (nginx) with Docker Compose; documented API with Swagger.
- Built the Angular 20 frontend: JWT interceptors, route/role guards, signal-based
  session state, and CRUD screens — including a reactive-forms invoice builder
  (FormArray) with live VAT/total calculation mirroring the API logic.
"""))
story.append(NOTE("نصيحة أخيرة: لا تلصق النقاط في الـ CV قبل أن تستطيع شرح كل سطر منها بمثال من كودك. "
                  "شغّل النظام بنفسك، اكسر فاتورة عمدًا بكمية زائدة، ألغِ أخرى، وسجل دخولًا بأدوار مختلفة — "
                  "هذه التجارب الصغيرة هي ما يحوّل المشروع من ملفات إلى قصة ترويها بثقة في الانترفيو. بالتوفيق!"))

# ================= Build =================
def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Arial", 8)
    canvas.setFillColor(colors.HexColor("#666666"))
    canvas.drawString(15 * mm, 12 * mm, "ERP Learning Guide - ASP.NET Core 8 + Angular 20")
    canvas.drawRightString(A4[0] - 15 * mm, 12 * mm, str(doc.page))
    canvas.restoreState()


doc = SimpleDocTemplate(OUT, pagesize=A4,
                        leftMargin=18 * mm, rightMargin=18 * mm,
                        topMargin=16 * mm, bottomMargin=18 * mm,
                        title="ERP ASP.NET Core + Angular - Learning Guide",
                        author="ERP Project")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print("PDF written:", OUT, os.path.getsize(OUT), "bytes")
