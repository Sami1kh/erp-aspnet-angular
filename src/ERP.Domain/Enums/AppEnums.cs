namespace ERP.Domain.Enums;

public enum InvoiceStatus
{
    Draft = 1,
    Paid = 2,
    PartiallyPaid = 3,
    Cancelled = 4
}

public enum PurchaseStatus
{
    Pending = 1,
    Received = 2,
    Cancelled = 3
}

public enum CustomerType
{
    Individual = 1,
    Company = 2
}

/// <summary>Central place for role names used by Identity seeding and [Authorize].</summary>
public static class AppRoles
{
    public const string Admin = "Admin";
    public const string Sales = "Sales";
    public const string Accountant = "Accountant";
    public const string HR = "HR";

    public static readonly string[] All = { Admin, Sales, Accountant, HR };
}
