using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Pricing;

namespace CoffeeShop.Application;

public interface IPriceStore
{
    /// <summary>Inserts the price; returns false when the database reports a duplicate (sku, effective date).</summary>
    Task<bool> TryAddAsync(EffectivePrice price, CancellationToken ct);

    /// <summary>Returns every price of the SKU, latest EffectiveFrom first.</summary>
    Task<IReadOnlyList<EffectivePrice>> GetHistoryAsync(int skuId, CancellationToken ct);
}

public sealed record CreatePriceCommand(int SkuId, decimal Amount, string Currency, DateTimeOffset EffectiveFrom);

public abstract record CreatePriceResult
{
    public sealed record Created(EffectivePrice Price) : CreatePriceResult;

    public sealed record Invalid(string Message) : CreatePriceResult;

    public sealed record PastDate : CreatePriceResult;

    public sealed record SkuNotFound : CreatePriceResult;

    public sealed record Duplicate : CreatePriceResult;

    /// <summary>The currency is not in Pricing:AllowedCurrencies.</summary>
    public sealed record UnsupportedCurrency(IReadOnlyList<string> Allowed) : CreatePriceResult;
}

/// <summary>Where a price stands relative to the application clock.</summary>
public enum PriceStatus
{
    /// <summary>The price in force now.</summary>
    Current,

    /// <summary>Effective in the future.</summary>
    Scheduled,

    /// <summary>Was in force before the current price.</summary>
    Superseded,
}

public sealed record PriceHistoryItem(EffectivePrice Price, PriceStatus Status)
{
    public bool IsCurrent => Status == PriceStatus.Current;
}

/// <summary>
/// Currencies a price may be written in. There is no conversion: a cart whose prices mix currencies cannot be ordered.
/// </summary>
public sealed record PricingSettings(string DefaultCurrency, IReadOnlyList<string> AllowedCurrencies)
{
    public bool IsAllowed(string currency) => AllowedCurrencies.Contains(currency, StringComparer.Ordinal);
}

public sealed class PriceService(ICatalogReadStore catalog, IPriceStore prices, PricingSettings pricing, TimeProvider clock)
{
    public async Task<CreatePriceResult> CreateAsync(CreatePriceCommand command, CancellationToken ct)
    {
        if (!pricing.IsAllowed(command.Currency))
            return new CreatePriceResult.UnsupportedCurrency(pricing.AllowedCurrencies);

        EffectivePrice price;
        try
        {
            price = new EffectivePrice(0, command.SkuId, command.Amount, command.Currency, command.EffectiveFrom);
        }
        catch (InvalidPriceException ex)
        {
            return new CreatePriceResult.Invalid(ex.Message);
        }

        if (command.EffectiveFrom.UtcDateTime.Date < clock.GetUtcNow().UtcDateTime.Date)
            return new CreatePriceResult.PastDate();

        if (!await catalog.SkuExistsAsync(command.SkuId, ct))
            return new CreatePriceResult.SkuNotFound();

        return await prices.TryAddAsync(price, ct)
            ? new CreatePriceResult.Created(price)
            : new CreatePriceResult.Duplicate();
    }

    /// <summary>Returns null when the SKU does not exist; no item is current when no price applies yet.</summary>
    public async Task<IReadOnlyList<PriceHistoryItem>?> GetHistoryAsync(int skuId, CancellationToken ct)
    {
        var history = await prices.GetHistoryAsync(skuId, ct);

        if (history.Count == 0 && !await catalog.SkuExistsAsync(skuId, ct))
            return null;

        var now = clock.GetUtcNow();
        var current = ResolveCurrent(history, now);
        return history.Select(p => new PriceHistoryItem(p, StatusOf(p, current, now))).ToList();
    }

    private static PriceStatus StatusOf(EffectivePrice price, EffectivePrice? current, DateTimeOffset now) =>
        price == current ? PriceStatus.Current
        : price.EffectiveFrom > now ? PriceStatus.Scheduled
        : PriceStatus.Superseded;

    private static EffectivePrice? ResolveCurrent(IReadOnlyList<EffectivePrice> history, DateTimeOffset now)
    {
        try
        {
            return PriceResolver.Resolve(history, now);
        }
        catch (NoEffectivePriceException)
        {
            return null;
        }
    }
}
