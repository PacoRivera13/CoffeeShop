using Microsoft.Extensions.Hosting;

namespace CoffeeShop.Infrastructure.Hosting;

/// <summary>Environment names beyond the ASP.NET ones.</summary>
public static class AppEnvironments
{
    /// <summary>Production-like (no developer pages, no dev clock), but the demo seed may run.</summary>
    public const string Demo = "Demo";

    public static bool IsDemo(this IHostEnvironment environment) => environment.IsEnvironment(Demo);
}
