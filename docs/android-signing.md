# Android signing key

Android only installs an update over an installed app when both APKs are signed with the same key.
Until v1.3.0 every CI build signed the APK with a fresh debug key, so each new version had to be
uninstalled first, which wiped the progress saved on the phone. From v1.4.0 the Android workflow signs
release APKs with one permanent key kept in GitHub secrets.

## What to keep safe

- `gyaan-release.jks`: the keystore (PKCS12, RSA 4096, alias `gyaan`, valid for 30 years).
- Its password.

Back both up somewhere private, such as a password manager and an offline drive. Never commit them
(`*.jks` is in `.gitignore`), email them, or paste them in an issue. If the key is lost, no future
APK can update the installed app; if it leaks, someone else could publish an "update" to Gyaan Labs.
The same key can later be used as the upload key for a Play Store listing.

## GitHub secrets

Repository → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | The keystore file encoded as one line of base64 |
| `ANDROID_KEYSTORE_PASSWORD` | The keystore password (also used as the key password) |
| `ANDROID_KEY_ALIAS` | `gyaan` |

With the secrets set, `.github/workflows/android.yml` decodes the keystore into the runner's temp
folder, runs `assembleRelease`, and deletes it again. Without them it falls back to a debug build and
prints a warning; that APK will not install over a release build.

## Making a key yourself

With a JDK installed (Android Studio includes one), in a private folder:

```sh
keytool -genkeypair -v -storetype PKCS12 -keystore gyaan-release.jks -alias gyaan \
  -keyalg RSA -keysize 4096 -validity 10950 -dname "CN=Gyaan Labs, O=Gyaan Labs, C=IN"
```

Encode it for the secret (PowerShell, then on macOS or Linux):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("gyaan-release.jks")) | Set-Clipboard
```

```sh
base64 -w0 gyaan-release.jks   # macOS: base64 -i gyaan-release.jks
```

## Moving to the new key

Phones with v1.3.0 or older (debug key) must uninstall once before installing v1.4.0. Every version
after that installs over the previous one and keeps progress. Students who sign in keep their progress
in their account either way.

To check which key signed an APK: `apksigner verify --print-certs gyaan-labs-1.4.0.apk`.
