using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace CoffeeShop.Api.Tests;

[Collection(MsSqlCollection.Name)]
public partial class DevClockTests(MsSqlFixture fixture)
{
    [Fact]
    public async Task An_eight_day_offset_makes_the_scheduled_Yirgacheffe_price_current()
    {
        await using var shifted = await fixture.CreateDemoDatabaseFactoryAsync(("Dev:ClockOffsetDays", "8"));
        int skuId;
        using (var scope = shifted.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<CoffeeShopDbContext>();
            skuId = await db.Skus
                .Where(s => s.Grind == Grind.WholeBean && s.SizeG == 500
                    && s.ProductId == db.Products.Where(p => p.Name == "Yirgacheffe").Max(p => p.Id))
                .Select(s => s.Id).SingleAsync();
        }

        var shiftedPrice = await shifted.CreateClient().GetFromJsonAsync<PriceResponse>($"/skus/{skuId}/price");
        var realPrice = await (await fixture.DemoFactoryAsync()).CreateClient().GetFromJsonAsync<PriceResponse>($"/skus/{skuId}/price");

        Assert.Equal(284.90m, shiftedPrice!.Amount);
        Assert.Equal(259m, realPrice!.Amount);
    }

    [Fact]
    public async Task Price_history_status_follows_the_dev_clock()
    {
        (string, string)[] adminSettings = [("Admin:Email", fixture.AdminEmail), ("Admin:Password", fixture.AdminPassword)];
        await using var shifted = await fixture.CreateDemoDatabaseFactoryAsync([("Dev:ClockOffsetDays", "8"), .. adminSettings]);
        await using var real = await fixture.CreateDemoDatabaseFactoryAsync(adminSettings);
        int skuId;
        using (var scope = real.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<CoffeeShopDbContext>();
            skuId = await db.Skus
                .Where(s => s.Grind == Grind.WholeBean && s.SizeG == 500
                    && s.ProductId == db.Products.Where(p => p.Name == "Yirgacheffe").Max(p => p.Id))
                .Select(s => s.Id).SingleAsync();
        }

        async Task<(decimal, string)[]> HistoryAsync(WebApplicationFactory<Program> factory)
        {
            var client = await MsSqlFixture.ClientForAsync(factory, fixture.AdminEmail, fixture.AdminPassword);
            var history = await client.GetFromJsonAsync<PriceHistoryResponse[]>($"/skus/{skuId}/prices");
            return history!.Select(p => (p.Amount, p.Status)).ToArray();
        }

        Assert.Equal([(284.90m, "Scheduled"), (259m, "Current")], await HistoryAsync(real));
        Assert.Equal([(284.90m, "Current"), (259m, "Superseded")], await HistoryAsync(shifted));
    }

    [Fact]
    public async Task Tokens_stay_on_the_real_clock_while_the_app_clock_is_shifted()
    {
        await using var shifted = await fixture.CreateDemoDatabaseFactoryAsync(("Dev:ClockOffsetDays", "8"));

        var customer = await MsSqlFixture.ClientForAsync(shifted, MsSqlFixture.DemoCustomerEmail, MsSqlFixture.DemoCustomerPassword);

        Assert.Equal(HttpStatusCode.OK, (await customer.GetAsync("/orders")).StatusCode);
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Staging")]
    [InlineData("Demo")]
    public void The_offset_is_rejected_outside_Development(string environment)
    {
        using var factory = fixture.CreateFactory(("Dev:ClockOffsetDays", "8"))
            .WithWebHostBuilder(host => host.UseEnvironment(environment));

        var error = Assert.ThrowsAny<Exception>(() => factory.Server);

        Assert.Contains("Dev__ClockOffsetDays is only allowed", Flatten(error));
    }

    [Fact]
    public void A_malformed_offset_fails_startup()
    {
        using var factory = fixture.CreateFactory(("Dev:ClockOffsetDays", "next week"));

        var error = Assert.ThrowsAny<Exception>(() => factory.Server);

        Assert.Contains("whole number of days", Flatten(error));
    }

    /// <summary>Every "now" must come from the injected TimeProvider, so the dev clock and test clocks reach all of it.</summary>
    [Fact]
    public void Source_never_reads_the_system_clock_directly()
    {
        Assert.Empty(SourceFilesMatching(SystemClock()));
    }

    /// <summary>Migrations run only through dotnet ef or the migration bundle, never from the API process.</summary>
    [Fact]
    public void Source_never_applies_migrations()
    {
        Assert.Empty(SourceFilesMatching(AppliesMigrations()));
    }

    private static List<string> SourceFilesMatching(Regex pattern)
    {
        var src = Path.Combine(RepositoryRoot(), "src");
        return Directory.EnumerateFiles(src, "*.cs", SearchOption.AllDirectories)
            .Where(f => !f.Contains($"{Path.DirectorySeparatorChar}Migrations{Path.DirectorySeparatorChar}")
                && !f.Contains($"{Path.DirectorySeparatorChar}obj{Path.DirectorySeparatorChar}")
                && !f.Contains($"{Path.DirectorySeparatorChar}bin{Path.DirectorySeparatorChar}"))
            .Where(f => pattern.IsMatch(File.ReadAllText(f)))
            .Select(f => Path.GetRelativePath(src, f))
            .ToList();
    }

    [GeneratedRegex(@"\b(Migrate|EnsureCreated)(Async)?\s*\(")]
    private static partial Regex AppliesMigrations();

    // Also catches reading the system TimeProvider directly, which would bypass the shifted and test clocks.
    [GeneratedRegex(@"\bDate(Time|TimeOffset)\.(UtcNow|Now|Today)\b|\bTimeProvider\.System\.Get(UtcNow|LocalNow|Timestamp)\b")]
    private static partial Regex SystemClock();

    private static string RepositoryRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "CoffeeShop.slnx")))
            directory = directory.Parent;
        return directory?.FullName ?? throw new InvalidOperationException("Repository root not found.");
    }

    private static string Flatten(Exception error) =>
        error.InnerException is null ? error.Message : $"{error.Message} {Flatten(error.InnerException)}";
}
