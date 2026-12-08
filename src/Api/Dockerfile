# Build context is the repository root:
#   docker build -f src/Api/Dockerfile -t coffeeshop-api .
#   docker build -f src/Api/Dockerfile --target migrate -t coffeeshop-migrate .
# The SDK stages run on the build machine's platform and cross-target the image's one (TARGETARCH).
FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:11.0 AS restore
ARG TARGETARCH
WORKDIR /src

# Restore first, from the project files only, so the layer is reused until a dependency changes.
COPY Directory.*.props global.json* dotnet-tools.json ./
COPY src/Domain/CoffeeShop.Domain.csproj src/Domain/
COPY src/Application/CoffeeShop.Application.csproj src/Application/
COPY src/Infrastructure/CoffeeShop.Infrastructure.csproj src/Infrastructure/
COPY src/Api/CoffeeShop.Api.csproj src/Api/
RUN case "$TARGETARCH" in \
      amd64) echo linux-x64 ;; \
      arm64) echo linux-arm64 ;; \
      *) echo "Unsupported TARGETARCH '$TARGETARCH'" >&2; exit 1 ;; \
    esac > /rid \
 && dotnet restore src/Api/CoffeeShop.Api.csproj -r "$(cat /rid)"

FROM restore AS build
COPY src/ src/
RUN dotnet publish src/Api/CoffeeShop.Api.csproj -c Release -r "$(cat /rid)" --self-contained false --no-restore \
      -p:UseAppHost=false -o /app

FROM restore AS bundle
RUN dotnet tool restore
COPY src/ src/
RUN dotnet ef migrations bundle -p src/Infrastructure -s src/Api --configuration Release \
      --self-contained -r "$(cat /rid)" -o /bundle/efbundle

# Applies the migrations. The connection string comes at run time: ConnectionStrings__Default or --connection.
FROM mcr.microsoft.com/dotnet/runtime-deps:11.0 AS migrate
ARG VERSION=dev
ARG REVISION=unknown
ARG CREATED=unknown
ARG SOURCE=unknown
LABEL org.opencontainers.image.title="coffeeshop-migrate" \
      org.opencontainers.image.version="$VERSION" \
      org.opencontainers.image.revision="$REVISION" \
      org.opencontainers.image.created="$CREATED" \
      org.opencontainers.image.source="$SOURCE"
WORKDIR /app
COPY --from=bundle /bundle/efbundle .
USER $APP_UID
ENTRYPOINT ["/app/efbundle"]

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
ARG VERSION=dev
ARG REVISION=unknown
ARG CREATED=unknown
ARG SOURCE=unknown
LABEL org.opencontainers.image.title="coffeeshop-api" \
      org.opencontainers.image.version="$VERSION" \
      org.opencontainers.image.revision="$REVISION" \
      org.opencontainers.image.created="$CREATED" \
      org.opencontainers.image.source="$SOURCE"
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "CoffeeShop.Api.dll"]
