# Security Policy

## Supported versions

Only the latest state of the default branch is currently supported. This project is an early-stage prototype and does not yet process user accounts or store secrets.

## Reporting a vulnerability

Please do not publish credentials, API keys, personal data, or exploit details in a public issue.

Use GitHub's private vulnerability reporting feature for this repository if it is enabled. Otherwise, contact the repository maintainer privately through GitHub.

## Secret handling

- Never commit `.env` files or provider credentials.
- Keep secrets in local environment variables or an approved secret manager.
- Rotate any credential that is accidentally exposed.
