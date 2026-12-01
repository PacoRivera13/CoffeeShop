namespace CoffeeShop.Domain.Entities;

public class Product
{
    private Product() { }

    public Product(int id, string name, string origin, string roast, string? originCountryCode = null)
    {
        if (originCountryCode is not null && !IsCountryCode(originCountryCode))
            throw new InvalidProductException(
                $"Origin country code must be an uppercase ISO 3166-1 alpha-2 code, got '{originCountryCode}'.");

        Id = id;
        Name = name;
        Origin = origin;
        Roast = roast;
        OriginCountryCode = originCountryCode;
    }

    public int Id { get; private set; }
    public string Name { get; private set; } = null!;
    public string Origin { get; private set; } = null!;
    public string Roast { get; private set; } = null!;

    /// <summary>ISO 3166-1 alpha-2 code (uppercase) of the origin country; null when unknown.</summary>
    public string? OriginCountryCode { get; private set; }

    public List<Sku> Skus { get; private set; } = [];

    private static bool IsCountryCode(string code) => code is [>= 'A' and <= 'Z', >= 'A' and <= 'Z'];
}

public sealed class InvalidProductException(string message) : DomainException(message);
