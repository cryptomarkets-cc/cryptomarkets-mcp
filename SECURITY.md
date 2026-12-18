# Security

Please report a vulnerability privately by e-mail to **contact@cryptomarkets.cc**, not in a public issue.
Include what is affected, how to reproduce it and the version. You will get an answer within a few days.

This package keeps no data and needs no credentials. The only secret it can handle is the optional
`CRYPTOMARKETS_API_KEY`, read from the environment and sent only to the configured CryptoMarkets endpoint as
`Authorization: Bearer`. Never put a key in a file you commit.

Only the latest release is supported.
