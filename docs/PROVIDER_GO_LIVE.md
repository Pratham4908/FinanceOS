# Provider go-live checklist

Before enabling direct financial synchronization:

- [ ] Select a legitimate consent-based provider.
- [ ] Verify current API documentation and permitted use.
- [ ] Create server-side credentials.
- [ ] Configure redirect URI.
- [ ] Implement consent start.
- [ ] Implement secure code/token exchange.
- [ ] Store provider tokens only server-side.
- [ ] Implement account discovery.
- [ ] Implement transaction discovery.
- [ ] Map provider records through the normalization layer.
- [ ] Enforce external-ID idempotency.
- [ ] Implement revoke/disconnect.
- [ ] Test expired/revoked consent.
- [ ] Test duplicate transactions.
- [ ] Test two independent users.
- [ ] Test provider outage and retry behavior.

Do not mark this checklist complete from a mock/demo connection.
