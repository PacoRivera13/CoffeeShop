using CoffeeShop.Application;

namespace CoffeeShop.Api;

public static class PricingEndpoints
{
    public static void MapPricingEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/pricing/currencies", (PricingSettings pricing) =>
                Results.Ok(new CurrenciesResponse(pricing.DefaultCurrency, pricing.AllowedCurrencies)))
            .WithTags("Prices")
            .WithName("GetCurrencies")
            .WithSummary("Returns the default currency and the currencies a price may use. There is no currency conversion.")
            .AllowAnonymous()
            .Produces<CurrenciesResponse>();
    }
}

public sealed record CurrenciesResponse(string Default, IReadOnlyList<string> Allowed);
