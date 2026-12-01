using CoffeeShop.Domain.Entities;

namespace CoffeeShop.Domain.Tests;

public class ProductTests
{
    [Theory]
    [InlineData("MX")]
    [InlineData(null)]
    public void Accepts_an_uppercase_two_letter_country_code_or_none(string? code)
    {
        var product = new Product(0, "Chiapas Altura", "Mexico, Chiapas", "Medium", code);

        Assert.Equal(code, product.OriginCountryCode);
    }

    [Theory]
    [InlineData("mx")]
    [InlineData("MEX")]
    [InlineData("M")]
    [InlineData("")]
    [InlineData("M1")]
    public void Rejects_a_malformed_country_code(string code)
    {
        Assert.Throws<InvalidProductException>(() => new Product(0, "Chiapas Altura", "Mexico, Chiapas", "Medium", code));
    }
}
