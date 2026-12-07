# iPhone build without a Mac (Codemagic + TestFlight)

## A. Apple side (you)
1. Enrol at https://developer.apple.com/programs/ ($99/year). Approval: hours to ~2 days.
2. App Store Connect → Apps → + → New App
   - Platform iOS, Name "COSMOS Offsite 2027", Bundle ID com.kalinga.conquest (register it first under
     developer.apple.com → Identifiers if it is not in the list), SKU cosmos-offsite-2027.
   - Note the numeric "Apple ID" of the app (App Information) and put it in codemagic.yaml → APP_STORE_APPLE_ID.
3. App Store Connect → Users and Access → Integrations → App Store Connect API → generate a key with role
   "App Manager". Download the .p8 file ONCE and note the Key ID and Issuer ID.

## B. Code side
1. Create a free GitHub repo (private is fine) and push this project folder to it.
2. https://codemagic.io → sign up with GitHub → Add application → pick the repo → choose "codemagic.yaml".
3. Team settings → Integrations → App Store Connect → add key: name it `Codemagic`, paste Issuer ID, Key ID, upload .p8.
4. Start the build of workflow "ios-testflight". Codemagic creates the certificates/profiles automatically.
5. When it finishes the build appears in App Store Connect → TestFlight (processing takes ~10-30 min).

## C. Share with the client
TestFlight → Internal Testing (up to 100 people with App Store Connect roles) or External Testing → create group →
add emails or enable a Public Link. Testers install the free "TestFlight" app from the App Store, then open the link.
External testing needs a short Apple beta review the first time (usually under a day).
