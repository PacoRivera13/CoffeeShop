using CoffeeShop.Domain.Entities;

namespace CoffeeShop.Application.Inventory;

public static class InventoryConstraints
{
    public const int MaxRestockGrams = 1_000_000;
    public const int MaxPageSize = 100;
}

public sealed record InventoryItem(int ProductId, string Name, int StockG, DateTimeOffset? LastMovementAt);

/// <summary>Stock level of a product against the configured thresholds; never-stocked products are OutOfStock.</summary>
public enum StockStatus
{
    Healthy,
    Low,
    Critical,
    OutOfStock,
}

/// <summary>Stock thresholds in grams (Inventory:LowStockG, Inventory:CriticalStockG); 0 &lt;= critical &lt; low.</summary>
public sealed record InventorySettings(int LowStockG, int CriticalStockG)
{
    public const int DefaultLowStockG = 2000;
    public const int DefaultCriticalStockG = 500;

    /// <summary>0 g is OutOfStock, up to CriticalStockG is Critical, up to LowStockG is Low, anything above is Healthy.</summary>
    public StockStatus Classify(int stockG) =>
        stockG <= 0 ? StockStatus.OutOfStock
        : stockG <= CriticalStockG ? StockStatus.Critical
        : stockG <= LowStockG ? StockStatus.Low
        : StockStatus.Healthy;
}

public sealed record InventorySummary(
    long TotalStockG, int HealthyCount, int LowCount, int CriticalCount, int OutOfStockCount, InventorySettings Thresholds)
{
    public static InventorySummary From(IEnumerable<InventoryItem> items, InventorySettings settings)
    {
        var statuses = items.Select(i => (i.StockG, Status: settings.Classify(i.StockG))).ToList();
        int Count(StockStatus status) => statuses.Count(s => s.Status == status);
        return new InventorySummary(
            statuses.Sum(s => (long)s.StockG),
            Count(StockStatus.Healthy), Count(StockStatus.Low), Count(StockStatus.Critical), Count(StockStatus.OutOfStock),
            settings);
    }
}

public abstract record RestockResult
{
    public sealed record Done(int ProductId, int StockG, InventoryMovement Movement) : RestockResult;

    public sealed record Invalid(string Message) : RestockResult;

    public sealed record ProductNotFound : RestockResult;

    /// <summary>The restock would push the stock past what the stock column can hold; nothing was written.</summary>
    public sealed record StockLimitExceeded(int StockG) : RestockResult;
}

public sealed record MovementPage(IReadOnlyList<InventoryMovement> Items, int Page, int PageSize, int TotalCount);

public interface IInventoryService
{
    Task<IReadOnlyList<InventoryItem>> ListAsync(CancellationToken ct);

    Task<RestockResult> RestockAsync(int productId, int grams, CancellationToken ct);

    /// <summary>Returns null when the product does not exist.</summary>
    Task<MovementPage?> GetMovementsAsync(int productId, int page, int pageSize, CancellationToken ct);
}
