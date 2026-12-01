using CoffeeShop.Application.Inventory;

namespace CoffeeShop.Application.Tests;

public class InventorySettingsTests
{
    private static readonly InventorySettings Settings = new(LowStockG: 2000, CriticalStockG: 500);

    [Theory]
    [InlineData(0, StockStatus.OutOfStock)]
    [InlineData(1, StockStatus.Critical)]
    [InlineData(500, StockStatus.Critical)]
    [InlineData(501, StockStatus.Low)]
    [InlineData(2000, StockStatus.Low)]
    [InlineData(2001, StockStatus.Healthy)]
    public void Classifies_stock_against_the_thresholds(int stockG, StockStatus expected)
    {
        Assert.Equal(expected, Settings.Classify(stockG));
    }

    [Fact]
    public void Summary_counts_each_status_and_totals_the_grams()
    {
        InventoryItem Item(int stockG) => new(0, "x", stockG, null);

        var summary = InventorySummary.From([Item(0), Item(400), Item(1500), Item(6000), Item(13500)], Settings);

        Assert.Equal((21_400L, 2, 1, 1, 1), (summary.TotalStockG, summary.HealthyCount, summary.LowCount, summary.CriticalCount, summary.OutOfStockCount));
        Assert.Same(Settings, summary.Thresholds);
    }
}
