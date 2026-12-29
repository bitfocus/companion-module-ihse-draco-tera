# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- CPU and CON devices can come from variables.
- Hostnames can be used as the address.
- The connection log shows when the matrix refuses a command.

### Changed

- Moved to the current Companion module API.
- The module is now called IHSE: Draco tera. Existing connections move over to it.
- The Name Mode actions do nothing until a CPU and a CON device are chosen.

### Fixed

- Device names are complete on large matrixes, where the list arrives in several pieces.
- Saving the settings no longer starts another keep-alive message each time.
- A failed connection shows the reason in the status.

## [1.0.7]

- Last release for Companion 2.
