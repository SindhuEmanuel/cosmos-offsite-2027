# Build the iPhone app without a Mac (Codemagic -> TestFlight)

You need: an active Apple Developer account, an iPhone, a free GitHub account, a free Codemagic account.
Bundle ID used everywhere: `com.kalinga.conquest`

## 1. Apple side (10 minutes)
1. developer.apple.com > Account > Certificates, IDs & Profiles > Identifiers > (+) > App IDs > App.
   Description "COSMOS Offsite 2027", Explicit Bundle ID `com.kalinga.conquest`. Register.
2. appstoreconnect.apple.com > Apps > (+) New App. Platform iOS, name "COSMOS Offsite 2027",
   bundle ID `com.kalinga.conquest`, SKU `cosmos2027`. Create.
   Open the app > App Information and copy its numeric **Apple ID**. Put it in `codemagic.yaml`
   as `APP_STORE_APPLE_ID` (replace 0000000000).
3. App Store Connect > Users and Access > Integrations > App Store Connect API > Team Keys > (+).
   Name "Codemagic", access **App Manager**. Download the `.p8` file (only offered ONCE).
   Write down the **Key ID** and the **Issuer ID** (shown at the top of the page).

## 2. GitHub (5 minutes)
Create a PRIVATE repository, then push this project folder to it. The `.gitignore` keeps `.env` files,
`node_modules` and keystores out of Git on purpose.

## 3. Codemagic (15 minutes)
1. codemagic.io > sign up with GitHub > Add application > choose the repo > "codemagic.yaml" configuration.
2. Teams > Integrations > App Store Connect > connect. Name it exactly **Codemagic**.
   Paste Issuer ID, Key ID and upload the `.p8` file.
3. Settings > Environment variables > create a group named **cosmos_env** with three SECURE variables:
   `VITE_TURSO_URL`, `VITE_TURSO_TOKEN`, `VITE_ADMIN_PASSWORD` (same values as in `.env.production`).
   Without these the iPhone app has no database connection.
4. Teams > Code signing identities: generate an iOS distribution certificate with the API key and
   fetch the App Store provisioning profile for `com.kalinga.conquest`.
5. Start new build > workflow **ios-testflight**. The first run takes about 15-20 minutes.
   It builds the web app, builds the .ipa, signs it and uploads it to TestFlight.

## 4. Install on your iPhone
1. Wait 10-30 minutes for Apple to finish processing the build.
2. App Store Connect > your app > TestFlight > Internal Testing > (+) create a group > add yourself
   (your Apple ID must be a user under Users and Access).
3. On the iPhone install the **TestFlight** app, open the invite, tap Install.

Each later upload needs a higher build number. The yaml does this automatically.
