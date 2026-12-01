using CoffeeShop.Application;
using CoffeeShop.Application.Inventory;
using CoffeeShop.Domain.Entities;

namespace CoffeeShop.Api;

/// <summary>Reads and validates the Pricing and Inventory settings; invalid values fail startup.</summary>
public static class SettingsLoader
{
    public const string DefaultCurrencyKey = "Pricing:DefaultCurrency";
    public const string AllowedCurrenciesKey = "Pricing:AllowedCurrencies";
    public const string LowStockKey = "Inventory:LowStockG";
    public const string CriticalStockKey = "Inventory:CriticalStockG";

    public static PricingSettings LoadPricing(IConfiguration configuration)
    {
        if (configuration["Pricing:Currency"] is not null)
            throw new InvalidOperationException("Pricing__Currency was replaced by Pricing__DefaultCurrency and Pricing__AllowedCurrencies.");

        var defaultCurrency = (configuration[DefaultCurrencyKey] ?? "MXN").Trim();
        // A comma-separated value (environment variables) or a list (appsettings array).
        var section = configuration.GetSection(AllowedCurrenciesKey);
        // A list also gives its parent an empty value, so the children win over an empty scalar.
        var children = section.GetChildren().ToList();
        var entries = children.Count > 0 ? children.Select(c => c.Value ?? "").ToArray()
            : section.Value is { } text ? text.Split(',')
            : ["MXN", "USD"];
        var allowed = entries.Select(e => e.Trim()).Where(e => e.Length > 0).Distinct(StringComparer.Ordinal).ToList();

        if (!IsoCurrencies.IsValid(defaultCurrency))
            throw new InvalidOperationException(
                $"Pricing__DefaultCurrency must be a 3-letter uppercase ISO 4217 code, got '{defaultCurrency}'.");
        if (allowed.Count == 0)
            throw new InvalidOperationException("Pricing__AllowedCurrencies must list at least one currency.");
        if (allowed.FirstOrDefault(c => !IsoCurrencies.IsValid(c)) is { } invalid)
            throw new InvalidOperationException(
                $"Pricing__AllowedCurrencies must hold 3-letter uppercase ISO 4217 codes, got '{invalid}'.");
        if (!allowed.Contains(defaultCurrency, StringComparer.Ordinal))
            throw new InvalidOperationException(
                $"Pricing__DefaultCurrency '{defaultCurrency}' must be one of Pricing__AllowedCurrencies ({string.Join(",", allowed)}).");

        return new PricingSettings(defaultCurrency, allowed);
    }

    public static InventorySettings LoadInventory(IConfiguration configuration)
    {
        var low = ReadGrams(configuration, LowStockKey, InventorySettings.DefaultLowStockG);
        var critical = ReadGrams(configuration, CriticalStockKey, InventorySettings.DefaultCriticalStockG);
        if (critical >= low)
            throw new InvalidOperationException(
                $"Inventory__CriticalStockG ({critical}) must be lower than Inventory__LowStockG ({low}).");
        return new InventorySettings(low, critical);
    }

    private static int ReadGrams(IConfiguration configuration, string key, int fallback)
    {
        var text = configuration[key];
        if (text is null)
            return fallback;
        return int.TryParse(text, out var grams) && grams >= 0
            ? grams
            : throw new InvalidOperationException($"{key.Replace(":", "__")} must be a whole number of grams (0 or more), got '{text}'.");
    }
}
