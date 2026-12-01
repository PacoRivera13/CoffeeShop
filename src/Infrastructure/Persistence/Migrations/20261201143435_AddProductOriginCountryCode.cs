using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CoffeeShop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddProductOriginCountryCode : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OriginCountryCode",
                table: "Products",
                type: "char(2)",
                unicode: false,
                fixedLength: true,
                maxLength: 2,
                nullable: true);

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: 1,
                column: "OriginCountryCode",
                value: "ET");

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: 2,
                column: "OriginCountryCode",
                value: "CO");

            migrationBuilder.UpdateData(
                table: "Products",
                keyColumn: "Id",
                keyValue: 3,
                column: "OriginCountryCode",
                value: "ID");

            // Backfill the demo catalogue (seeded at runtime, not through HasData); Origin text stays as it is.
            migrationBuilder.Sql("""
                UPDATE [Products] SET [OriginCountryCode] = CASE [Name]
                    WHEN 'Chiapas Altura' THEN 'MX'
                    WHEN 'Veracruz Pluma' THEN 'MX'
                    WHEN 'Oaxaca Pluma Hidalgo' THEN 'MX'
                    WHEN 'Huehuetenango' THEN 'GT'
                    WHEN 'Yirgacheffe' THEN 'ET'
                    WHEN 'Cerrado' THEN 'BR'
                END
                WHERE [OriginCountryCode] IS NULL
                  AND [Name] IN ('Chiapas Altura', 'Veracruz Pluma', 'Oaxaca Pluma Hidalgo', 'Huehuetenango', 'Yirgacheffe', 'Cerrado');
                """);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Products_OriginCountryCode",
                table: "Products",
                sql: "[OriginCountryCode] IS NULL OR [OriginCountryCode] COLLATE Latin1_General_BIN LIKE '[A-Z][A-Z]'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Products_OriginCountryCode",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "OriginCountryCode",
                table: "Products");
        }
    }
}
