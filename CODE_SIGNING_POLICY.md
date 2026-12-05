# Code signing policy

## Current status

The SignPath Foundation application was rejected because the project did not yet have enough public visibility. No Foundation certificate, signing approval or production signing grant has been obtained.

On 2026-12-03, the 0.23.0 Windows installer, app executable and original audio-capture helper were checked locally and were not Authenticode-signed. The Ed25519 update manifest protects the update channel; it is not a Windows code-signing certificate. Builds must not be presented as Windows-certified or signed until their actual signatures have been verified.

See [the Windows signing assessment](docs/WINDOWS-SIGNING.md) for the current options and the distinction between Smart App Control, SmartScreen and antivirus quarantine. The existing SignPath workflow below is an inactive proposal, not an available signing service.

After acceptance, add the required statement with the Foundation’s authorization: “Free code signing provided by SignPath.io, certificate by SignPath Foundation”. Do not display this as an existing endorsement before acceptance.

## Team roles

- Author and maintainer: [SyntetikkCODE](https://github.com/SyntetikkCODE).
- Reviewer: SyntetikkCODE; contributors’ pull requests require review before merging.
- Release approver: SyntetikkCODE. Confirm the final role arrangement with SignPath during onboarding.

Enable multi-factor authentication on GitHub and SignPath. Protect the main branch, restrict workflow changes and require manual approval of production signing requests. Register the SignPath GitHub App with access only to the UMBRA repository.

## Scope and build origin

Sign only HEXAGONE-owned executables built from the public repository on GitHub-hosted Windows runners. The custom signing hook sends the app executable, NSIS uninstaller and final installer separately while packaging, so the installer includes the already signed app and uninstaller. Third-party executables must not be re-signed under the Foundation’s identity.

The pipeline uses the official SignPath action pinned to a commit. Before each signing request, its input file is uploaded as a GitHub Actions artifact. The connector is responsible for verifying that origin. Local builds cannot claim this provenance.

Each returned file must have a valid Authenticode signature, a timestamp, the configured publisher identity and the expected UMBRA product/version metadata. Missing credentials, rejection, a failed service or verification error stop the build. There is no unsigned fallback in a signing build.

## Publication

Signing and publication are separate. A reviewed signed installer receives new update hashes and blockmap; the existing Ed25519 update manifest is signed locally before publication. Do not replace bytes behind a previously published version. No deployment or signing private key is stored in this repository.

## Privacy

See [PRIVACY.md](PRIVACY.md). UMBRA connects to the configured team server for accounts, messages, coordination and voice, and to its update server to discover and download releases. It does not record voice or store an input history from the global shortcut hook.

Official requirements: [SignPath Foundation terms](https://signpath.org/terms.html), [GitHub trusted build integration](https://docs.signpath.io/trusted-build-systems/github).

