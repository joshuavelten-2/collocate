# REST, not gRPC, between services

All service-to-service calls (notably collocation service → parser service) use REST/JSON with contracts described in OpenAPI. We considered gRPC, but its advantages don't apply here: GiNZA parsing takes tens of milliseconds, so serialization cost is negligible; nothing needs streaming; OpenAPI already gives typed contracts. REST stays curl-debuggable and browser-callable. Swapping the internal parser call to gRPC remains a contained future learning exercise if wanted.
