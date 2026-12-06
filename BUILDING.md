# Building Serein

## Android

Requirements: JDK 17, Android SDK Platform 34 and Build Tools 34.0.0, Python 3 and zip.

Set `JAVA_HOME`, `ANDROID_HOME`, `PULSE_KEYSTORE`, `PULSE_STORE_PASS` and `PULSE_KEY_PASS`, then run `bash android/build.sh`. Keep the keystore and passwords outside the repository. An APK signed with a different key cannot update the official app.

## Windows

`windows/build.sh` requires Node.js, 7-Zip, NSIS 3.0.4.1 and an extracted compatible Electron runtime. Set `PULSE_RUNTIME_DIR` and `NSIS_HOME` before running it. The script modifies the runtime directory; use a copy. The runtime and NSIS are not included.

## Server

Copy `server/wrangler.example.toml` to `server/wrangler.toml` and configure your own D1 database. Run `server/build-web.sh` to generate the web assets. Store OAuth secrets in Cloudflare, not in the repository.
