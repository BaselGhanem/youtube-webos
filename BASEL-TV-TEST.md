# Basel TV Test for LG webOS

This experimental branch is based on [webosbrew/youtube-webos](https://github.com/webosbrew/youtube-webos) and retains its [license](LICENSE). Read this page instead of the upstream installation requirements for this specific build.

- Launch tile: **Basel TV Test**. App ID: `com.baselghanem.youtube.test`. Do not uninstall the official YouTube application. This build does not register for system YouTube casting or voice routing or request the upstream privilege flags.
- Build with Node.js 22+ and the repository's pnpm version: `pnpm install --frozen-lockfile`, `pnpm run build`, `pnpm run test:compat`, `pnpm run package`.
- Install the resulting `com.baselghanem.youtube.test_*_all.ipk` through webOS Dev Manager on a TV already connected in Developer Mode. Open the official tile, then the test tile. With no sign-in, check playback, remote navigation, and Back. The separate app identity is verified in the package, not on a TV. Availability of upstream enhancements is unverified under the separate identity.
- If the test fails, remove only **Basel TV Test**. Do not root the TV, remove the official app, or enable autostart for this experiment.

### 0.6.3 test: Basel Cinema
- Classic remains enabled by default. From Browse press Yellow to open the
  optional theater interface, or enable it under Green > Interface & Account
  to open it automatically when Home loads. Back or Classic restores native
  navigation; cards use video identifiers from rendered thumbnails. If no
  compatible cards are available, native Browse still works.
- The theater's update button applies only validated, versioned display
  settings from `basel-cinema-profile.json`; it downloads no scripts and
  falls back to built-in/cached settings. It does not install or modify IPKs.
  Package updates remain non-blocking and use the LG-supported install tools.
- A short status appears only during a prolonged watch transition. Transient
  missing video IDs no longer throw in the player state handler. Real decoder
  and loading time must still be checked on the target LG.
