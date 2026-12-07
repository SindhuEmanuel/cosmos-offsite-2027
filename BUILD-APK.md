# COSMOS Offsite 2027: run it and build the APK

## 1. Try it in the browser (works now)
```
npm run dev
```
Open the URL it prints (add it to your phone browser too: same Wi-Fi, use the "Network" address).

Demo logins
| Who | Username | Password | Extra |
|---|---|---|---|
| Participant | `demo` | `demo` | - |
| Organiser | `admin` | `admin123` | MFA code `123456` |
| Registration | any `@infosys.com` email | - | Email code `123456` |

## 2. Build an APK to install on a phone (needs Android Studio)
One-time setup
1. Install **Android Studio** (https://developer.android.com/studio). It includes JDK 21 and the Android SDK.
2. Open Android Studio once and let it finish downloading the SDK (it will offer **Android SDK 37**; accept).

Every build
```
npm run build
npx cap sync android
npx cap open android
```
In Android Studio: wait for "Gradle sync" to finish, then
**Build > Build Bundle(s) / APK(s) > Build APK(s)**.
The file is created at `android/app/build/outputs/apk/debug/app-debug.apk`.

Copy it to the phone (USB, Drive, email) and tap it. Allow "Install unknown apps" when asked.

Or plug the phone in (USB debugging on) and press the green Run button.

## 3. Play Store (later)
- Needs a Play Console account and a signed **.aab**: **Build > Generate Signed Bundle / APK > Android App Bundle**.
- Keep the keystore file and passwords safe. You cannot update the app without them.
- The app ID `com.infosys.cosmos.offsite` is permanent once published. Change it in `capacitor.config.json` *before* running `npx cap add android` if you want another one.
- Plan for review time, and for the personal-account rule (12 testers for 14 days) unless you publish under an organisation account.

## Important: this build is a demo
All data (users, scores, chat, photos) is stored **on each phone only** (localStorage). Two people on two phones will **not** see each other's chat, scores or approvals. Email and MFA codes are simulated.

For real multi-user use, the data layer `src/api/store.js` needs to be replaced with a backend (API + database + WebSocket + file storage, as drawn in your flowcharts). Every screen already goes through that one file, so the screens do not need to change.
