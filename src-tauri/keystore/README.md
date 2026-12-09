# Android Keystore

## Generate Release Keystore

Run this command to generate a release keystore:

```bash
keytool -genkeypair \
  -alias presidency-attendance \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -keystore release.keystore \
  -storepass YOUR_KEYSTORE_PASSWORD \
  -keypass YOUR_KEY_PASSWORD \
  -dname "CN=Presidency Attendance, OU=Mobile, O=Presidency University, L=City, ST=State, C=IN"
```

## Configure Signing

Update `src-tauri/tauri.conf.json` with your keystore details:

```json
{
  "bundle": {
    "android": {
      "signing": {
        "keystorePath": "../keystore/release.keystore",
        "keystorePassword": "YOUR_KEYSTORE_PASSWORD",
        "keyAlias": "presidency-attendance",
        "keyPassword": "YOUR_KEY_PASSWORD"
      }
    }
  }
}
```

## Security Notes

- **Never commit** `release.keystore` or passwords to git
- Store passwords in a secure password manager
- Backup the keystore file securely
- For CI/CD, use GitHub Secrets or similar

## Debug Builds

Debug builds are automatically signed with a debug keystore. No configuration needed.