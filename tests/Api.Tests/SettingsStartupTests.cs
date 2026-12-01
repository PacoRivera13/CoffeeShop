using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace CoffeeShop.Api.Tests;

public class SettingsStartupTests
{
    [Theory]
    [InlineData("Pricing:DefaultCurrency", "EUR", "must be one of Pricing__AllowedCurrencies")]
    [InlineData("Pricing:DefaultCurrency", "mxn", "Pricing__DefaultCurrency must be a 3-letter")]
    [InlineData("Pricing:DefaultCurrency", "MX", "Pricing__DefaultCurrency must be a 3-letter")]
    [InlineData("Pricing:AllowedCurrencies", "MXN,US", "Pricing__AllowedCurrencies must hold 3-letter")]
    [InlineData("Pricing:AllowedCurrencies", "MXN,usd", "Pricing__AllowedCurrencies must hold 3-letter")]
    [InlineData("Pricing:AllowedCurrencies", "USD", "must be one of Pricing__AllowedCurrencies")]
    [InlineData("Pricing:AllowedCurrencies", " , ", "must list at least one currency")]
    [InlineData("Pricing:Currency", "MXN", "Pricing__Currency was replaced")]
    [InlineData("Inventory:LowStockG", "500", "must be lower than Inventory__LowStockG")]
    [InlineData("Inventory:CriticalStockG", "-1", "Inventory__CriticalStockG must be a whole number")]
    [InlineData("Inventory:LowStockG", "lots", "Inventory__LowStockG must be a whole number")]
    public void App_fails_at_startup_with_invalid_settings(string setting, string value, string message)
    {
        using var factory = new TestApiFactory().WithWebHostBuilder(host => host.UseSetting(setting, value));

        var ex = Assert.Throws<InvalidOperationException>(() => factory.CreateClient());

        Assert.Contains(message, ex.Message);
    }

    [Fact]
    public void App_starts_with_a_custom_default_inside_the_allowed_list()
    {
        using var factory = new TestApiFactory().WithWebHostBuilder(host => host
            .UseSetting("Pricing:DefaultCurrency", "USD")
            .UseSetting("Pricing:AllowedCurrencies", " MXN , USD ")
            .UseSetting("Inventory:LowStockG", "1000")
            .UseSetting("Inventory:CriticalStockG", "0"));

        factory.CreateClient();
    }

    [Fact]
    public void Allowed_currencies_can_be_a_configuration_list()
    {
        using var factory = new TestApiFactory().WithWebHostBuilder(host => host
            .UseSetting("Pricing:AllowedCurrencies:0", "MXN")
            .UseSetting("Pricing:AllowedCurrencies:1", "EUR"));

        var pricing = factory.Services.GetRequiredService<CoffeeShop.Application.PricingSettings>();

        Assert.Equal(["MXN", "EUR"], pricing.AllowedCurrencies);
    }
}
